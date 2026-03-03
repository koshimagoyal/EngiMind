# EngiMind

**Overview**

EngiMind is a production-style backend scaffold for an engineering knowledge
assistant. It combines a FastAPI HTTP API, a TensorFlow intent classifier,
a RAG (Retrieval-Augmented Generation) pipeline compatible with
Supabase/Postgres+pgvector, an MCP-style tool orchestration layer, and an
agentic AI reasoning loop capable of multi-step tool execution.

**Architecture**

- FastAPI exposes a single JSON API (`POST /chat`) for messages and agent
  options.
- `IntentClassifier` uses TensorFlow/Keras for intent classification.
- `RAG` modules handle text chunking, embedding generation (pluggable), and
  similarity search (pgvector-ready SQL helper included).
- `MCPOrchestrator` registers tools and executes structured JSON tool calls
  produced by an LLM.
- `AgentService` runs a bounded agentic reasoning loop: classify → plan →
  call tool(s) → feed results → finalize.

**Project Structure**

- **engimind/**: main package
  - `config.py` — central configuration (Pydantic `Settings`).
  - `schemas.py` — Pydantic API and tool schemas.
  - `utils.py` — logging helpers.
  - `tensorflow/intent_classifier.py` — `IntentClassifier` (inference-first).
  - `rag/rag_service.py` — chunking, deterministic placeholder embeddings,
    similarity search, and `pgvector` SQL helper.
  - `mcp/tool.py`, `mcp/orchestrator.py` — tool abstraction and orchestrator.
  - `agent/agent_service.py` — agent loop integrating all components.
  - `api/main.py` — FastAPI app and `POST /chat` endpoint.
  - `requirements.txt` — minimal dependencies.

**Key Components**

- `IntentClassifier` (`tensorflow.intent_classifier`)
  - Methods: `load_model()`, `predict(query)` → returns `{intent, confidence}`.
  - Includes placeholder tokenizer/model and sample priming data; replace
    or train a real model for production.

- RAG (`rag.rag_service`)
  - `chunk_text(text, chunk_size=500)` — simple sentence-aware splitter.
  - `generate_embeddings(text_chunk)` — pluggable; current deterministic
    placeholder uses SHA256-derived vectors.
  - `embed_query(query)` / `similarity_search(...)` — cosine-sim search.
  - `prepare_pgvector_table_sql()` — SQL to create a `vector(1536)` column
    and ivfflat index for pgvector.

- MCP Orchestrator (`mcp.orchestrator`)
  - Register `Tool` instances (name, description, parameters, execute func).
  - `generate_tool_schema()` to expose tools to an LLM.
  - `parse_llm_tool_call()` expects the LLM to emit JSON: `{name, parameters}`.

- Agent (`agent.agent_service`)
  - `run(query, agent_mode=True, rag_enabled=True)` performs:
    1. intent classification
    2. optional RAG augmentation (if `rag_enabled`)
    3. ask LLM for a tool call (simulated in scaffold)
    4. execute tool(s) via the orchestrator and feed results back
    5. iterate until final response or max iterations (default 3)

**Configuration**

Edit `engimind/config.py` or set environment variables to change:

- `llm_provider`, `embedding_model` — provider names (placeholders).
- `chunk_size` — RAG chunk size (default 500).
- `top_k` — retrieval top-k (default 5).
- `intent_confidence_threshold` — classifier threshold.
- `supabase_url`, `supabase_key` for Supabase integration.

**Supabase / pgvector Setup (SQL)**

The scaffold includes a helper to produce pgvector-ready SQL. Example SQL
to create a documents table (1536-d vector):

```sql
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY,
    document_id TEXT,
    chunk TEXT,
    embedding vector(1536)
);
CREATE INDEX IF NOT EXISTS documents_embedding_idx ON documents USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
```

Use Supabase SQL editor or a migration to apply this. Insert embeddings as
arrays of floats (the concrete Supabase client can do this programmatically).

**Running Locally (development)**

1. Create a virtual environment and install dependencies:

```bash
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r engimind/requirements.txt
```

2. Start the API:

```bash
uvicorn api.main:app --reload --port 8000
```

3. Example request (curl):

```bash
curl -X POST "http://localhost:8000/chat" -H "Content-Type: application/json" -d \
'{"message":"Find docs about connection pooling","agent_mode":true,"rag_enabled":true,"show_tool_logs":true}'
```

Response JSON shape (Pydantic `ChatResponse`):

```json
{
  "answer": "...",
  "intent": "SEARCH_DOCS",
  "confidence": 0.92,
  "tool_logs": []
}
```

**Extending to Real Providers**

- Replace `rag.generate_embeddings` with a real embedding model (OpenAI,
  Hugging Face, or local model) and normalize vectors.
- Integrate an LLM provider in `AgentService._call_llm_for_tool` so the LLM
  returns well-formed JSON tool calls (strict schema). Consider using
  function-calling or tool-call instructions for deterministic outputs.
- Wire `supabase` client to persist chunks and query via pgvector; use the
  `prepare_pgvector_table_sql()` helper.

**Training `IntentClassifier`**

The current classifier is inference-first and contains a tiny priming
dataset. For production:

- Prepare labeled examples for each intent class.
- Replace placeholder tokenizer/model with a train script and save the
  trained model to `config.settings.model_dir`.
- Update `intent_confidence_threshold` based on validation.

**Developer Notes**

- All API and data models use Pydantic for clarity and validation.
- Logging is provided via `utils.setup_logger`.
- The scaffold is intentionally modular: swap providers with minimal
  changes.

**Optional: TOON-style Compact Reasoning**

The agent loop can emit or consume compact TOON-like representations by
converting JSON tool calls + scratchpad into a compact syntax. Add a
conversion layer where `AgentService` builds a `scratchpad` string.

**Next Steps / Suggestions**

- Hook an LLM provider and implement strict tool-call formatting.
- Implement Supabase persistence + retrieval with real embeddings.
- Add unit tests for `rag`, `mcp`, and `agent` modules.

---

File: [engimind](engimind)

![alt text](image-2.png)
![alt text](image.png)
![alt text](image-1.png)
