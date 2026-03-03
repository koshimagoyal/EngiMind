import { useState, useRef, useEffect } from 'react'
import { Upload, FileText, Trash2, CheckCircle, Loader2, AlertCircle } from 'lucide-react'
import { mockDocuments } from '../data/mockData'
import type { Document, DocumentStatus, UploadProgress } from '../types'
import { useToast } from '../contexts/ToastContext'
import { documentsApi } from '../services/api'
import { emitLineageEvent } from '../services/lineage'
import { format } from 'date-fns'
import clsx from 'clsx'

const STATUS_STEPS: DocumentStatus[] = ['extracting', 'chunking', 'embedding', 'completed']
const STATUS_LABELS: Record<DocumentStatus, string> = {
    extracting: 'Extracting text',
    chunking: 'Chunking content',
    embedding: 'Generating embeddings',
    completed: 'Completed',
    failed: 'Failed',
}

function UploadProgressCard({ progress }: { progress: UploadProgress }) {
    const stepIdx = STATUS_STEPS.indexOf(progress.status)

    return (
        <div className="card p-4 animate-fade-in">
            <div className="flex items-center gap-3 mb-3">
                <FileText className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate flex-1">
                    {progress.file_name}
                </p>
                {progress.status === 'completed' ? (
                    <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                ) : progress.status === 'failed' ? (
                    <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                ) : (
                    <Loader2 className="w-4 h-4 text-brand-500 animate-spin flex-shrink-0" />
                )}
            </div>

            {/* Step indicators */}
            <div className="flex items-center gap-1 mt-2">
                {STATUS_STEPS.map((step, i) => (
                    <div key={step} className="flex items-center gap-1 flex-1">
                        <div
                            className={clsx(
                                'h-1.5 flex-1 rounded-full transition-all duration-500',
                                i <= stepIdx
                                    ? progress.status === 'failed'
                                        ? 'bg-red-500'
                                        : 'bg-brand-500'
                                    : 'bg-slate-200 dark:bg-slate-800'
                            )}
                        />
                    </div>
                ))}
            </div>
            <p className={clsx(
                'text-[11px] mt-1.5',
                progress.status === 'failed' ? 'text-red-500' : 'text-slate-500'
            )}>
                {progress.status === 'failed'
                    ? progress.error ?? 'Processing failed'
                    : STATUS_LABELS[progress.status]}
            </p>
        </div>
    )
}

function CategoryBadge({ category }: { category: string }) {
    const colorMap: Record<string, string> = {
        Architecture: 'badge-brand',
        API: 'badge-info',
        Runbook: 'badge-warning',
        Design: 'badge-success',
        Research: 'badge-info',
        Other: 'badge badge-grayscale',
    }
    return <span className={colorMap[category] ?? 'badge'}>{category}</span>
}

function formatBytes(bytes?: number) {
    if (!bytes) return '—'
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function DocumentsPage() {
    const { addToast } = useToast()
    const [docs, setDocs] = useState<Document[]>([])
    const [uploads, setUploads] = useState<UploadProgress[]>([])
    const [dragging, setDragging] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const uploadFile = async (file: File) => {
        const progress: UploadProgress = {
            file_name: file.name,
            status: 'extracting',
            progress: 0,
        }
        setUploads(prev => [...prev, progress])
        try {
            // upload to Supabase Storage and insert metadata record
            const { path } = await (await import('../services/supabase')).uploadToStorage(file)
            // Emit lineage: UI -> Supabase Storage
            emitLineageEvent({
                source: 'ui.documents',
                action: 'upload_to_storage',
                payload: { filename: file.name, storage_path: path },
                flow: ['ui', 'supabase.storage']
            })
            const docId = crypto.randomUUID()
            await (await import('../services/supabase')).insertUploadedDocument({ document_id: docId, filename: file.name, storage_path: path })
            
            // 2. Notify Backend to process RAG (TensorFlow + Vector DB)
            setUploads(prev => prev.map(p => p.file_name === file.name ? { ...p, status: 'embedding' } : p));
            
            const procRes = await fetch("http://localhost:7500/api/ai/process-document", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    file_path: path,
                    document_id: docId,
                    file_name: file.name
                })
            });

            // Emit lineage: backend document processing triggered
            emitLineageEvent({
                source: 'ui.documents',
                action: 'process_document_requested',
                payload: { document_id: docId, file_name: file.name },
                flow: ['ui', 'backend.api', 'rag', 'tensor_flow', 'vector_db']
            })

            // update status to completed
            setUploads(prev => prev.map(p => p.file_name === file.name ? { ...p, status: 'completed' } : p))
            // refresh document list from server
            try {
                // fetch uploaded documents list from Supabase
                const sup = await import('../services/supabase')
                const { data: uploaded } = await sup.supabase.from('uploaded_documents').select('*').order('created_at', { ascending: false }).limit(50)
                const docsFromServer = (uploaded || []).map((d: any) => ({
                    id: d.document_id,
                    name: d.filename || d.document_id || 'doc',
                    category: 'Other',
                    chunk_count: 0,
                    model_version: 'embed-v3.1',
                    status: d.status ?? 'uploaded',
                    uploaded_at: d.created_at,
                    size_bytes: undefined,
                }))
                setDocs(prev => [...docsFromServer, ...prev])
            } catch (e) {
                // ignore list fetch errors
            }
            addToast('success', 'Document indexed', `${file.name} is ready.`)
        } catch (err: any) {
            setUploads(prev => prev.map(p => p.file_name === file.name ? { ...p, status: 'failed', error: err?.message ?? 'Upload failed' } : p))
            addToast('error', 'Upload failed', `${file.name}: ${err?.message ?? 'unknown error'}`)
        } finally {
            // remove upload card after short delay when completed
            setTimeout(() => setUploads(prev => prev.filter(p => p.file_name !== file.name)), 2000)
        }
    }

    const handleFiles = (files: FileList | null) => {
        if (!files) return
        Array.from(files).forEach(file => {
            const allowed = ['application/pdf', 'text/plain', 'text/markdown', 'text/x-markdown']
            const ext = file.name.split('.').pop()?.toLowerCase()
            if (!allowed.includes(file.type) && !['pdf', 'md', 'txt'].includes(ext ?? '')) {
                addToast('error', 'Unsupported file type', `${file.name} — only PDF, MD, TXT allowed.`)
                return
            }
            uploadFile(file)
        })
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        setDragging(false)
        handleFiles(e.dataTransfer.files)
    }

    const handleDelete = (id: string) => {
        // attempt to delete from Supabase uploaded_documents and storage
        ;(async () => {
            try {
                const sup = await import('../services/supabase')
                // get the record to remove storage path
                const { data } = await sup.supabase.from('uploaded_documents').select('storage_path').eq('document_id', id).single()
                if (data?.storage_path) {
                    // remove file from storage
                    await sup.supabase.storage.from('documents').remove([data.storage_path])
                }
                await sup.supabase.from('uploaded_documents').delete().eq('document_id', id)
            } catch (e) {
                // ignore errors but log
                console.error('delete error', e)
            } finally {
                setDocs(prev => prev.filter(d => d.id !== id))
                addToast('success', 'Document deleted', 'Removed from your knowledge base.')
            }
        })()
    }


    useEffect(() => {
        // fetch uploaded_documents on mount
        ;(async () => {
            try {
                const sup = await import('../services/supabase')
                const { data: uploaded, error } = await sup.supabase.from('uploaded_documents').select('*').order('created_at', { ascending: false }).limit(50)
                if (error) throw error
                const docsFromServer = (uploaded || []).map((d: any) => ({
                    id: d.document_id,
                    name: d.filename || d.document_id || 'doc',
                    category: 'Other',
                    chunk_count: 0,
                    model_version: 'embed-v3.1',
                    status: d.status ?? 'uploaded',
                    uploaded_at: d.created_at,
                    size_bytes: undefined,
                }))
                setDocs(docsFromServer)
            } catch (e) {
                // fallback to mock data
                setDocs(mockDocuments)
            }
        })()
    }, [])

    return (
        <div className="p-6 space-y-6 max-w-[1200px] mx-auto">
            {/* Upload Area */}
            <section>
                <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                    Upload Documents
                </h2>
                <div
                    className={clsx(
                        'border-2 border-dashed rounded-2xl p-10 flex flex-col items-center gap-4 transition-all cursor-pointer',
                        dragging
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/10'
                            : 'border-slate-200 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700 hover:bg-slate-50 dark:hover:bg-slate-900/60'
                    )}
                    onDragOver={e => { e.preventDefault(); setDragging(true) }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <div className={clsx(
                        'w-12 h-12 rounded-xl flex items-center justify-center transition-colors',
                        dragging
                            ? 'bg-brand-100 dark:bg-brand-900/30'
                            : 'bg-slate-100 dark:bg-slate-800'
                    )}>
                        <Upload className={clsx('w-5 h-5', dragging ? 'text-brand-600' : 'text-slate-400')} />
                    </div>
                    <div className="text-center">
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            Drop files here, or <span className="text-brand-600 dark:text-brand-400">browse</span>
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                            Supported: <span className="font-mono">PDF · MD · TXT</span>
                        </p>
                    </div>
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept=".pdf,.md,.txt,text/plain,text/markdown,application/pdf"
                        className="hidden"
                        onChange={e => handleFiles(e.target.files)}
                    />
                </div>

                {/* Upload progress cards */}
                {uploads.length > 0 && (
                    <div className="mt-4 space-y-3">
                        {uploads.map(u => (
                            <UploadProgressCard key={u.file_name} progress={u} />
                        ))}
                    </div>
                )}
            </section>

            {/* Documents Table */}
            <section className="card overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Knowledge Base
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">{docs.length} documents indexed</p>
                </div>

                {docs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400">
                        <FileText className="w-10 h-10 opacity-30" />
                        <p className="text-sm">No documents yet — upload your first file above</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 dark:border-slate-800">
                                    {['Document Name', 'Category', 'Chunks', 'Embed Model', 'Size', 'Uploaded At', ''].map(h => (
                                        <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/60">
                                {docs.map(doc => (
                                    <tr key={doc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2.5">
                                                <FileText className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                                <span className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[200px]">
                                                    {doc.name}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <CategoryBadge category={doc.category} />
                                        </td>
                                        <td className="px-6 py-4 font-mono text-xs text-slate-600 dark:text-slate-400">
                                            {doc.chunk_count}
                                        </td>
                                        <td className="px-6 py-4 font-mono text-xs text-slate-500">
                                            {doc.model_version}
                                        </td>
                                        <td className="px-6 py-4 text-xs text-slate-500">
                                            {formatBytes(doc.size_bytes)}
                                        </td>
                                        <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                                            {format(new Date(doc.uploaded_at), 'MMM d, yyyy')}
                                        </td>
                                        <td className="px-6 py-4">
                                            <button onClick={() => handleDelete(doc.id)} className="btn-danger">
                                                <Trash2 className="w-3.5 h-3.5" /> Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    )
}
