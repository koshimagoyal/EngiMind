-- 004_storage_rls.sql
-- Run AFTER Supabase built-in migrations have created storage.objects

-- Enable RLS (idempotent)
ALTER TABLE IF EXISTS storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop & recreate policies to avoid duplicates
DROP POLICY IF EXISTS "Allow authenticated users to upload objects" ON storage.objects;
CREATE POLICY "Allow authenticated users to upload objects"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (true);  -- change to bucket_id = 'documents' if you want restriction

DROP POLICY IF EXISTS "Allow authenticated users to read objects" ON storage.objects;
CREATE POLICY "Allow authenticated users to read objects"
ON storage.objects FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Allow authenticated users to update objects" ON storage.objects;
CREATE POLICY "Allow authenticated users to update objects"
ON storage.objects FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Optional anon policy (uncomment only if needed)
-- DROP POLICY IF EXISTS "Allow anon uploads" ON storage.objects;
-- CREATE POLICY "Allow anon uploads"
-- ON storage.objects FOR INSERT
-- TO anon
-- WITH CHECK (true);