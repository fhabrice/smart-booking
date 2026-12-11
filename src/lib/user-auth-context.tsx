"use client"

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

export type UserRole = "customer" | "provider"
export type UserAuthSession = {
  id: string
  email?: string
  role: UserRole
  displayName?: string | null
  provider?: { id: string; name: string; status: "pending" | "approved" | "suspended" } | null
}

type AuthResponse = { ok?: boolean; error?: string; user?: UserAuthSession | null; needsConfirmation?: boolean }
type UserAuthContextType = {
  user: UserAuthSession | null
  loading: boolean
  error: string | null
  refresh: () => Promise<UserAuthSession | null>
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, displayName?: string) => Promise<{ needsConfirmation: boolean }>
  signOut: () => Promise<void>
}

const UserAuthContext = createContext<UserAuthContextType | undefined>(undefined)

async function parseResponse(response: Response): Promise<AuthResponse> {
  const data = await response.json().catch(() => ({})) as AuthResponse
  if (!response.ok || data.ok === false) throw new Error(data.error ?? "Authentification impossible.")
  return data
}

export function UserAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserAuthSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async (): Promise<UserAuthSession | null> => {
    try {
      const response = await fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin" })
      const data = await parseResponse(response)
      setUser(data.user ?? null)
      setError(null)
      return data.user ?? null
    } catch (err) {
      setUser(null)
      setError(err instanceof Error ? err.message : "Authentification indisponible.")
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (active) void refresh()
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [refresh])

  const signIn = useCallback(async (email: string, password: string) => {
    const response = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "login", email, password }),
    })
    await parseResponse(response)
    const currentUser = await refresh()
    if (!currentUser) throw new Error("La session utilisateur n'a pas pu être vérifiée.")
  }, [refresh])

  const signUp = useCallback(async (email: string, password: string, displayName?: string) => {
    const response = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "signup", email, password, displayName }),
    })
    const data = await parseResponse(response)
    if (!data.needsConfirmation) await refresh()
    return { needsConfirmation: Boolean(data.needsConfirmation) }
  }, [refresh])

  const signOut = useCallback(async () => {
    const response = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "logout" }),
    })
    await parseResponse(response)
    setUser(null)
    setError(null)
  }, [])

  const value = useMemo(() => ({ user, loading, error, refresh, signIn, signUp, signOut }), [user, loading, error, refresh, signIn, signUp, signOut])
  return <UserAuthContext.Provider value={value}>{children}</UserAuthContext.Provider>
}

export function useUserAuth() {
  const context = useContext(UserAuthContext)
  if (!context) throw new Error("useUserAuth must be used within UserAuthProvider")
  return context
}
