-- 001_create_documents.sql
-- Create pgvector extension, documents table, ivfflat index, and a search function

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Documents table stores chunked text and 1536-d embeddings
CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id text,
  chunk text,
  embedding vector(1536),
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create ivfflat index for faster ANN searches using cosine operator class
CREATE INDEX IF NOT EXISTS documents_embedding_idx ON documents USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Server-side search function (cosine similarity). Note: operator for
-- distance may depend on pgvector version; this function orders by cosine
-- distance using the '<#>' operator where available. If your pgvector
-- version uses a different operator, adjust accordingly.
CREATE OR REPLACE FUNCTION search_documents_cosine(q vector, k int DEFAULT 5)
RETURNS TABLE(id uuid, document_id text, chunk text, score float) AS $$
  SELECT id, document_id, chunk, (1 - (embedding <#> q))::float AS score
  FROM documents
  ORDER BY embedding <#> q
  LIMIT k;
$$ LANGUAGE sql STABLE;

-- L2 distance search variant (order by Euclidean distance)
CREATE OR REPLACE FUNCTION search_documents_l2(q vector, k int DEFAULT 5)
RETURNS TABLE(id uuid, document_id text, chunk text, score float) AS $$
  SELECT id, document_id, chunk, (1.0 / (1.0 + (embedding <-> q)))::float AS score
  FROM documents
  ORDER BY embedding <-> q
  LIMIT k;
$$ LANGUAGE sql STABLE;

-- Convenience insert function that accepts a float8[] and casts to vector
CREATE OR REPLACE FUNCTION insert_document_chunk(docid text, chunk_text text, emb float8[])
RETURNS void AS $$
  INSERT INTO documents (document_id, chunk, embedding) VALUES (docid, chunk_text, emb::vector);
$$ LANGUAGE sql VOLATILE;

-- RPC-friendly variants that accept float8[] (easier to call from Supabase clients)
CREATE OR REPLACE FUNCTION search_documents_cosine_arr(emb_arr float8[], k int DEFAULT 5)
RETURNS TABLE(id uuid, document_id text, chunk text, score float) AS $$
  SELECT id, document_id, chunk, (1 - (embedding <#> (emb_arr::vector)))::float AS score
  FROM documents
  ORDER BY embedding <#> (emb_arr::vector)
  LIMIT k;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION search_documents_l2_arr(emb_arr float8[], k int DEFAULT 5)
RETURNS TABLE(id uuid, document_id text, chunk text, score float) AS $$
  SELECT id, document_id, chunk, (1.0 / (1.0 + (embedding <-> (emb_arr::vector))))::float AS score
  FROM documents
  ORDER BY embedding <-> (emb_arr::vector)
  LIMIT k;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION insert_document_chunk_arr(docid text, chunk_text text, emb_arr float8[])
RETURNS void AS $$
  INSERT INTO documents (document_id, chunk, embedding) VALUES (docid, chunk_text, emb_arr::vector);
$$ LANGUAGE sql VOLATILE;
