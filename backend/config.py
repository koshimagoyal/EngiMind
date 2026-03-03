# config.py
import os

class Settings:
    # Use os.getenv so Docker environment variables work, 
    # but provide defaults for local testing.
    
    # NOTE: Inside Docker, use the service name 'kong' or 'db' instead of 'localhost'
    supabase_url: str = os.getenv("SUPABASE_URL", "http://supabase-kong:8000") 
    
    supabase_key: str = os.getenv("SUPABASE_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InN1cGFiYXNlIiwiaWF0IjoxNzcyNDQ1MTM3LCJleHAiOjIwODc4MDUxMzd9.GujzJplROOg_bH6luP_WEnuKt0wNICeugwLk2TqSgK4")
    
    # RAG Settings
    top_k: int = 5
    chunk_size: int = 500
    embedding_model: str = "deterministic"
    llm_provider: str = "openai"

# Create a single instance to be imported by other files
settings = Settings()