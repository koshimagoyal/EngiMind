import { useState } from 'react'
import {
    Cpu, Database, Bot, Sliders, Activity, CheckCircle, AlertCircle, Loader2
} from 'lucide-react'
import type { ModelSettings, RAGSettings, AgentSettings, SystemStatus } from '../types'
import { useToast } from '../contexts/ToastContext'
import clsx from 'clsx'

// ─── Sub-components ─────────────────────────────────────────────────────────
function SectionCard({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
    return (
        <div className="card">
            <div className="flex items-center gap-2.5 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
                <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                    {icon}
                </div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
            </div>
            <div className="px-6 py-5 space-y-5">{children}</div>
        </div>
    )
}

function FieldRow({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="sm:w-52 flex-shrink-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</p>
                {hint && <p className="text-[11px] text-slate-400 mt-0.5">{hint}</p>}
            </div>
            <div className="flex-1">{children}</div>
        </div>
    )
}

function StatusIndicator({ status, label }: { status: 'connected' | 'disconnected' | 'checking' | 'healthy' | 'degraded' | 'down' | 'online' | 'offline'; label: string }) {
    const config = {
        connected: { icon: <CheckCircle className="w-4 h-4 text-emerald-500" />, text: 'Connected', cls: 'text-emerald-600 dark:text-emerald-400' },
        healthy: { icon: <CheckCircle className="w-4 h-4 text-emerald-500" />, text: 'Healthy', cls: 'text-emerald-600 dark:text-emerald-400' },
        online: { icon: <CheckCircle className="w-4 h-4 text-emerald-500" />, text: 'Online', cls: 'text-emerald-600 dark:text-emerald-400' },
        disconnected: { icon: <AlertCircle className="w-4 h-4 text-red-500" />, text: 'Disconnected', cls: 'text-red-600 dark:text-red-400' },
        down: { icon: <AlertCircle className="w-4 h-4 text-red-500" />, text: 'Down', cls: 'text-red-600 dark:text-red-400' },
        offline: { icon: <AlertCircle className="w-4 h-4 text-red-500" />, text: 'Offline', cls: 'text-red-600 dark:text-red-400' },
        degraded: { icon: <AlertCircle className="w-4 h-4 text-amber-500" />, text: 'Degraded', cls: 'text-amber-600 dark:text-amber-400' },
        checking: { icon: <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />, text: 'Checking...', cls: 'text-slate-400' },
    }
    const c = config[status]
    return (
        <div className="flex items-center justify-between py-2">
            <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{label}</p>
            </div>
            <div className={clsx('flex items-center gap-1.5 text-sm font-medium', c.cls)}>
                {c.icon}
                {c.text}
            </div>
        </div>
    )
}

// ─── Settings Page ──────────────────────────────────────────────────────────
export function SettingsPage() {
    const { addToast } = useToast()

    const [modelSettings, setModelSettings] = useState<ModelSettings>({
        llm_provider: 'openai',
        llm_model: 'gpt-4o',
        embedding_model: 'text-embedding-3-large',
        intent_model_version: 'intent-v2.4.1',
    })

    const [ragSettings, setRAGSettings] = useState<RAGSettings>({
        chunk_size: 512,
        chunk_overlap: 64,
        top_k: 5,
    })

    const [agentSettings, setAgentSettings] = useState<AgentSettings>({
        confidence_threshold: 0.7,
        max_tool_iterations: 5,
        enable_agent_mode: false,
        enable_rag: true,
    })

    const [systemStatus] = useState<SystemStatus>({
        supabase: 'connected',
        backend: 'healthy',
        model_service: 'online',
    })

    const handleSave = () => {
        addToast('success', 'Settings saved', 'Your configuration has been updated.')
    }

    return (
        <div className="p-6 space-y-6 max-w-[900px] mx-auto">
            {/* Model Settings */}
            <SectionCard title="Model Settings" icon={<Cpu className="w-4 h-4" />}>
                <FieldRow label="LLM Provider" hint="Select your language model provider">
                    <select
                        className="input-field"
                        value={modelSettings.llm_provider}
                        onChange={e => setModelSettings(s => ({ ...s, llm_provider: e.target.value as ModelSettings['llm_provider'] }))}
                    >
                        <option value="openai">OpenAI</option>
                        <option value="anthropic">Anthropic</option>
                        <option value="google">Google</option>
                        <option value="local">Local (Ollama)</option>
                    </select>
                </FieldRow>
                <FieldRow label="LLM Model">
                    <select
                        className="input-field"
                        value={modelSettings.llm_model}
                        onChange={e => setModelSettings(s => ({ ...s, llm_model: e.target.value }))}
                    >
                        {modelSettings.llm_provider === 'openai' && (
                            <>
                                <option>gpt-4o</option>
                                <option>gpt-4o-mini</option>
                                <option>gpt-4-turbo</option>
                            </>
                        )}
                        {modelSettings.llm_provider === 'anthropic' && (
                            <>
                                <option>claude-3-5-sonnet-20241022</option>
                                <option>claude-3-haiku-20240307</option>
                            </>
                        )}
                        {modelSettings.llm_provider === 'google' && (
                            <>
                                <option>gemini-2.0-flash</option>
                                <option>gemini-1.5-pro</option>
                            </>
                        )}
                        {modelSettings.llm_provider === 'local' && (
                            <>
                                <option>llama3.1:70b</option>
                                <option>mistral:7b</option>
                            </>
                        )}
                    </select>
                </FieldRow>
                <FieldRow label="Embedding Model">
                    <select
                        className="input-field"
                        value={modelSettings.embedding_model}
                        onChange={e => setModelSettings(s => ({ ...s, embedding_model: e.target.value }))}
                    >
                        <option>text-embedding-3-large</option>
                        <option>text-embedding-3-small</option>
                        <option>text-embedding-ada-002</option>
                    </select>
                </FieldRow>
                <FieldRow label="Intent Model Version" hint="Read-only — deployed version">
                    <div className="input-field bg-slate-50 dark:bg-slate-800/60 text-slate-500 cursor-not-allowed flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span className="font-mono text-sm">{modelSettings.intent_model_version}</span>
                    </div>
                </FieldRow>
            </SectionCard>

            {/* RAG Settings */}
            <SectionCard title="RAG Settings" icon={<Database className="w-4 h-4" />}>
                <FieldRow label="Chunk Size" hint="Tokens per document chunk">
                    <div className="flex items-center gap-3">
                        <input
                            type="number"
                            min={128}
                            max={2048}
                            step={64}
                            value={ragSettings.chunk_size}
                            onChange={e => setRAGSettings(s => ({ ...s, chunk_size: Number(e.target.value) }))}
                            className="input-field w-28"
                        />
                        <span className="text-xs text-slate-400">tokens</span>
                    </div>
                </FieldRow>
                <FieldRow label="Chunk Overlap" hint="Token overlap between chunks">
                    <div className="flex items-center gap-3">
                        <input
                            type="number"
                            min={0}
                            max={512}
                            step={16}
                            value={ragSettings.chunk_overlap}
                            onChange={e => setRAGSettings(s => ({ ...s, chunk_overlap: Number(e.target.value) }))}
                            className="input-field w-28"
                        />
                        <span className="text-xs text-slate-400">tokens</span>
                    </div>
                </FieldRow>
                <FieldRow label="Top-K Retrieval" hint="Number of chunks retrieved per query">
                    <div className="space-y-2">
                        <input
                            type="range"
                            min={1}
                            max={20}
                            value={ragSettings.top_k}
                            onChange={e => setRAGSettings(s => ({ ...s, top_k: Number(e.target.value) }))}
                            className="w-full accent-brand-600"
                        />
                        <div className="flex justify-between text-[11px] text-slate-400">
                            <span>1</span>
                            <span className="font-semibold text-brand-600 dark:text-brand-400">
                                {ragSettings.top_k} chunks
                            </span>
                            <span>20</span>
                        </div>
                    </div>
                </FieldRow>
            </SectionCard>

            {/* Agent Settings */}
            <SectionCard title="Agent Settings" icon={<Bot className="w-4 h-4" />}>
                <FieldRow label="Confidence Threshold" hint="Minimum intent confidence to proceed">
                    <div className="space-y-2">
                        <input
                            type="range"
                            min={0.5}
                            max={1.0}
                            step={0.05}
                            value={agentSettings.confidence_threshold}
                            onChange={e => setAgentSettings(s => ({ ...s, confidence_threshold: Number(e.target.value) }))}
                            className="w-full accent-brand-600"
                        />
                        <div className="flex justify-between text-[11px] text-slate-400">
                            <span>0.50</span>
                            <span className="font-semibold text-brand-600 dark:text-brand-400">
                                {agentSettings.confidence_threshold.toFixed(2)}
                            </span>
                            <span>1.00</span>
                        </div>
                    </div>
                </FieldRow>
                <FieldRow label="Max Tool Iterations" hint="Maximum agentic loop iterations">
                    <input
                        type="number"
                        min={1}
                        max={20}
                        value={agentSettings.max_tool_iterations}
                        onChange={e => setAgentSettings(s => ({ ...s, max_tool_iterations: Number(e.target.value) }))}
                        className="input-field w-28"
                    />
                </FieldRow>
            </SectionCard>

            {/* System Status */}
            <SectionCard title="System Status" icon={<Activity className="w-4 h-4" />}>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    <StatusIndicator status={systemStatus.supabase} label="Supabase Connection" />
                    <StatusIndicator status={systemStatus.backend} label="Backend API" />
                    <StatusIndicator status={systemStatus.model_service} label="Model Service" />
                </div>
            </SectionCard>

            {/* Save */}
            <div className="flex justify-end">
                <button onClick={handleSave} className="btn-primary px-8">
                    Save Settings
                </button>
            </div>
        </div>
    )
}
