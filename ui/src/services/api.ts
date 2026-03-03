// API service scaffolds — ready for backend integration

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api'

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers,
        },
        ...options,
    })
    if (!res.ok) {
        const err = await res.text()
        throw new Error(err || `API error: ${res.status}`)
    }
    return res.json()
}

// ─── Documents API ─────────────────────────────────────────────────────────
export const documentsApi = {
    list: () => apiFetch<{ documents: unknown[] }>('/documents'),
    upload: async (file: File) => {
        const fd = new FormData()
        fd.append('file', file)
        const res = await fetch(`${API_BASE}/documents/upload`, {
            method: 'POST',
            body: fd,
        })
        if (!res.ok) {
            const text = await res.text()
            throw new Error(text || `Upload failed: ${res.status}`)
        }
        return res.json() as Promise<{ document_id: string; status: string }>
    },
    delete: (id: string) => apiFetch<void>(`/documents/${id}`, { method: 'DELETE' }),
}

// ─── Chat API ──────────────────────────────────────────────────────────────
export const chatApi = {
    sessions: () => apiFetch<{ sessions: unknown[] }>('/chat/sessions'),
    messages: (sessionId: string) =>
        apiFetch<{ messages: unknown[] }>(`/chat/sessions/${sessionId}/messages`),
    sendMessage: (sessionId: string, content: string, options: Record<string, unknown> = {}) =>
        apiFetch<{ message_id: string }>(`/chat/sessions/${sessionId}/messages`, {
            method: 'POST',
            body: JSON.stringify({ content, ...options }),
        }),
    createSession: () =>
        apiFetch<{ session_id: string }>('/chat/sessions', { method: 'POST', body: '{}' }),
}

// ─── Settings API ──────────────────────────────────────────────────────────
export const settingsApi = {
    get: () => apiFetch<unknown>('/settings'),
    update: (settings: unknown) =>
        apiFetch<void>('/settings', { method: 'PUT', body: JSON.stringify(settings) }),
}

// ─── Lineage API ───────────────────────────────────────────────────────────
export const lineageApi = {
    runs: () => apiFetch<{ runs: unknown[] }>('/lineage/runs'),
    run: (id: string) => apiFetch<unknown>(`/lineage/runs/${id}`),
}

// ─── Health API ────────────────────────────────────────────────────────────
export const healthApi = {
    check: () => apiFetch<{ status: string; services: Record<string, string> }>('/health'),
}
