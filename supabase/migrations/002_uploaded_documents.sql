-- 002_uploaded_documents.sql
-- Table to track uploaded files and processing status

CREATE TABLE IF NOT EXISTS uploaded_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id text UNIQUE,
  filename text,
  storage_path text,
  status text DEFAULT 'uploaded',
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS uploaded_documents_created_idx ON uploaded_documents (created_at DESC);


