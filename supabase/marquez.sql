-- 1. Create the role (already done, but safe to re-run)
CREATE ROLE marquez WITH LOGIN PASSWORD 'marquez';

-- 2. Make 'postgres' a member of 'marquez' → this allows SET ROLE marquez
GRANT marquez TO postgres;

-- 3. Now create the database with owner marquez (postgres can SET ROLE to it)
CREATE DATABASE marquez OWNER marquez;

-- 4. (Optional but good) Revoke the membership if you don't want postgres to keep it forever
REVOKE marquez FROM postgres;

-- 5. Ensure marquez has full control (redundant after OWNER, but harmless)
GRANT ALL PRIVILEGES ON DATABASE marquez TO marquez;