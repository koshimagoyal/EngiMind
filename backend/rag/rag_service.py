import os
from typing import List
import numpy as np
from fastembed import TextEmbedding

os.environ["TOKENIZERS_PARALLELISM"] = "false"

# This model outputs 384 dimensions
model = TextEmbedding(model_name="BAAI/bge-small-en-v1.5")

def chunk_text(text: str, chunk_size: int = 500) -> List[str]:
    if not text: return []
    sentences = text.split(". ")
    chunks, cur, cur_len = [], [], 0
    for s in sentences:
        if cur_len + len(s) + 1 > chunk_size and cur:
            chunks.append(". ".join(cur).strip())
            cur, cur_len = [s], len(s)
        else:
            cur.append(s)
            cur_len += len(s) + 2
    if cur: chunks.append(". ".join(cur).strip())
    return chunks

def generate_embeddings(text: str) -> List[float]:
    embedding_generator = model.embed([text])
    vector = next(embedding_generator)
    
    # Normalize for cosine similarity
    vector = vector / np.linalg.norm(vector)

    return vector.tolist()

def embed_query(query: str) -> List[float]:
    return generate_embeddings(query)