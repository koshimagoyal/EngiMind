from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from utils import setup_logger

from mcp.tool import Tool
from supabase_client import get_supabase_client, get_supabase_manager
from agent.agent_service import AgentService
from mcp.orchestrator import MCPOrchestrator
from tensor_flow.intent_classifier import IntentClassifier

import rag.rag_service as rag_service
import json
import os
import httpx
import uuid
from datetime import datetime

app = FastAPI(title="EngiMind AI Engine")
logger = setup_logger("engimind.main")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_methods=["*"],
    allow_headers=["*"],
)

# Singletons
intent_classifier = IntentClassifier()
intent_classifier.load_model()
orchestrator = MCPOrchestrator()

MARQUEZ_URL = os.environ.get('MARQUEZ_URL', 'http://marquez-api:5000/api/v1')

@app.post('/api/lineage')
async def receive_lineage_event(event: dict = Body(...)):
    try:
        logger.info(f"Lineage event received: {event['action']}")

        # Transform UI event into OpenLineage format for Marquez
        ol_event = {
            "eventType": "COMPLETE",
            "eventTime": datetime.utcnow().isoformat() + "Z",
            "run": { "runId": str(uuid.uuid4()) },
            "job": {
                "namespace": "engimind",
                "name": event.get("action", "ui_action")
            },
            "producer": "engimind/ui",
            "inputs": [],
            "outputs": []
        }

        # Forward to Marquez
        async with httpx.AsyncClient() as client:
            # Marquez endpoint is /lineage
            response = await client.post(f"{MARQUEZ_URL}/lineage", json=ol_event)
            
        return {"status": "forwarded_to_marquez", "marquez_code": response.status_code}
    except Exception as e:
        logger.error(f"Failed to record lineage: {e}")
        return {"status": "error", "message": str(e)}

# Tools
def search_docs_tool(query: str):
    try:
        # 1. Get the actual client, not the manager
        supabase = get_supabase_client() 
        query_vec = rag_service.embed_query(query)

        logger.info(f"Query vector length: {len(query_vec)}")

        # 2. Call rpc directly on the supabase client
        response = supabase.rpc('match_documents', {
            'query_embedding': query_vec,
            'match_threshold': 0.1, 
            'match_count': 5
        }).execute()

        # Check for data
        data = response.data if response.data else []
        logger.info(f"DB Success! Found {len(data)} rows.")
        
        return {"results": data}
        
    except Exception as e:
        logger.error(f"CRITICAL TOOL ERROR: {str(e)}")
        # Return results as empty list so the agent knows nothing was found
        return {"results": []}

orchestrator.register_tool(
    Tool(
        name="search_documents",
        description="Search engineering docs via RAG.",
        parameters={"query": {"type": "string"}},
        func=search_docs_tool
    )
)

agent_service = AgentService(intent_classifier, orchestrator)

class ChatRequest(BaseModel):
    message: str
    session_id: str
    agent_mode: bool = True
    rag_enabled: bool = True

@app.post("/api/ai/chat")
async def chat_endpoint(request: ChatRequest):
    return StreamingResponse(
        agent_service.run_streaming(
            query=request.message,
            agent_mode=request.agent_mode,
            rag_enabled=request.rag_enabled
        ),
        media_type="text/event-stream"
    )

@app.post("/api/ai/process-document")
async def process_document(payload: dict = Body(...)):
    file_path = payload.get("file_path")
    document_id = payload.get("document_id")
    
    if not file_path or not document_id:
        raise HTTPException(status_code=400, detail="Missing file_path or document_id")

    try:
        supabase = get_supabase_client()
        manager = get_supabase_manager()

        response = supabase.storage.from_('documents').download(file_path)
        raw_text = response.decode("utf-8")

        chunks = rag_service.chunk_text(raw_text)
        if not chunks:
            return {"status": "ignored", "reason": "No text found"}

        # FIX: Generate embeddings. Each chunk is converted to a list of floats.
        # rag_service.generate_embeddings(c) already returns a list.
        embeddings = [rag_service.generate_embeddings(c) for c in chunks]

        manager.insert_chunks(
            document_id=document_id,
            chunks=chunks,
            embeddings=embeddings
        )

        return {"status": "success", "chunks_processed": len(chunks)}

    except Exception as e:
        logger.error(f"Error processing document: {e}")
        raise HTTPException(status_code=500, detail=str(e))