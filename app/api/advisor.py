import logging
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.database import get_db
from app.core.config import settings
from app.api.auth import get_current_user
from app.models.database import User, StartupIdea, ChatMessage, TokenUsage
from app.schemas.schemas import ChatMessageCreate, ChatMessageResponse
from app.services.chroma import ChromaRAGService
from app.workflows.validator_workflow import call_openrouter

router = APIRouter(prefix="/ideas/{idea_id}/chat", tags=["advisor"])
logger = logging.getLogger("startup_validator")

# Helper to generate simulated advisor responses when in Demo Mode
def generate_mock_advisor_response(idea: StartupIdea, user_msg: str) -> str:
    msg_lower = user_msg.lower()
    scores = idea.validation_scores or {}
    overall = idea.overall_score or 75.0
    
    # Analyze keywords and match appropriate guidance
    if "funding" in msg_lower or "raise" in msg_lower or "invest" in msg_lower or "capital" in msg_lower:
        return (
            f"Regarding funding for <b>{idea.title}</b>, with an overall validation score of <b>{overall}/100</b>, "
            f"your best path is to seek pre-seed angel investors or apply for tech accelerators like Y Combinator. "
            f"Before pitching, focus on validating your target audience (<b>{idea.target_audience}</b>) via MVP landing page "
            f"signups. Investors in the <b>{idea.industry}</b> sector look for proof of early demand, not just business plans."
        )
    elif "marketing" in msg_lower or "customer" in msg_lower or "sales" in msg_lower or "acquire" in msg_lower:
        return (
            f"For customer acquisition, you should double down on organic content marketing targeted at <b>{idea.target_audience}</b>. "
            f"Given your competitors (<b>{idea.competitors}</b>), running expensive search ads will eat your margin. "
            f"Instead, create thought leadership content outlining how your solution directly solves their key pain: "
            f"<i>'{idea.problem_statement[:120]}...'</i>. Focus on low-cost direct outreach first."
        )
    elif "competit" in msg_lower or "better" in msg_lower or "advantage" in msg_lower:
        return (
            f"To differentiate from <b>{idea.competitors}</b>, emphasize your specific unique selling proposition (USP). "
            f"Your current idea focuses on: <i>'{idea.solution_summary[:150]}...'</i>. "
            f"You should ensure your MVP delivers a '10x better' experience in one specific feature rather than building "
            f"a broad feature list that tries to copy legacy competitors."
        )
    elif "mvp" in msg_lower or "prototype" in msg_lower or "build" in msg_lower or "tech" in msg_lower:
        return (
            f"Building the MVP for <b>{idea.title}</b> should take no more than 4-6 weeks. "
            f"Focus solely on the core problem: <i>'{idea.problem_statement[:80]}...'</i>. "
            f"Since your feasibility score is <b>{scores.get('feasibility', 70.0)}/100</b>, avoid complex integrations or custom databases initially. "
            f"A simple web-based portal using standard UI components is more than enough to capture early user commitments."
        )
    elif "risk" in msg_lower or "weakness" in msg_lower or "fail" in msg_lower:
        risk_score = scores.get('risk', 50.0)
        return (
            f"Your validation scorecard lists a risk score of <b>{risk_score}/100</b>. "
            f"The primary risk is user adoption in the <b>{idea.industry}</b> industry. "
            f"We recommend de-risking this by securing 'letter of intent' agreements or pre-orders from potential "
            f"customers. If early sign-ups stall, consider the pivot scenarios detailed in your report."
        )
    else:
        return (
            f"Thanks for asking. Looking at the SWOT analysis and validation metrics for <b>{idea.title}</b>, "
            f"you have strong market potential (score: <b>{scores.get('market_potential', 75.0)}/100</b>). "
            f"To take this further, I suggest we look at defining your product roadmap or outlining "
            f"customer discovery interview questions. What specific area would you like to explore next?"
        )

@router.post("", response_model=ChatMessageResponse)
async def send_chat_message(
    idea_id: int,
    chat_in: ChatMessageCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Sends a message to the AI advisor regarding a validated startup idea.
    Incorporates validation scores, SWOT, and Chroma RAG context.
    """
    # 1. Fetch the startup idea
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

    # Save User message to DB
    user_msg = ChatMessage(
        user_id=current_user.id,
        idea_id=idea_id,
        sender="user",
        message=chat_in.message
    )
    db.add(user_msg)
    await db.commit()

    # 2. Handle Advisor Response
    if not settings.OPENROUTER_API_KEY:
        # Demo mode: generate simulated response
        advisor_text = generate_mock_advisor_response(idea, chat_in.message)
        prompt_tokens = 0
        completion_tokens = 0
    else:
        # LLM RAG Mode: retrieve local documents from ChromaDB
        rag_context = ""
        try:
            rag_service = ChromaRAGService()
            similar_chunks = rag_service.query_similar_chunks(idea.id, chat_in.message, n_results=3)
            rag_context = "\n\n".join([f"[Source: {doc['metadata'].get('filename')}]: {doc['content']}" for doc in similar_chunks])
        except Exception as e:
            logger.error(f"Error querying ChromaDB context for advisor chat: {e}")
            
        # Fetch last 6 messages of chat history for context window
        history_result = await db.execute(
            select(ChatMessage)
            .filter(ChatMessage.idea_id == idea_id)
            .order_by(ChatMessage.created_at.desc())
            .limit(6)
        )
        history_msgs = list(reversed(history_result.scalars().all()))
        history_str = ""
        for m in history_msgs:
            history_str += f"{m.sender.upper()}: {m.message}\n"
            
        # Construct LLM prompt
        system_prompt = (
            f"You are an investor-grade expert AI startup advisor. You are advising the founder on their startup idea '{idea.title}' "
            f"in the '{idea.industry}' industry.\n"
            f"Here is the idea description: {idea.description}\n"
            f"Overall validation score: {idea.overall_score}/100.\n"
            f"Scores scorecard: {idea.validation_scores}\n"
            f"SWOT analysis: {idea.swot_analysis}\n"
            f"Roadmap/Verdict: {idea.recommendations}\n"
            f"Industry target audience: {idea.target_audience}\n"
            f"Competitors list: {idea.competitors}\n"
            f"Core Problem: {idea.problem_statement}\n"
            f"Proposed Solution: {idea.solution_summary}\n\n"
            f"Below is relevant context retrieved from the user's uploaded business documents:\n{rag_context}\n\n"
            f"Advising style: Be highly analytical, encouraging, and clear, like a partner at a top VC firm or incubator. "
            f"Give concrete, actionable startup advice. Keep responses to 2-3 clear paragraphs with bullet points for readability."
        )
        
        prompt = (
            f"Chat History Context:\n{history_str}\n"
            f"Founder's new message:\n{chat_in.message}\n\n"
            f"Please respond to the founder directly."
        )
        
        try:
            advisor_text, prompt_tokens, completion_tokens = await call_openrouter(prompt, system_prompt)
            
            # Save token usage
            token_usage = TokenUsage(
                user_id=current_user.id,
                idea_id=idea.id,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
                model_name=settings.DEFAULT_MODEL
            )
            db.add(token_usage)
        except Exception as e:
            logger.error(f"Failed to generate AI advisor response: {e}")
            advisor_text = "I'm sorry, I'm currently having trouble reaching the model. Please check your internet connection and try again."

    # Save Advisor message to DB
    advisor_msg = ChatMessage(
        user_id=current_user.id,
        idea_id=idea_id,
        sender="advisor",
        message=advisor_text
    )
    db.add(advisor_msg)
    await db.commit()
    await db.refresh(advisor_msg)

    return advisor_msg

@router.get("", response_model=List[ChatMessageResponse])
async def get_chat_history(
    idea_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retrieves full advisor chat history for a startup idea."""
    # Ensure access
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
        
    chat_result = await db.execute(
        select(ChatMessage)
        .filter(ChatMessage.idea_id == idea_id)
        .order_by(ChatMessage.created_at.asc())
    )
    return chat_result.scalars().all()
