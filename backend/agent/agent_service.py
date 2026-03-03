import json
import asyncio
from ollama import AsyncClient # Use AsyncClient for FastAPI
from utils import setup_logger

logger = setup_logger("engimind.agent")

class AgentService:
    def __init__(self, intent_classifier, orchestrator):
        self.intent_classifier = intent_classifier
        self.orchestrator = orchestrator
        
        # NOTE: If you are running in Docker, change '127.0.0.1' to 'host.docker.internal'
        # If you are running purely on Windows (no Docker), keep '127.0.0.1'
        self.ollama_client = AsyncClient(host='http://host.docker.internal:11434')

    async def call_ollama(self, prompt: str):
        """Streams response using the Async client."""
        try:
            # AsyncClient.generate returns an async generator when stream=True
            stream = await self.ollama_client.generate(
                model="llama3.2:1b",
                prompt=prompt,
                stream=True
            )

            async for chunk in stream:
                token = chunk.get('response', '')
                yield token
                
        except Exception as e:
            logger.error(f"Ollama Connection Error: {e}")
            yield f"\n[Ollama Error: Could not connect. Ensure Ollama is running at 127.0.0.1:11434]"

    async def run_streaming(self, query: str, agent_mode: bool, rag_enabled: bool):
        logger.info(f"Processing query: {query}")

        # 1. Intent Detection
        prediction = self.intent_classifier.predict(query)

        logger.info(f"DEBUG: Intent: {prediction['intent']} | Confidence: {prediction['confidence']} | RAG Enabled: {rag_enabled}")

        yield json.dumps({"type": "intent", "data": prediction}) + "\n"

        context_text = ""
        
        # 2. RAG Logic
        if rag_enabled and prediction["intent"] == "SEARCH_DOCS":
            logger.info("Entering RAG block...") # ADD THIS LOG
            yield json.dumps({"type": "log", "message": "Searching EngiMind KB..."}) + "\n"
            
            res = self.orchestrator.execute_tool({
                "name": "search_documents", 
                "parameters": {"query": query}
            })

            logger.info(f"Tool Result Success: {res.get('success')}")

            yield json.dumps({"type": "debug", "res": res}) + "\n"

            if not res.get("success"):
                # THIS WILL TELL US THE EXACT PROBLEM
                logger.error(f"TOOL FAILED! Error: {res.get('error')}")
            
            if res.get("success"):
                # Supabase returns the rows in 'results'
                docs = res["output"].get("results", [])
                
                extracted_chunks = []
                for d in docs:
                    # Priority 1: content (from document_chunks)
                    # Priority 2: chunk
                    # Priority 3: text
                    text = d.get('content') or d.get('chunk') or d.get('text') or str(d)
                    extracted_chunks.append(text)
                
                context_text = "\n---\n".join(extracted_chunks)

                yield json.dumps({
                    "type": "tool_result", 
                    "tool": "search_documents", 
                    "output": f"Found {len(docs)} relevant chunks."
                }) + "\n"


        # 3. Construct Prompt
        system_prompt = (
            "You are the EngiMind Assistant. Use ONLY the provided Context to answer. "
            "If the Context mentions FastAPI and Supabase, do NOT mention AWS or MySQL. "
            "Strictly follow the documentation provided below."
        )
        full_prompt = f"""<|begin_of_text|><|start_header_id|>system<|end_header_id|>
You are a helpful assistant. Use ONLY the following context to answer the user.
If the context does not contain the answer, say "I do not have that information in my documents."
Do not use outside knowledge.<|eot_id|>

<|start_header_id|>user<|end_header_id|>
CONTEXT:
{context_text if context_text else "NO CONTEXT FOUND IN DATABASE."}

QUESTION:
{query}<|eot_id|>

<|start_header_id|>assistant<|end_header_id|>
ANSWER:"""

        # 4. Stream from Ollama
        # The internal error handling in call_ollama will handle failures
        async for token in self.call_ollama(full_prompt):
            yield json.dumps({"type": "token", "token": token}) + "\n"