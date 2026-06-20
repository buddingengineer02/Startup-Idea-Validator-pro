import os
import shutil
import logging
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from pypdf import PdfReader

from app.core.database import get_db
from app.core.config import settings
from app.api.auth import get_current_user
from app.models.database import User, StartupIdea, TokenUsage
from app.schemas.schemas import StartupIdeaResponse
from app.services.chroma import ChromaRAGService
from app.services.pdf_generator import generate_pdf_report
from app.workflows.validator_workflow import run_validation_workflow

router = APIRouter(prefix="/ideas", tags=["ideas"])
logger = logging.getLogger("startup_validator")

def extract_text_from_pdf(filepath: str) -> str:
    """Extracts all text from a PDF file using PyPDF."""
    try:
        reader = PdfReader(filepath)
        text = ""
        for page in reader.pages:
            content = page.extract_text()
            if content:
                text += content + "\n"
        return text
    except Exception as e:
        logger.error(f"Error extracting text from PDF {filepath}: {e}")
        return ""

def chunk_text(text: str, chunk_size: int = 600, overlap: int = 150) -> List[str]:
    """Splits text into overlapping chunks for vector embedding."""
    chunks = []
    i = 0
    while i < len(text):
        chunk = text[i:i + chunk_size].strip()
        if chunk:
            chunks.append(chunk)
        i += chunk_size - overlap
    return chunks

@router.post("", response_model=StartupIdeaResponse)
async def create_startup_idea(
    title: str = Form(...),
    description: str = Form(...),
    industry: str = Form(...),
    target_audience: str = Form(...),
    competitors: str = Form(...),
    problem_statement: str = Form(...),
    solution_summary: str = Form(...),
    file: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Submits a startup idea for multi-agent validation.
    Optionally accepts a PDF business plan/document to run RAG.
    """
    # 1. Initialize DB record first to get an ID
    new_idea = StartupIdea(
        user_id=current_user.id,
        title=title,
        description=description,
        industry=industry,
        target_audience=target_audience,
        competitors=competitors,
        problem_statement=problem_statement,
        solution_summary=solution_summary
    )
    db.add(new_idea)
    await db.commit()
    await db.refresh(new_idea)

    rag_context = ""
    # 2. If a PDF is uploaded, perform RAG pipeline
    if file:
        if not file.filename.endswith(".pdf"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only PDF documents are supported for document uploading."
            )
            
        file_path = os.path.join(settings.UPLOAD_DIR, f"idea_{new_idea.id}_{file.filename}")
        try:
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            
            # Extract and chunk text
            pdf_text = extract_text_from_pdf(file_path)
            if pdf_text.strip():
                chunks = chunk_text(pdf_text)
                
                # Store in ChromaDB
                rag_service = ChromaRAGService()
                rag_service.add_document_chunks(
                    idea_id=new_idea.id,
                    chunks=chunks,
                    filenames=[file.filename] * len(chunks)
                )
                
                # Query ChromaDB using the problem/solution statement to retrieve context
                query = f"{problem_statement} {solution_summary}"
                similar_docs = rag_service.query_similar_chunks(new_idea.id, query, n_results=3)
                rag_context = "\n\n".join([doc["content"] for doc in similar_docs])
                logger.info(f"Retrieved {len(similar_docs)} context chunks for Idea {new_idea.id} validation.")
        except Exception as e:
            logger.error(f"Error executing RAG pipeline for Idea {new_idea.id}: {e}")

    # 3. Execute LangGraph Workflow
    inputs = {
        "title": title,
        "description": description,
        "industry": industry,
        "target_audience": target_audience,
        "competitors": competitors,
        "problem_statement": problem_statement,
        "solution_summary": solution_summary,
        "context": rag_context
    }
    
    try:
        workflow_output = await run_validation_workflow(inputs)
        
        # Save validation results to database
        new_idea.validation_scores = workflow_output.get("validation_scores")
        new_idea.overall_score = workflow_output.get("overall_score")
        new_idea.swot_analysis = workflow_output.get("swot_analysis")
        new_idea.market_research = workflow_output.get("market_research")
        new_idea.recommendations = workflow_output.get("recommendations")
        
        # 4. Generate ReportLab PDF
        pdf_path = generate_pdf_report(new_idea)
        new_idea.pdf_path = pdf_path
        
        await db.commit()
        await db.refresh(new_idea)
        
        # 5. Save Token usage metrics (useful for admin panel)
        prompt_tokens = workflow_output.get("prompt_tokens", 0)
        completion_tokens = workflow_output.get("completion_tokens", 0)
        
        token_usage = TokenUsage(
            user_id=current_user.id,
            idea_id=new_idea.id,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            model_name=settings.DEFAULT_MODEL if settings.OPENROUTER_API_KEY else "MOCK-LOCAL-DEMO"
        )
        db.add(token_usage)
        await db.commit()
        
    except Exception as e:
        logger.error(f"Failed workflow validation execution for Idea {new_idea.id}: {e}")
        # Clean up database row on error to avoid orphan empty records
        await db.delete(new_idea)
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Validation workflow failed: {str(e)}"
        )
        
    return new_idea

@router.get("", response_model=List[StartupIdeaResponse])
async def list_startup_ideas(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retrieves all startup ideas submitted by the active user."""
    result = await db.execute(
        select(StartupIdea)
        .filter(StartupIdea.user_id == current_user.id)
        .order_by(StartupIdea.created_at.desc())
    )
    return result.scalars().all()

@router.get("/{idea_id}", response_model=StartupIdeaResponse)
async def get_startup_idea_details(
    idea_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retrieves all details, scores, and SWOT for a specific startup idea."""
    result = await db.execute(
        select(StartupIdea).filter(
            StartupIdea.id == idea_id,
            (StartupIdea.user_id == current_user.id) | (current_user.is_admin == True)
        )
    )
    idea = result.scalars().first()
    if not idea:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Startup idea not found or access denied."
        )
    return idea

@router.get("/{idea_id}/report")
async def download_idea_report(
    idea_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Downloads the generated PDF report for a validated startup idea."""
    result = await db.execute(
        select(StartupIdea).filter(
            StartupIdea.id == idea_id,
            (StartupIdea.user_id == current_user.id) | (current_user.is_admin == True)
        )
    )
    idea = result.scalars().first()
    if not idea:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Startup idea not found or access denied."
        )
        
    if not idea.pdf_path or not os.path.exists(idea.pdf_path):
        # Regenerate report on the fly if missing
        try:
            pdf_path = generate_pdf_report(idea)
            idea.pdf_path = pdf_path
            await db.commit()
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"PDF report not found and regeneration failed: {e}"
            )
            
    return FileResponse(
        path=idea.pdf_path,
        filename=os.path.basename(idea.pdf_path),
        media_type="application/pdf"
    )

@router.delete("/{idea_id}", status_code=status.HTTP_200_OK)
async def delete_startup_idea(
    idea_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Deletes a startup idea and its database + Chroma vectors and PDF report."""
    result = await db.execute(
        select(StartupIdea).filter(
            StartupIdea.id == idea_id,
            (StartupIdea.user_id == current_user.id) | (current_user.is_admin == True)
        )
    )
    idea = result.scalars().first()
    if not idea:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Startup idea not found or access denied."
        )
        
    # 1. Clean ChromaDB vectors
    try:
        ChromaRAGService().clear_idea_documents(idea.id)
    except Exception as e:
        logger.error(f"Error deleting Chroma vectors for idea {idea.id}: {e}")
        
    # 2. Clean physical report PDF file
    if idea.pdf_path and os.path.exists(idea.pdf_path):
        try:
            os.remove(idea.pdf_path)
        except Exception as e:
            logger.error(f"Error removing PDF file {idea.pdf_path}: {e}")
            
    # 3. Clean DB record
    await db.delete(idea)
    await db.commit()
    
    return {"message": "Startup idea and all associated data deleted successfully."}
