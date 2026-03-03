-- 1. Enable the pgvector extension to work with embeddings
create extension if not exists vector;

-- 2. Create the table for your chunks
create table if not exists document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid, -- link to your file record
  content text,
  embedding vector(1536) -- 1536 is standard for OpenAI/Deterministic, adjust if using different model
);

-- 3. Create the search function (The RPC called by the python client)
create or replace function match_documents (
  query_embedding vector(1536),
  match_threshold float,
  match_count int
)
returns table (
  id uuid,
  document_id uuid,
  content text,
  similarity float
)
language plpgsql
as $$
begin
  return query
  select
    document_chunks.id,
    document_chunks.document_id,
    document_chunks.content,
    1 - (document_chunks.embedding <=> query_embedding) as similarity
  from document_chunks
  where 1 - (document_chunks.embedding <=> query_embedding) > match_threshold
  order by document_chunks.embedding <=> query_embedding
  limit match_count;
end;
$$;