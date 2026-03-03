import { useState } from 'react'
import { GitBranch, CheckCircle, XCircle, Loader2, User, Cpu, Wrench, Database, Zap } from 'lucide-react'
import { mockLineageRuns } from '../data/mockData'
import { fetchMarquezJobs } from '../services/lineage'
import { useEffect } from 'react'
import type { LineageRun, LineageNode, LineageRunStatus } from '../types'
import { format } from 'date-fns'
import clsx from 'clsx'

const NODE_STYLES: Record<LineageNode['type'], { icon: React.ReactNode; color: string; bg: string }> = {
    query: {
        icon: <User className="w-3.5 h-3.5" />,
        color: 'text-brand-600 dark:text-brand-400',
        bg: 'bg-brand-50 dark:bg-brand-900/20 border-brand-200 dark:border-brand-800/60',
    },
    model: {
        icon: <Cpu className="w-3.5 h-3.5" />,
        color: 'text-purple-600 dark:text-purple-400',
        bg: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800/60',
    },
    tool: {
        icon: <Wrench className="w-3.5 h-3.5" />,
        color: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/60',
    },
    vector_db: {
        icon: <Database className="w-3.5 h-3.5" />,
        color: 'text-teal-600 dark:text-teal-400',
        bg: 'bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800/60',
    },
    llm: {
        icon: <Zap className="w-3.5 h-3.5" />,
        color: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/60',
    },
}

function StatusBadge({ status }: { status: LineageRunStatus }) {
    if (status === 'success')
        return (
            <span className="badge badge-success">
                <CheckCircle className="w-3 h-3" /> Success
            </span>
        )
    if (status === 'failed')
        return (
            <span className="badge badge-error">
                <XCircle className="w-3 h-3" /> Failed
            </span>
        )
    return (
        <span className="badge badge-warning">
            <Loader2 className="w-3 h-3 animate-spin" /> Running
        </span>
    )
}

function LineageGraph({ run }: { run: LineageRun }) {
    // Build node lookup for edges
    const nodeMap = Object.fromEntries(run.nodes.map(n => [n.id, n]))

    return (
        <div className="flex flex-col items-center gap-0">
            {run.nodes.map((node, i) => {
                const style = NODE_STYLES[node.type]
                const edge = run.edges.find(e => e.to === node.id)
                const prevNode = edge ? nodeMap[edge.from] : null

                return (
                    <div key={node.id} className="flex flex-col items-center">
                        {/* Edge line from previous */}
                        {prevNode && (
                            <div className="flex flex-col items-center">
                                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700" />
                                {edge?.label && (
                                    <span className="text-[10px] text-slate-400 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 mb-0.5 whitespace-nowrap font-mono">
                                        {edge.label}
                                    </span>
                                )}
                                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700" />
                            </div>
                        )}
                        {/* Node */}
                        <div
                            className={clsx(
                                'flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-medium min-w-[200px] justify-center',
                                style.bg, style.color
                            )}
                        >
                            <span className="flex-shrink-0">{style.icon}</span>
                            <span className="text-center whitespace-pre-line leading-tight">{node.label}</span>
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

export function LineagePage() {
    const [runs, setRuns] = useState<LineageRun[]>(mockLineageRuns)
    const [selected, setSelected] = useState<LineageRun>(mockLineageRuns[0])
    const [marquezJobs, setMarquezJobs] = useState<any[] | null>(null)

    useEffect(() => {
        // no-op initial
    }, [])

    const loadMarquez = async () => {
        const jobs = await fetchMarquezJobs()
        if (!jobs) return
        // jobs returned from backend proxy: { jobs: [...] } or raw array
        const list = jobs.jobs ?? jobs
        setMarquezJobs(list)

        // Map to a minimal LineageRun shape for visualization
        const mapped: LineageRun[] = (list || []).map((j: any, idx: number) => ({
            id: String(j.name ?? j.jobName ?? `job-${idx}`),
            query: String(j.description ?? j.name ?? j.jobName ?? 'Marquez Job'),
            timestamp: new Date().toISOString(),
            status: 'running',
            duration_ms: 0,
            intent: 'marquez',
            intent_model_version: 'n/a',
            llm_version: 'n/a',
            chunks_retrieved: 0,
            nodes: [
                { id: 'n1', type: 'tool', label: j.name ?? j.jobName ?? 'job' }
            ],
            edges: [],
            tools_executed: [],
        }))
        if (mapped.length > 0) {
            setRuns(mapped)
            setSelected(mapped[0])
        }
    }

    return (
        <div className="flex h-full overflow-hidden">
            {/* Left: Runs list */}
            <aside className="w-72 flex-shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-y-auto">
                <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-800">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Query Runs</h2>
                    <p className="text-xs text-slate-500 mt-0.5">{runs.length} runs tracked</p>
                </div>
                <div className="flex-1 overflow-y-auto py-2 px-2 space-y-1">
                    {runs.map(run => (
                        <button
                            key={run.id}
                            onClick={() => setSelected(run)}
                            className={clsx(
                                'w-full text-left p-3 rounded-xl transition-all',
                                selected.id === run.id
                                    ? 'bg-brand-50 dark:bg-brand-900/20 border border-brand-200 dark:border-brand-800/50'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
                            )}
                        >
                            <div className="flex items-start justify-between gap-2 mb-1.5">
                                <StatusBadge status={run.status} />
                                <span className="text-[10px] text-slate-400 font-mono whitespace-nowrap">
                                    {run.duration_ms}ms
                                </span>
                            </div>
                            <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed">
                                {run.query}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1.5">
                                {format(new Date(run.timestamp), 'MMM d, HH:mm:ss')}
                            </p>
                        </button>
                    ))}
                </div>
            </aside>

            {/* Right: Graph view */}
            <div className="flex-1 overflow-y-auto p-6">
                <div className="flex items-start justify-between mb-6">
                    <div>
                        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            Execution Graph
                        </h2>
                        <p className="text-xs text-slate-500 mt-1 max-w-lg">{selected.query}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={loadMarquez} className="btn-secondary">Load Marquez Jobs</button>
                        <StatusBadge status={selected.status} />
                    </div>
                </div>

                {/* Metadata strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
                    {[
                        { label: 'Intent', value: selected.intent },
                        { label: 'Intent Model', value: selected.intent_model_version },
                        { label: 'LLM Version', value: selected.llm_version },
                        { label: 'Chunks Retrieved', value: String(selected.chunks_retrieved) },
                    ].map(item => (
                        <div key={item.label} className="card px-4 py-3">
                            <p className="text-[10px] text-slate-400 uppercase tracking-wider">{item.label}</p>
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 font-mono">
                                {item.value}
                            </p>
                        </div>
                    ))}
                </div>

                {/* Graph */}
                <div className="card p-8 flex justify-center">
                    <LineageGraph run={selected} />
                </div>

                {/* Tools executed */}
                {selected.tools_executed.length > 0 && (
                    <div className="mt-6">
                        <p className="section-label mb-2">Tools Executed</p>
                        <div className="flex flex-wrap gap-2">
                            {selected.tools_executed.map(tool => (
                                <span key={tool} className="badge badge-warning font-mono">
                                    <Wrench className="w-3 h-3" /> {tool}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
