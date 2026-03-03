-- init-custom.sql
-- This runs AFTER built-in scripts — only creates/alters if needed

DO $$
BEGIN
    -- Create roles if they don't exist yet (safe to run multiple times)
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'supabase_admin') THEN
        CREATE ROLE supabase_admin WITH LOGIN SUPERUSER CREATEDB CREATEROLE REPLICATION BYPASSRLS;
    END IF;

    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'supabase_auth_admin') THEN
        CREATE ROLE supabase_auth_admin WITH LOGIN NOCREATEDB NOCREATEROLE NOREPLICATION;
    END IF;

    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'supabase_storage_admin') THEN
        CREATE ROLE supabase_storage_admin WITH LOGIN NOCREATEDB NOCREATEROLE NOREPLICATION;
    END IF;

    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticator') THEN
        CREATE ROLE authenticator WITH LOGIN NOCREATEDB NOCREATEROLE NOREPLICATION;
    END IF;

    -- Set passwords (critical!)
    -- Use your real POSTGRES_PASSWORD here or rely on env substitution if you template it
    ALTER USER supabase_admin           WITH PASSWORD 'postgres';   -- ← replace with ${POSTGRES_PASSWORD} if templating
    ALTER USER supabase_auth_admin      WITH PASSWORD 'postgres';
    ALTER USER supabase_storage_admin   WITH PASSWORD 'postgres';
    ALTER USER authenticator            WITH PASSWORD 'postgres';

    -- Schema creation / ownership (keep as is)
    CREATE SCHEMA IF NOT EXISTS auth;
    CREATE SCHEMA IF NOT EXISTS storage;
    CREATE SCHEMA IF NOT EXISTS realtime;
    CREATE SCHEMA IF NOT EXISTS _realtime;
    CREATE SCHEMA IF NOT EXISTS supabase_functions;  -- from previous fix

    ALTER SCHEMA auth      OWNER TO supabase_auth_admin;
    ALTER SCHEMA storage   OWNER TO supabase_storage_admin;
    ALTER SCHEMA realtime  OWNER TO supabase_admin;
    ALTER SCHEMA _realtime OWNER TO supabase_admin;

    GRANT USAGE ON SCHEMA auth, storage, supabase_functions TO authenticator;

END $$;