import { useLocation } from 'react-router-dom'
import { Bell, Sun, Moon } from 'lucide-react'
import { useTheme } from '../../contexts/ThemeContext'

const PAGE_LABELS: Record<string, { title: string; subtitle: string }> = {
    '/dashboard': { title: 'Dashboard', subtitle: 'System overview and metrics' },
    '/chat': { title: 'Chat', subtitle: 'Agentic knowledge assistant' },
    '/documents': { title: 'Documents', subtitle: 'Manage and index your knowledge base' },
    '/lineage': { title: 'Lineage Explorer', subtitle: 'Trace query execution and model versions' },
    '/settings': { title: 'Settings', subtitle: 'Configure models, RAG, and system' },
}

export function Header() {
    const { pathname } = useLocation()
    const { theme, toggleTheme } = useTheme()
    const page = PAGE_LABELS[pathname] ?? { title: 'EngiMind', subtitle: '' }

    return (
        <header className="h-14 flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex-shrink-0">
            <div>
                <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{page.title}</h1>
                {page.subtitle && (
                    <p className="text-xs text-slate-500 dark:text-slate-500">{page.subtitle}</p>
                )}
            </div>

            <div className="flex items-center gap-1">
                {/* Model version badge */}
                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-900/20 border border-brand-200 dark:border-brand-800/50 mr-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-slow" />
                    <span className="text-[11px] font-medium text-brand-700 dark:text-brand-300">
                        intent-v2.4.1
                    </span>
                </div>

                <button
                    className="p-2 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-300
            hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Notifications"
                >
                    <Bell className="w-4 h-4" />
                </button>

                <button
                    onClick={toggleTheme}
                    className="p-2 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-300
            hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                >
                    {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
            </div>
        </header>
    )
}
