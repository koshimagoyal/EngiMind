import React, { createContext, useCallback, useContext, useState } from 'react'
import type { Toast, ToastType } from '../types'
import { AlertCircle, CheckCircle, Info, X, AlertTriangle } from 'lucide-react'

interface ToastContextValue {
    toasts: Toast[]
    addToast: (type: ToastType, title: string, message?: string, duration?: number) => void
    removeToast: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const ICONS: Record<ToastType, React.ReactNode> = {
    success: <CheckCircle className="w-4 h-4 text-emerald-500" />,
    error: <AlertCircle className="w-4 h-4 text-red-500" />,
    warning: <AlertTriangle className="w-4 h-4 text-amber-500" />,
    info: <Info className="w-4 h-4 text-blue-500" />,
}

const BG: Record<ToastType, string> = {
    success: 'border-emerald-200 dark:border-emerald-800/50',
    error: 'border-red-200 dark:border-red-800/50',
    warning: 'border-amber-200 dark:border-amber-800/50',
    info: 'border-blue-200 dark:border-blue-800/50',
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([])

    const removeToast = useCallback((id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id))
    }, [])

    const addToast = useCallback(
        (type: ToastType, title: string, message?: string, duration = 4000) => {
            const id = crypto.randomUUID()
            setToasts(prev => [...prev, { id, type, title, message, duration }])
            setTimeout(() => removeToast(id), duration)
        },
        [removeToast]
    )

    return (
        <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
            {children}
            {/* Toast container */}
            <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 pointer-events-none">
                {toasts.map(toast => (
                    <div
                        key={toast.id}
                        className={`pointer-events-auto card px-4 py-3 flex items-start gap-3 shadow-lg
              border ${BG[toast.type]} animate-slide-in`}
                    >
                        <div className="mt-0.5 flex-shrink-0">{ICONS[toast.type]}</div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{toast.title}</p>
                            {toast.message && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{toast.message}</p>
                            )}
                        </div>
                        <button
                            onClick={() => removeToast(toast.id)}
                            className="flex-shrink-0 p-0.5 rounded-md text-slate-400 hover:text-slate-600
                dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    )
}

export function useToast() {
    const ctx = useContext(ToastContext)
    if (!ctx) throw new Error('useToast must be used within ToastProvider')
    return ctx
}
