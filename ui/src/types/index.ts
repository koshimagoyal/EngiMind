// Core application types for EngiMind

// ─── Auth ─────────────────────────────────────────────────────────────────────
export interface User {
    id: string
    email: string
    name: string
    avatar_url?: string
    created_at: string
}

// ─── Documents ────────────────────────────────────────────────────────────────
export type DocumentCategory = 'Architecture' | 'API' | 'Runbook' | 'Design' | 'Research' | 'Other'
export type DocumentStatus = 'extracting' | 'chunking' | 'embedding' | 'completed' | 'failed'

export interface Document {
    id: string
    name: string
    category: DocumentCategory
    chunk_count: number
    model_version: string
    status: DocumentStatus
    uploaded_at: string
    size_bytes?: number
}

export interface UploadProgress {
    file_name: string
    status: DocumentStatus
    progress: number
    error?: string
}

// ─── Chat ─────────────────────────────────────────────────────────────────────
export type MessageRole = 'user' | 'assistant' | 'tool'
export type IntentType =
    | 'SEARCH_DOCS'
    | 'SUMMARIZE'
    | 'EXPLAIN'
    | 'COMPARE'
    | 'GENERATE'
    | 'ANALYZE'
    | 'UNKNOWN'

export interface ToolExecution {
    id: string
    tool_name: string
    status: 'running' | 'success' | 'error'
    input?: Record<string, unknown>
    output?: string
    chunks_retrieved?: number
    duration_ms?: number
    timestamp: string
}

export interface Message {
    id: string
    role: MessageRole
    content: string
    timestamp: string
    tool_executions?: ToolExecution[]
    intent?: {
        type: IntentType
        confidence: number
    }
    model_version?: string
    is_streaming?: boolean
}

export interface ChatSession {
    id: string
    title: string
    created_at: string
    updated_at: string
    message_count: number
}

// ─── Lineage ──────────────────────────────────────────────────────────────────
export type LineageRunStatus = 'success' | 'failed' | 'running'

export interface LineageNode {
    id: string
    label: string
    type: 'query' | 'model' | 'tool' | 'vector_db' | 'llm'
    metadata?: Record<string, string>
}

export interface LineageEdge {
    from: string
    to: string
    label?: string
}

export interface LineageRun {
    id: string
    query: string
    status: LineageRunStatus
    intent: IntentType
    intent_model_version: string
    llm_version: string
    tools_executed: string[]
    chunks_retrieved: number
    duration_ms: number
    timestamp: string
    nodes: LineageNode[]
    edges: LineageEdge[]
}

// ─── Settings ─────────────────────────────────────────────────────────────────
export interface ModelSettings {
    llm_provider: 'openai' | 'anthropic' | 'google' | 'local'
    llm_model: string
    embedding_model: string
    intent_model_version: string
}

export interface RAGSettings {
    chunk_size: number
    chunk_overlap: number
    top_k: number
}

export interface AgentSettings {
    confidence_threshold: number
    max_tool_iterations: number
    enable_agent_mode: boolean
    enable_rag: boolean
}

export interface SystemStatus {
    supabase: 'connected' | 'disconnected' | 'checking'
    backend: 'healthy' | 'degraded' | 'down' | 'checking'
    model_service: 'online' | 'offline' | 'checking'
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export interface DashboardMetrics {
    total_documents: number
    total_queries: number
    most_used_tool: string
    active_model_version: string
}

// ─── Toast Notifications ──────────────────────────────────────────────────────
export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
    id: string
    type: ToastType
    title: string
    message?: string
    duration?: number
}
