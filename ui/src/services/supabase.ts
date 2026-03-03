import { createClient } from '@supabase/supabase-js'

// These will be loaded from environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? 'http://localhost:8000'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InN1cGFiYXNlIiwiaWF0IjoxNzcyNDQ1MTM3LCJleHAiOjIwODc4MDUxMzd9.GujzJplROOg_bH6luP_WEnuKt0wNICeugwLk2TqSgK4'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Upload file to Supabase Storage under bucket 'documents' with a namespaced path
export async function uploadToStorage(file: File): Promise<{ path: string }>{
    const id = crypto.randomUUID()
    const ext = file.name.split('.').pop() ?? ''
    const path = `uploads/${id}.${ext}`
    const { data, error } = await supabase.storage.from('documents').upload(path, file)
    if (error) throw error
    return { path: data.path }
}

// Insert a metadata record for the uploaded file into uploaded_documents
export async function insertUploadedDocument(record: { document_id: string; filename: string; storage_path: string; metadata?: any }){
    const { data, error } = await supabase
        .from('uploaded_documents')
        .insert([{ document_id: record.document_id, filename: record.filename, storage_path: record.storage_path, metadata: record.metadata || {}, status: 'uploaded' }])
    if (error) throw error
    return data
}

// ─── Auth Service ──────────────────────────────────────────────────────────
export const authService = {
    async signIn(email: string, password: string) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        return data
    },

    async signUp(email: string, password: string, name: string) {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { name } },
        })
        if (error) throw error
        return data
    },

    async signOut() {
        const { error } = await supabase.auth.signOut()
        if (error) throw error
    },

    async getSession() {
        const { data, error } = await supabase.auth.getSession()
        if (error) throw error
        return data.session
    },

    onAuthStateChange(callback: (event: string, session: unknown) => void) {
        return supabase.auth.onAuthStateChange(callback)
    },
}
