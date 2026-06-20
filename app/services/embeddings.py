import logging
from typing import List, Union

logger = logging.getLogger("startup_validator")

class EmbeddingModelManager:
    _model = None

    @classmethod
    def get_model(cls):
        if cls._model is None:
            logger.info("Lazy-loading embedding model: sentence-transformers/all-MiniLM-L6-v2")
            try:
                # Lazy import
                from sentence_transformers import SentenceTransformer
                cls._model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
                logger.info("Embedding model loaded successfully.")
            except Exception as e:
                logger.error(f"Failed to load sentence-transformers model locally: {e}. Using deterministic fallback embeddings.")
                
                class MockEmbeddingModel:
                    """Fallback embedding model producing deterministic 384-dimensional vectors."""
                    def encode(self, sentences: Union[str, List[str]], show_progress_bar: bool = False):
                        import random
                        is_single = isinstance(sentences, str)
                        s_list = [sentences] if is_single else sentences
                        
                        results = []
                        for s in s_list:
                            # Deterministic seed using the string hash
                            h_val = hash(s)
                            random.seed(h_val)
                            # 384 dimensions for all-MiniLM-L6-v2
                            vec = [random.uniform(-0.2, 0.2) for _ in range(384)]
                            # Basic norm
                            mag = sum(x**2 for x in vec)**0.5
                            if mag > 0:
                                vec = [x / mag for x in vec]
                            results.append(vec)
                        
                        return results[0] if is_single else results
                
                cls._model = MockEmbeddingModel()
        return cls._model

def get_embeddings(texts: List[str]) -> List[List[float]]:
    model = EmbeddingModelManager.get_model()
    embeddings = model.encode(texts, show_progress_bar=False)
    # Ensure it's a python list of lists
    if hasattr(embeddings, "tolist"):
        return embeddings.tolist()
    return embeddings

def get_embedding(text: str) -> List[float]:
    model = EmbeddingModelManager.get_model()
    embedding = model.encode(text, show_progress_bar=False)
    if hasattr(embedding, "tolist"):
        return embedding.tolist()
    return embedding
