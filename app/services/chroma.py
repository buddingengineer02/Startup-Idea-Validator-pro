import uuid
import logging
from typing import List, Dict, Any, Optional
import chromadb
from app.core.config import settings
from app.services.embeddings import get_embeddings

logger = logging.getLogger("startup_validator")

class LocalEmbeddingFunction:
    """Wrapper class conforming to ChromaDB's EmbeddingFunction protocol."""
    def __call__(self, input: List[str]) -> List[List[float]]:
        # This delegates to our lazy loaded sentence-transformers model
        return get_embeddings(input)

class ChromaRAGService:
    _instance = None

    def __new__(cls, *args, **kwargs):
        if not cls._instance:
            cls._instance = super(ChromaRAGService, cls).__new__(cls, *args, **kwargs)
            cls._instance.client = chromadb.PersistentClient(path=settings.CHROMA_DB_DIR)
        return cls._instance

    def get_collection(self):
        return self.client.get_or_create_collection(
            name="startup_documents",
            embedding_function=LocalEmbeddingFunction()
        )

    def add_document_chunks(self, idea_id: int, chunks: List[str], filenames: Optional[List[str]] = None) -> int:
        if not chunks:
            return 0
            
        collection = self.get_collection()
        ids = [str(uuid.uuid4()) for _ in chunks]
        
        metadatas = []
        for i, chunk in enumerate(chunks):
            fname = filenames[i] if (filenames and i < len(filenames)) else "uploaded_document"
            metadatas.append({
                "idea_id": idea_id,
                "filename": fname,
                "chunk_index": i
            })
            
        collection.add(
            documents=chunks,
            ids=ids,
            metadatas=metadatas
        )
        logger.info(f"Successfully added {len(chunks)} chunks to ChromaDB for Idea {idea_id}.")
        return len(chunks)

    def query_similar_chunks(self, idea_id: int, query: str, n_results: int = 4) -> List[Dict[str, Any]]:
        try:
            collection = self.get_collection()
            # Perform query filtering by metadata idea_id
            results = collection.query(
                query_texts=[query],
                n_results=n_results,
                where={"idea_id": idea_id}
            )
            
            output = []
            if results and results.get("documents"):
                documents = results["documents"][0]
                metadatas = results["metadatas"][0] if results.get("metadatas") else [{}] * len(documents)
                distances = results["distances"][0] if results.get("distances") else [0.0] * len(documents)
                
                for doc, meta, dist in zip(documents, metadatas, distances):
                    output.append({
                        "content": doc,
                        "metadata": meta,
                        "distance": dist
                    })
            return output
        except Exception as e:
            logger.error(f"Error querying ChromaDB for idea {idea_id}: {e}")
            return []

    def clear_idea_documents(self, idea_id: int):
        """Delete all vectors related to a specific startup idea."""
        try:
            collection = self.get_collection()
            collection.delete(where={"idea_id": idea_id})
            logger.info(f"Cleared vector documents for Idea {idea_id}.")
        except Exception as e:
            logger.error(f"Error clearing ChromaDB documents for idea {idea_id}: {e}")
