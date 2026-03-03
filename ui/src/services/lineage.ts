export type LineageEvent = {
    source: string
    action: string
    timestamp?: string
    user_id?: string | null
    payload?: Record<string, any>
    flow?: string[]
}

const BACKEND_URL = 'http://localhost:7500'; 
const BACKEND_LINEAGE_URL = `${BACKEND_URL}/api/lineage`;
const BACKEND_MARQUEZ_URL = `${BACKEND_URL}/api/lineage/marquez`;

export async function emitLineageEvent(event: LineageEvent) {
    try {
        const body = { ...event, timestamp: event.timestamp ?? new Date().toISOString() }
        const res = await fetch(BACKEND_LINEAGE_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        return await res.json();
    } catch (e) {
        console.warn('Lineage emit failed', e);
    }
}

export async function fetchMarquezJobs() {
    try {
        const res = await fetch(BACKEND_MARQUEZ_URL)
        if (!res.ok) return null
        const data = await res.json()
        return data
    } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('Failed to fetch Marquez jobs', e)
        return null
    }
}

export default { emitLineageEvent, fetchMarquezJobs }
