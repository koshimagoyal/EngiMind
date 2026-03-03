import { useState } from 'react'
import {
    FileText, Search, TrendingUp, Cpu, Upload, MessageSquare,
    Trash2, ArrowUpRight
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { mockDocuments, mockMetrics } from '../data/mockData'
import { useToast } from '../contexts/ToastContext'
import { format } from 'date-fns'
import type { Document } from '../types'

interface MetricCardProps {
    label: string
    value: string | number
    icon: React.ReactNode
    delta?: string
    accent?: string
}

function MetricCard({ label, value, icon, delta, accent = 'text-brand-500' }: MetricCardProps) {
    return (
        <div className="card p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
                <div className={`p-2 rounded-lg bg-slate-100 dark:bg-slate-800 ${accent}`}>
                    {icon}
                </div>
                {delta && (
                    <span className="badge badge-success text-[10px]">
                        <TrendingUp className="w-3 h-3" /> {delta}
                    </span>
                )}
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 leading-none">
                {typeof value === 'number' ? value.toLocaleString() : value}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{label}</p>
        </div>
    )
}

function DocumentRowSkeleton() {
    return (
        <tr>
            {[200, 120, 80, 100, 80].map((w, i) => (
                <td key={i} className="px-6 py-4">
                    <div className={`skeleton h-4 rounded w-${w} max-w-full`} style={{ width: w }} />
                </td>
            ))}
            <td className="px-6 py-4"><div className="skeleton h-6 w-16 rounded" /></td>
        </tr>
    )
}

export function DashboardPage() {
    const navigate = useNavigate()
    const { addToast } = useToast()
    const [docs, setDocs] = useState<Document[]>(mockDocuments.slice(0, 6))
    const [loading] = useState(false)

    const handleDelete = (id: string) => {
        setDocs(prev => prev.filter(d => d.id !== id))
        addToast('success', 'Document removed', 'The document was deleted from your knowledge base.')
    }

    const metrics = [
        {
            label: 'Total Documents',
            value: mockMetrics.total_documents,
            icon: <FileText className="w-4 h-4" />,
            delta: '+12 this week',
            accent: 'text-brand-500',
        },
        {
            label: 'Total Queries',
            value: mockMetrics.total_queries,
            icon: <Search className="w-4 h-4" />,
            delta: '+340 today',
            accent: 'text-emerald-500',
        },
        {
            label: 'Most Used Tool',
            value: mockMetrics.most_used_tool,
            icon: <TrendingUp className="w-4 h-4" />,
            accent: 'text-amber-500',
        },
        {
            label: 'Active Model Version',
            value: mockMetrics.active_model_version,
            icon: <Cpu className="w-4 h-4" />,
            accent: 'text-purple-500',
        },
    ]

    return (
        <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
            {/* Metrics */}
            <section>
                <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                    System Overview
                </h2>
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                    {metrics.map(m => (
                        <MetricCard key={m.label} {...m} />
                    ))}
                </div>
            </section>

            {/* Recent Documents */}
            <section className="card overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
                    <div>
                        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            Recent Documents
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">Latest entries in your knowledge base</p>
                    </div>
                    <button
                        onClick={() => navigate('/documents')}
                        className="btn-secondary text-xs gap-1"
                    >
                        View All <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                </div>

                {docs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400">
                        <FileText className="w-10 h-10 opacity-30" />
                        <p className="text-sm">No documents yet — upload your first one</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 dark:border-slate-800">
                                    {['Name', 'Category', 'Chunks', 'Uploaded', ''].map(h => (
                                        <th
                                            key={h}
                                            className="px-6 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider"
                                        >
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/60">
                                {loading
                                    ? Array.from({ length: 4 }).map((_, i) => <DocumentRowSkeleton key={i} />)
                                    : docs.map(doc => (
                                        <tr
                                            key={doc.id}
                                            className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                                        >
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2.5">
                                                    <FileText className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[220px]">
                                                        {doc.name}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="badge badge-info">{doc.category}</span>
                                            </td>
                                            <td className="px-6 py-4 text-slate-600 dark:text-slate-400 font-mono text-xs">
                                                {doc.chunk_count}
                                            </td>
                                            <td className="px-6 py-4 text-slate-500 dark:text-slate-500 text-xs">
                                                {format(new Date(doc.uploaded_at), 'MMM d, yyyy')}
                                            </td>
                                            <td className="px-6 py-4">
                                                <button
                                                    onClick={() => handleDelete(doc.id)}
                                                    className="btn-danger"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Quick Actions */}
            <section>
                <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                    Quick Actions
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                        onClick={() => navigate('/documents')}
                        className="card p-5 flex items-center gap-4 text-left hover:shadow-md hover:border-brand-200
              dark:hover:border-brand-800/60 transition-all group"
                    >
                        <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center
              justify-center group-hover:bg-brand-100 dark:group-hover:bg-brand-900/30 transition-colors"
                        >
                            <Upload className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                Upload Document
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Add PDFs, Markdown, or text files
                            </p>
                        </div>
                    </button>

                    <button
                        onClick={() => navigate('/chat')}
                        className="card p-5 flex items-center gap-4 text-left hover:shadow-md hover:border-emerald-200
              dark:hover:border-emerald-800/60 transition-all group"
                    >
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center
              justify-center group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/30 transition-colors"
                        >
                            <MessageSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                Start New Chat
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Query your knowledge base with AI
                            </p>
                        </div>
                    </button>
                </div>
            </section>
        </div>
    )
}
