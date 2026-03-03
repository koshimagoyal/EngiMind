import type {
    Document,
    ChatSession,
    LineageRun,
    DashboardMetrics,
} from '../types'

// ─── Dashboard ─────────────────────────────────────────────────────────────
export const mockMetrics: DashboardMetrics = {
    total_documents: 142,
    total_queries: 4_827,
    most_used_tool: 'search_documents',
    active_model_version: 'intent-v2.4.1',
}

// ─── Documents ─────────────────────────────────────────────────────────────
export const mockDocuments: Document[] = [
    {
        id: 'd1',
        name: 'Architecture Overview Q4 2024.pdf',
        category: 'Architecture',
        chunk_count: 87,
        model_version: 'embed-v3.1',
        status: 'completed',
        uploaded_at: '2024-12-15T09:30:00Z',
        size_bytes: 2_400_000,
    },
    {
        id: 'd2',
        name: 'API Reference v2.md',
        category: 'API',
        chunk_count: 214,
        model_version: 'embed-v3.1',
        status: 'completed',
        uploaded_at: '2025-01-08T14:20:00Z',
        size_bytes: 890_000,
    },
    {
        id: 'd3',
        name: 'Incident Runbook - Database Outage.md',
        category: 'Runbook',
        chunk_count: 45,
        model_version: 'embed-v3.1',
        status: 'completed',
        uploaded_at: '2025-01-20T11:00:00Z',
        size_bytes: 340_000,
    },
    {
        id: 'd4',
        name: 'ML Pipeline Design Doc.pdf',
        category: 'Design',
        chunk_count: 133,
        model_version: 'embed-v3.1',
        status: 'completed',
        uploaded_at: '2025-02-01T16:45:00Z',
        size_bytes: 5_100_000,
    },
    {
        id: 'd5',
        name: 'Research: RAG Evaluation Benchmarks.pdf',
        category: 'Research',
        chunk_count: 68,
        model_version: 'embed-v3.0',
        status: 'completed',
        uploaded_at: '2025-02-10T08:15:00Z',
        size_bytes: 1_750_000,
    },
    {
        id: 'd6',
        name: 'Service Mesh Configuration Guide.txt',
        category: 'Runbook',
        chunk_count: 29,
        model_version: 'embed-v3.1',
        status: 'completed',
        uploaded_at: '2025-02-18T13:00:00Z',
        size_bytes: 210_000,
    },
]

// ─── Chat Sessions ──────────────────────────────────────────────────────────
export const mockChatSessions: ChatSession[] = [
    {
        id: 'cs1',
        title: 'Database connection pool exhaustion',
        created_at: '2025-02-28T09:00:00Z',
        updated_at: '2025-02-28T09:45:00Z',
        message_count: 12,
    },
    {
        id: 'cs2',
        title: 'Review ML pipeline architecture',
        created_at: '2025-02-27T14:00:00Z',
        updated_at: '2025-02-27T15:30:00Z',
        message_count: 8,
    },
    {
        id: 'cs3',
        title: 'API gateway timeout issues',
        created_at: '2025-02-26T11:00:00Z',
        updated_at: '2025-02-26T11:20:00Z',
        message_count: 5,
    },
    {
        id: 'cs4',
        title: 'Kubernetes pod crash loop fix',
        created_at: '2025-02-25T16:00:00Z',
        updated_at: '2025-02-25T17:10:00Z',
        message_count: 19,
    },
    {
        id: 'cs5',
        title: 'RAG retrieval quality analysis',
        created_at: '2025-02-24T10:00:00Z',
        updated_at: '2025-02-24T10:40:00Z',
        message_count: 7,
    },
]

// ─── Lineage Runs ───────────────────────────────────────────────────────────
export const mockLineageRuns: LineageRun[] = [
    {
        id: 'run_001',
        query: 'How do we handle database connection pool exhaustion?',
        status: 'success',
        intent: 'SEARCH_DOCS',
        intent_model_version: 'intent-v2.4.1',
        llm_version: 'gpt-4o-2024-08',
        tools_executed: ['search_documents', 'get_chunks'],
        chunks_retrieved: 7,
        duration_ms: 2340,
        timestamp: '2025-02-28T09:42:10Z',
        nodes: [
            { id: 'n1', label: 'User Query', type: 'query' },
            { id: 'n2', label: 'Intent Model\nintent-v2.4.1', type: 'model' },
            { id: 'n3', label: 'search_documents', type: 'tool' },
            { id: 'n4', label: 'Vector DB\n7 chunks', type: 'vector_db' },
            { id: 'n5', label: 'LLM\ngpt-4o-2024-08', type: 'llm' },
        ],
        edges: [
            { from: 'n1', to: 'n2' },
            { from: 'n2', to: 'n3', label: 'SEARCH_DOCS (0.95)' },
            { from: 'n3', to: 'n4' },
            { from: 'n4', to: 'n5' },
        ],
    },
    {
        id: 'run_002',
        query: 'Summarize the ML pipeline architecture document',
        status: 'success',
        intent: 'SUMMARIZE',
        intent_model_version: 'intent-v2.4.1',
        llm_version: 'gpt-4o-2024-08',
        tools_executed: ['search_documents', 'get_chunks', 'summarize_text'],
        chunks_retrieved: 12,
        duration_ms: 4120,
        timestamp: '2025-02-27T14:22:05Z',
        nodes: [
            { id: 'n1', label: 'User Query', type: 'query' },
            { id: 'n2', label: 'Intent Model\nintent-v2.4.1', type: 'model' },
            { id: 'n3', label: 'search_documents', type: 'tool' },
            { id: 'n4', label: 'Vector DB\n12 chunks', type: 'vector_db' },
            { id: 'n5', label: 'LLM\ngpt-4o-2024-08', type: 'llm' },
        ],
        edges: [
            { from: 'n1', to: 'n2' },
            { from: 'n2', to: 'n3', label: 'SUMMARIZE (0.91)' },
            { from: 'n3', to: 'n4' },
            { from: 'n4', to: 'n5' },
        ],
    },
    {
        id: 'run_003',
        query: 'What changed in API v2 compared to v1?',
        status: 'failed',
        intent: 'COMPARE',
        intent_model_version: 'intent-v2.4.0',
        llm_version: 'gpt-4o-2024-08',
        tools_executed: ['search_documents'],
        chunks_retrieved: 0,
        duration_ms: 890,
        timestamp: '2025-02-26T11:15:30Z',
        nodes: [
            { id: 'n1', label: 'User Query', type: 'query' },
            { id: 'n2', label: 'Intent Model\nintent-v2.4.0', type: 'model' },
            { id: 'n3', label: 'search_documents', type: 'tool' },
        ],
        edges: [
            { from: 'n1', to: 'n2' },
            { from: 'n2', to: 'n3', label: 'COMPARE (0.78)' },
        ],
    },
]
