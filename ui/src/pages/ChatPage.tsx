import { useState, useRef, useEffect } from 'react'
import {
    Send, Plus, MessageSquare, Wrench, Bot, User, ChevronDown, ChevronUp,
    Loader2, BookOpen, Zap
} from 'lucide-react'
import { mockChatSessions } from '../data/mockData'
import type { ChatSession, Message, ToolExecution } from '../types'
import clsx from 'clsx'
import { format } from 'date-fns'
import { emitLineageEvent } from '../services/lineage'

// ─── Mock initial messages ─────────────────────────────────────────────────
const INITIAL_MESSAGES: Message[] = [
    {
        id: 'm1',
        role: 'user',
        content: 'How do we handle database connection pool exhaustion in our services?',
        timestamp: new Date(Date.now() - 120000).toISOString(),
    },
    {
        id: 'm2',
        role: 'assistant',
        content:
            'Based on your runbook documentation, here are the key steps for handling connection pool exhaustion:\n\n**Immediate mitigation:**\n1. Check current pool utilization with `SHOW PROCESSLIST`\n2. Kill idle connections older than 300s\n3. Temporarily increase `max_connections` if headroom allows\n\n**Root cause analysis:**\n- Review slow query log for queries holding connections\n- Check for connection leaks in application code (missing `connection.close()`)\n\n**Long-term fixes:**\n- Configure `connection_timeout = 30` in your pool settings\n- Implement connection health checks with `ping()` before acquiring\n- Set `pool_recycle = 1800` to periodically recycle connections',
        timestamp: new Date(Date.now() - 115000).toISOString(),
        tool_executions: [
            {
                id: 'te1',
                tool_name: 'search_documents',
                status: 'success',
                input: { query: 'database connection pool exhaustion', top_k: 5 },
                output: 'Retrieved 5 relevant chunks from "Incident Runbook - Database Outage.md"',
                chunks_retrieved: 5,
                duration_ms: 340,
                timestamp: new Date(Date.now() - 118000).toISOString(),
            },
        ],
        intent: { type: 'SEARCH_DOCS', confidence: 0.95 },
        model_version: 'gpt-4o-2024-08',
    },
]

// ─── Tool Log Block ─────────────────────────────────────────────────────────
function ToolLogBlock({ execution }: { execution: ToolExecution }) {
    const [expanded, setExpanded] = useState(false)
    const statusColor =
        execution.status === 'success'
            ? 'text-emerald-400'
            : execution.status === 'error'
                ? 'text-red-400'
                : 'text-amber-400'

    return (
        <div className="tool-log mb-2 animate-fade-in">
            <div
                className="flex items-center justify-between cursor-pointer select-none"
                onClick={() => setExpanded(e => !e)}
            >
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-slate-500">🔧</span>
                    <span className="text-slate-300 font-medium">{execution.tool_name}</span>
                    <span className={clsx('text-[10px] font-medium', statusColor)}>
                        {execution.status === 'running' ? '● running' : execution.status === 'success' ? '✓ success' : '✗ error'}
                    </span>
                    {execution.chunks_retrieved !== undefined && (
                        <span className="text-[10px] text-slate-500">
                            📚 {execution.chunks_retrieved} chunks
                        </span>
                    )}
                    {execution.duration_ms !== undefined && (
                        <span className="text-[10px] text-slate-600">
                            {execution.duration_ms}ms
                        </span>
                    )}
                </div>
                <button className="text-slate-600 hover:text-slate-400 transition-colors">
                    {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
            </div>
            {expanded && execution.output && (
                <div className="mt-2 pt-2 border-t border-slate-800 text-slate-400 text-[11px] leading-relaxed">
                    {execution.output}
                </div>
            )}
        </div>
    )
}

// ─── Message Bubble ─────────────────────────────────────────────────────────
function MessageBubble({ msg, showToolLogs }: { msg: Message; showToolLogs: boolean }) {
    const isUser = msg.role === 'user'

    return (
        <div className={clsx('flex gap-3 animate-fade-in', isUser && 'flex-row-reverse')}>
            {/* Avatar */}
            <div
                className={clsx(
                    'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5',
                    isUser
                        ? 'bg-brand-600'
                        : 'bg-slate-800 dark:bg-slate-800 border border-slate-700'
                )}
            >
                {isUser ? (
                    <User className="w-3.5 h-3.5 text-white" />
                ) : (
                    <Bot className="w-3.5 h-3.5 text-brand-400" />
                )}
            </div>

            <div className={clsx('flex-1 max-w-[80%]', isUser && 'flex flex-col items-end')}>
                {/* Intent badge */}
                {msg.intent && (
                    <div className="flex items-center gap-2 mb-1.5">
                        <span className="badge badge-brand text-[10px]">
                            <Zap className="w-2.5 h-2.5" />
                            {msg.intent.type}
                        </span>
                        <span className="text-[10px] text-slate-400">
                            {(msg.intent.confidence * 100).toFixed(0)}% confidence
                        </span>
                        {msg.model_version && (
                            <span className="text-[10px] text-slate-500 font-mono">
                                {msg.model_version}
                            </span>
                        )}
                    </div>
                )}

                {/* Tool logs */}
                {showToolLogs && msg.tool_executions && msg.tool_executions.length > 0 && (
                    <div className="mb-2 w-full">
                        {msg.tool_executions.map(te => (
                            <ToolLogBlock key={te.id} execution={te} />
                        ))}
                    </div>
                )}

                {/* Message content */}
                <div
                    className={clsx(
                        'px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap',
                        isUser
                            ? 'bg-brand-600 text-white rounded-tr-sm'
                            : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-tl-sm'
                    )}
                >
                    {msg.is_streaming ? (
                        <span>
                            {msg.content}
                            <span className="inline-block w-0.5 h-4 bg-current ml-0.5 animate-typing" />
                        </span>
                    ) : (
                        msg.content
                    )}
                </div>

                <span className="text-[10px] text-slate-400 mt-1 px-1">
                    {format(new Date(msg.timestamp), 'HH:mm')}
                </span>
            </div>
        </div>
    )
}

// ─── Toggle Switch ──────────────────────────────────────────────────────────
function Toggle({
    label,
    checked,
    onChange,
}: {
    label: string
    checked: boolean
    onChange: (v: boolean) => void
}) {
    return (
        <label className="flex items-center gap-2 cursor-pointer select-none">
            <div
                className={clsx(
                    'relative w-8 h-4 rounded-full transition-colors duration-200',
                    checked ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-700'
                )}
                onClick={() => onChange(!checked)}
            >
                <span
                    className={clsx(
                        'absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform duration-200',
                        checked && 'translate-x-4'
                    )}
                />
            </div>
            <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">{label}</span>
        </label>
    )
}

// ─── ChatPage ───────────────────────────────────────────────────────────────
export function ChatPage() {
    const [sessions] = useState<ChatSession[]>(mockChatSessions)
    const [activeSession, setActiveSession] = useState<ChatSession>(mockChatSessions[0])
    const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES)
    const [input, setInput] = useState('')
    const [sending, setSending] = useState(false)

    // Toggles
    const [agentMode, setAgentMode] = useState(false)
    const [enableRAG, setEnableRAG] = useState(true)
    const [showToolLogs, setShowToolLogs] = useState(true)

    const messagesEndRef = useRef<HTMLDivElement>(null)
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    // ChatPage.tsx
    const handleSend = async () => {
        const content = input.trim();
        if (!content || sending) return;

        setInput('');
        setSending(true);

        const userMsg: Message = {
            id: crypto.randomUUID(),
            role: 'user',
            content,
            timestamp: new Date().toISOString(),
        };
        setMessages(prev => [...prev, userMsg]);

        // Initial Assistant Message (Empty)
        const assistantMsgId = crypto.randomUUID();
        const assistantMsg: Message = {
            id: assistantMsgId,
            role: 'assistant',
            content: '',
            timestamp: new Date().toISOString(),
            is_streaming: true,
            tool_executions: []
        };
        setMessages(prev => [...prev, assistantMsg]);

        try {
            const response = await fetch("http://localhost:7500/api/ai/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message: content,
                    session_id: activeSession.id,
                    agent_mode: agentMode,
                    rag_enabled: enableRAG
                }),
            });

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();

            while (true) {
                const { value, done } = await reader!.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                // Split by newline and filter out empty strings
                const lines = chunk.split("\n").filter(line => line.trim() !== "");

                for (const line of lines) {
                    try {
                        const payload = JSON.parse(line);

                        setMessages(prev => prev.map(m => {
                            if (m.id !== assistantMsgId) return m;

                            if (payload.type === 'intent') {
                                return { ...m, intent: { type: payload.data.intent, confidence: payload.data.confidence } };
                            }
                            if (payload.type === 'tool_result') {
                                const newTool: ToolExecution = {
                                    id: crypto.randomUUID(),
                                    tool_name: payload.tool,
                                    status: 'success',
                                    output: typeof payload.output === 'string' ? payload.output : JSON.stringify(payload.output),
                                    timestamp: new Date().toISOString()
                                };
                                return { ...m, tool_executions: [...(m.tool_executions || []), newTool] };
                            }
                            if (payload.type === 'token') {
                                // This is the part that builds the text
                                return { ...m, content: m.content + payload.token };
                            }
                            return m;
                        }));
                    } catch (e) {
                        console.error("Error parsing JSON chunk:", line, e);
                    }
                }
            }
        } catch (err) {
            console.error("Streaming error:", err);
        } finally {
            setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, is_streaming: false } : m));
            setSending(true); // actually setSending(false)
            setSending(false);
            // Emit a chat lineage event after completion
            emitLineageEvent({
                source: 'ui.chat',
                action: 'chat_completed',
                payload: { session_id: activeSession.id, message: content },
                flow: ['ui', 'backend.ai.chat', 'intent_classifier', 'mcp', 'rag', 'vector_db']
            })
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setInput(e.target.value)
        // Auto-resize
        const ta = e.target
        ta.style.height = 'auto'
        ta.style.height = Math.min(ta.scrollHeight, 200) + 'px'
    }

    const startNewChat = () => {
        setMessages([])
        setInput('')
    }

    return (
        <div className="flex h-full overflow-hidden">
            {/* Chat History Sidebar */}
            <aside className="w-56 flex-shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-800
        bg-white dark:bg-slate-950 overflow-hidden"
            >
                <div className="p-3 border-b border-slate-200 dark:border-slate-800">
                    <button onClick={startNewChat} className="btn-primary w-full justify-center gap-2 py-2">
                        <Plus className="w-4 h-4" />
                        New Chat
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
                    <p className="section-label">Recent Chats</p>
                    {sessions.map(session => (
                        <button
                            key={session.id}
                            onClick={() => setActiveSession(session)}
                            className={clsx(
                                'w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors group',
                                activeSession.id === session.id
                                    ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300'
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                            )}
                        >
                            <div className="flex items-start gap-2">
                                <MessageSquare className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                                <div className="min-w-0">
                                    <p className="font-medium truncate leading-tight">{session.title}</p>
                                    <p className="text-[10px] text-slate-400 mt-0.5">
                                        {session.message_count} messages
                                    </p>
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            </aside>

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Session header */}
                <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-800
          bg-white dark:bg-slate-950 flex items-center gap-3 flex-shrink-0"
                >
                    <BookOpen className="w-4 h-4 text-brand-500" />
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                        {activeSession.title}
                    </p>
                    <div className="ml-auto flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span className="text-[11px] text-slate-400">RAG active</span>
                    </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
                    {messages.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-400">
                            <Bot className="w-12 h-12 opacity-20" />
                            <p className="text-sm">Start a conversation with your knowledge base</p>
                            <p className="text-xs text-slate-500 text-center max-w-sm">
                                Ask questions, request summaries, or explore your engineering documentation
                            </p>
                        </div>
                    )}
                    {messages.map(msg => (
                        <MessageBubble key={msg.id} msg={msg} showToolLogs={showToolLogs} />
                    ))}
                    {sending && messages[messages.length - 1]?.role !== 'assistant' && (
                        <div className="flex gap-3 animate-fade-in">
                            <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center">
                                <Loader2 className="w-3.5 h-3.5 text-brand-400 animate-spin" />
                            </div>
                            <div className="px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-tl-sm">
                                <div className="flex gap-1 items-center">
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
                    {/* Toggle row */}
                    <div className="flex items-center gap-4 mb-3">
                        <Toggle label="Agent Mode" checked={agentMode} onChange={setAgentMode} />
                        <Toggle label="Enable RAG" checked={enableRAG} onChange={setEnableRAG} />
                        <Toggle label="Show Tool Logs" checked={showToolLogs} onChange={setShowToolLogs} />
                    </div>

                    <div className="flex items-end gap-3">
                        <textarea
                            ref={textareaRef}
                            value={input}
                            onChange={handleTextareaInput}
                            onKeyDown={handleKeyDown}
                            placeholder="Ask your knowledge base a question... (Shift+Enter for new line)"
                            className="input-field flex-1 resize-none min-h-[44px] max-h-[200px] py-3 leading-relaxed"
                            rows={1}
                            disabled={sending}
                        />
                        <button
                            onClick={handleSend}
                            disabled={!input.trim() || sending}
                            className="btn-primary h-11 w-11 p-0 justify-center flex-shrink-0"
                            title="Send message"
                        >
                            {sending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Send className="w-4 h-4" />
                            )}
                        </button>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-2 text-center">
                        {agentMode && '🤖 Agent mode active — multi-step reasoning enabled · '}
                        {enableRAG && '📚 RAG enabled — retrieving from knowledge base · '}
                        intent-v2.4.1 · gpt-4o-2024-08
                    </p>
                </div>
            </div>
        </div>
    )
}
