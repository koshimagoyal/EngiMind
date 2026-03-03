import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
    LayoutDashboard,
    MessageSquare,
    FileText,
    GitBranch,
    Settings,
    ChevronLeft,
    ChevronRight,
    Zap,
    LogOut,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import clsx from 'clsx'

const NAV_ITEMS = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/chat', icon: MessageSquare, label: 'Chat' },
    { to: '/documents', icon: FileText, label: 'Documents' },
    { to: '/lineage', icon: GitBranch, label: 'Lineage Explorer' },
    { to: '/settings', icon: Settings, label: 'Settings' },
]

export function Sidebar() {
    const [collapsed, setCollapsed] = useState(false)
    const { user, signOut } = useAuth()
    const navigate = useNavigate()

    const handleSignOut = async () => {
        await signOut()
        navigate('/login')
    }

    return (
        <aside
            className={clsx(
                'flex flex-col h-screen bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800',
                'transition-all duration-200 ease-in-out flex-shrink-0',
                collapsed ? 'w-16' : 'w-60'
            )}
        >
            {/* Logo */}
            <div className="h-14 flex items-center px-4 border-b border-slate-200 dark:border-slate-800 flex-shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex items-center justify-center w-8 h-8 flex-shrink-0 relative overflow-hidden">
                        <img src="/engimind-logo.svg" alt="EngiMind Logo" className="w-full h-full object-contain" />
                    </div>
                    {!collapsed && (
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate leading-tight">
                                EngiMind
                            </p>
                            <p className="text-[10px] text-slate-400 dark:text-slate-600 truncate leading-tight">
                                Engineering Intelligence
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
                {!collapsed && (
                    <p className="section-label">Navigation</p>
                )}
                {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={({ isActive }) =>
                            clsx('nav-item', isActive && 'active', collapsed && 'justify-center px-0')
                        }
                        title={collapsed ? label : undefined}
                    >
                        <Icon className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span className="truncate">{label}</span>}
                    </NavLink>
                ))}
            </nav>

            {/* Footer: user info + collapse */}
            <div className="border-t border-slate-200 dark:border-slate-800 p-2 space-y-1">
                {!collapsed && user && (
                    <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
                        <div className="w-6 h-6 rounded-full bg-brand-600 flex items-center justify-center flex-shrink-0">
                            <span className="text-[10px] font-bold text-white">
                                {user.name.charAt(0).toUpperCase()}
                            </span>
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                                {user.name}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
                        </div>
                        <button
                            onClick={handleSignOut}
                            className="p-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            title="Sign out"
                        >
                            <LogOut className="w-3.5 h-3.5" />
                        </button>
                    </div>
                )}
                <button
                    onClick={() => setCollapsed(c => !c)}
                    className={clsx(
                        'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium',
                        'text-slate-500 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800',
                        'transition-colors',
                        collapsed && 'justify-center'
                    )}
                >
                    {collapsed ? (
                        <ChevronRight className="w-3.5 h-3.5" />
                    ) : (
                        <>
                            <ChevronLeft className="w-3.5 h-3.5" />
                            <span>Collapse</span>
                        </>
                    )}
                </button>
            </div>
        </aside>
    )
}
