import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Zap, Eye, EyeOff, Sun, Moon, AlertCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { emitLineageEvent } from '../services/lineage'
import { useTheme } from '../contexts/ThemeContext'

export function LoginPage() {
    const { isAuthenticated, signIn, signUp } = useAuth()
    const { theme, toggleTheme } = useTheme()

    const [mode, setMode] = useState<'login' | 'signup'>('login')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [name, setName] = useState('')
    const [showPass, setShowPass] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    if (isAuthenticated) return <Navigate to="/dashboard" replace />

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError(null)
        setLoading(true)
        try {
            if (mode === 'login') {
                await signIn(email, password)
                emitLineageEvent({
                    source: 'ui.login',
                    action: 'sign_in',
                    payload: { email },
                    flow: ['ui', 'auth', 'db']
                })
            } else {
                await signUp(email, password, name)
                emitLineageEvent({
                    source: 'ui.login',
                    action: 'sign_up',
                    payload: { email },
                    flow: ['ui', 'auth', 'db']
                })
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Authentication failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden
      bg-gradient-to-br from-slate-50 via-white to-brand-50
      dark:from-slate-950 dark:via-[#0a0a0f] dark:to-slate-950"
        >
            {/* Ambient glow */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-brand-400/10 blur-3xl" />
                <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-brand-600/10 blur-3xl" />
            </div>

            {/* Theme toggle */}
            <button
                onClick={toggleTheme}
                className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-slate-600
          dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative w-full max-w-md">
                {/* Card */}
                <div className="card shadow-xl p-8 animate-fade-in">
                    {/* Logo */}
                    <div className="flex flex-col items-center mb-8">
                        <div className="w-16 h-16 flex items-center justify-center mb-4 overflow-hidden">
                            <img src="/engimind-logo.svg" alt="EngiMind Logo" className="w-full h-full object-contain" />
                        </div>
                        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">EngiMind</h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                            {mode === 'login' ? 'Sign in to your workspace' : 'Create your workspace'}
                        </p>
                    </div>

                    {/* Error Banner */}
                    {error && (
                        <div className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-900/20
              border border-red-200 dark:border-red-800/50 animate-fade-in"
                        >
                            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {mode === 'signup' && (
                            <div>
                                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                    Full Name
                                </label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    placeholder="Alex Chen"
                                    className="input-field"
                                    required
                                    autoComplete="name"
                                />
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="you@company.com"
                                className="input-field"
                                required
                                autoComplete="email"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showPass ? 'text' : 'password'}
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="input-field pr-10"
                                    required
                                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                                    minLength={6}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPass(v => !v)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400
                    hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                                >
                                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-primary w-full justify-center py-2.5 mt-2"
                        >
                            {loading ? (
                                <span className="flex items-center gap-2">
                                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                                    {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                                </span>
                            ) : (
                                mode === 'login' ? 'Sign In' : 'Create Account'
                            )}
                        </button>
                    </form>

                    {/* Toggle mode */}
                    <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-6">
                        {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                        <button
                            onClick={() => { setMode(m => m === 'login' ? 'signup' : 'login'); setError(null) }}
                            className="font-semibold text-brand-600 dark:text-brand-400 hover:underline"
                        >
                            {mode === 'login' ? 'Sign up' : 'Sign in'}
                        </button>
                    </p>

                    {/* Dev hint */}
                    <div className="mt-6 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <p className="text-[11px] text-slate-400 text-center">
                            <span className="font-medium">Dev mode:</span> enter any email + password to log in
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
