import os
from typing import List, Dict, Any, Optional
from supabase import create_client, Client
from config import settings # Assuming your SUPABASE_URL and KEY are in config.py
from utils import setup_logger

logger = setup_logger("engimind.supabase")

class SupabaseManager:
    """Manages connection and operations for Supabase."""

    def __init__(self):
        self.url: str = settings.supabase_url
        self.key: str = settings.supabase_key
        self.client: Optional[Client] = None
        
        if not self.url or not self.key:
            logger.error("Supabase credentials missing in environment variables.")
        else:
            try:
                self.client = create_client(self.url, self.key)
                logger.info("Supabase client initialized successfully.")
            except Exception as e:
                logger.error(f"Failed to initialize Supabase client: {e}")

    def get_client(self) -> Client:
        if not self.client:
            raise ConnectionError("Supabase client is not initialized.")
        return self.client

    def insert_chunks(self, document_id: str, chunks: List[str], embeddings: List[List[float]]):
        """
        Inserts text chunks and their corresponding vectors into the database.
        Table name assumed: 'document_chunks'
        """
        data = []
        for content, emb in zip(chunks, embeddings):
            data.append({
                "document_id": document_id,
                "content": content,
                "embedding": emb  # This is the vector for pgvector
            })

        try:
            # We use .insert() to add multiple rows at once
            result = self.client.table("document_chunks").insert(data).execute()
            return result
        except Exception as e:
            logger.error(f"Error inserting chunks into Supabase: {e}")
            raise

    def search_documents_server(self, query_embedding: List[float], top_k: int = 5):
        """
        Calls a Postgres RPC function for vector similarity search.
        Note: You must create the 'match_documents' function in Supabase SQL first.
        """
        try:
            # We call the RPC function created in Supabase
            rpc_params = {
                'query_embedding': query_embedding,
                'match_threshold': 0.5, # Adjust as needed
                'match_count': top_k,
            }
            
            response = self.client.rpc('match_documents', rpc_params).execute()
            return response.data
        except Exception as e:
            logger.error(f"Error performing vector search: {e}")
            return []

# Singleton instance
_manager = SupabaseManager()

def get_supabase_client():
    return _manager.get_client()

def get_supabase_manager():
    return _manager