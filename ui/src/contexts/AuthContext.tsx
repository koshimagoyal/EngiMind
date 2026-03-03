import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { User } from '../types'
import { authService } from '../services/supabase'

interface AuthState {
    user: User | null
    isLoading: boolean
    isAuthenticated: boolean
}

interface AuthContextValue extends AuthState {
    signIn: (email: string, password: string) => Promise<void>
    signUp: (email: string, password: string, name: string) => Promise<void>
    signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        // Check for existing session
        const initAuth = async () => {
            try {
                const session = await authService.getSession()
                if (session?.user) {
                    setUser({
                        id: session.user.id,
                        email: session.user.email ?? '',
                        name: session.user.user_metadata?.name ?? session.user.email ?? '',
                        avatar_url: session.user.user_metadata?.avatar_url,
                        created_at: session.user.created_at,
                    })
                }
            } finally {
                setIsLoading(false)
            }
        }

        initAuth()

        // Listen for auth changes
        try {
            const { data } = authService.onAuthStateChange((event, session) => {
                if (event === 'SIGNED_IN' && session) {
                    const s = session as { user: { id: string; email?: string; user_metadata?: { name?: string; avatar_url?: string }; created_at: string } }
                    setUser({
                        id: s.user.id,
                        email: s.user.email ?? '',
                        name: s.user.user_metadata?.name ?? s.user.email ?? '',
                        avatar_url: s.user.user_metadata?.avatar_url,
                        created_at: s.user.created_at,
                    })
                } else if (event === 'SIGNED_OUT') {
                    setUser(null)
                }
            })
            return () => data.subscription.unsubscribe()
        } catch {
            return undefined
        }
    }, [])

    const signIn = useCallback(async (email: string, password: string) => {
        const data = await authService.signIn(email, password)
        if (data.user) {
            setUser({
                id: data.user.id,
                email: data.user.email ?? '',
                name: data.user.user_metadata?.name ?? data.user.email ?? '',
                created_at: data.user.created_at,
            })
        }
    }, [])

    const signUp = useCallback(async (email: string, password: string, name: string) => {
        await authService.signUp(email, password, name)
    }, [])

    const signOut = useCallback(async () => {
        try {
            await authService.signOut()
        } catch {
            // ignore
        }
        setUser(null)
    }, [])

    return (
        <AuthContext.Provider
            value={{ user, isLoading, isAuthenticated: !!user, signIn, signUp, signOut }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error('useAuth must be used within AuthProvider')
    return ctx
}
