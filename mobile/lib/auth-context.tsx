import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { AppState, Platform } from "react-native"
import type { Session } from "@supabase/supabase-js"
import { getMobileAuthSession, type MobileUser } from "@/lib/api"
import { getAuthRedirectUrl, isMobileAuthConfigured, mobileSupabase } from "@/lib/supabase"

type MobileAuthContextValue = {
  session: Session | null
  user: MobileUser | null
  loading: boolean
  error: string | null
  isConfigured: boolean
  signIn: (email: string, password: string) => Promise<MobileUser>
  signUp: (displayName: string, email: string, password: string) => Promise<{ needsConfirmation: boolean }>
  requestPasswordReset: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
  signOut: () => Promise<void>
  refresh: () => Promise<MobileUser | null>
}

const MobileAuthContext = createContext<MobileAuthContextValue | null>(null)

export function MobileAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<MobileUser | null>(null)
  const [loading, setLoading] = useState(isMobileAuthConfigured)
  const [error, setError] = useState<string | null>(null)

  const loadProfile = useCallback(async (accessToken: string) => {
    try {
      const profile = await getMobileAuthSession(accessToken)
      setUser(profile)
      setError(null)
      return profile
    } catch (cause) {
      setUser(null)
      setError(cause instanceof Error ? cause.message : "Profil mobile indisponible.")
      return null
    }
  }, [])

  const refresh = useCallback(async () => {
    if (!mobileSupabase) {
      setSession(null)
      setUser(null)
      setLoading(false)
      return null
    }

    try {
      const { data, error: sessionError } = await mobileSupabase.auth.getSession()
      if (sessionError || !data.session) {
        setSession(null)
        setUser(null)
        setError(sessionError?.message ?? null)
        setLoading(false)
        return null
      }

      setSession(data.session)
      const profile = await loadProfile(data.session.access_token)
      setLoading(false)
      return profile
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Session mobile indisponible.")
      setLoading(false)
      return null
    }
  }, [loadProfile])

  useEffect(() => {
    let active = true
    const supabase = mobileSupabase
    if (!supabase) return () => { active = false }

    let appStateSubscription: ReturnType<typeof AppState.addEventListener> | undefined
    if (Platform.OS !== "web") {
      if (AppState.currentState === "active") supabase.auth.startAutoRefresh()
      appStateSubscription = AppState.addEventListener("change", (state) => {
        if (state === "active") supabase.auth.startAutoRefresh()
        else supabase.auth.stopAutoRefresh()
      })
    }

    void supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (!active) return
      if (sessionError || !data.session) {
        setSession(null)
        setUser(null)
        setError(sessionError?.message ?? null)
        setLoading(false)
        return
      }
      setSession(data.session)
      await loadProfile(data.session.access_token)
      if (active) setLoading(false)
    }).catch((cause: unknown) => {
      if (!active) return
      setSession(null)
      setUser(null)
      setError(cause instanceof Error ? cause.message : "Session mobile indisponible.")
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      if (!nextSession) {
        setUser(null)
        setError(null)
        setLoading(false)
        return
      }
      // Avoid awaiting network work inside Supabase's auth-state callback.
      setTimeout(() => {
        if (active) void loadProfile(nextSession.access_token)
      }, 0)
    })

    return () => {
      active = false
      subscription.unsubscribe()
      appStateSubscription?.remove()
      if (Platform.OS !== "web") supabase.auth.stopAutoRefresh()
    }
  }, [loadProfile])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!mobileSupabase) throw new Error("L’authentification mobile n’est pas configurée.")
    const { data, error: signInError } = await mobileSupabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (signInError || !data.session) {
      throw new Error("Connexion impossible. Vérifiez vos identifiants et la confirmation de votre adresse e-mail.")
    }

    setSession(data.session)
    const profile = await loadProfile(data.session.access_token)
    if (!profile) throw new Error("Session créée, mais le profil ou les droits du compte ne sont pas encore disponibles via l’API.")
    return profile
  }, [loadProfile])

  const signUp = useCallback(async (displayName: string, email: string, password: string) => {
    if (!mobileSupabase) throw new Error("L’authentification mobile n’est pas configurée.")
    const cleanName = displayName.trim().slice(0, 120)
    const cleanEmail = email.trim().toLowerCase()
    if (cleanName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || password.length < 8 || password.length > 256) {
      throw new Error("Saisissez un nom, une adresse e-mail valide et un mot de passe de 8 caractères minimum.")
    }

    const { data, error: signUpError } = await mobileSupabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { data: { full_name: cleanName }, emailRedirectTo: getAuthRedirectUrl() },
    })
    if (signUpError) throw new Error("Inscription impossible. Vérifiez les informations ou réessayez plus tard.")

    if (!data.session) return { needsConfirmation: true }

    setSession(data.session)
    const profile = await loadProfile(data.session.access_token)
    if (!profile) throw new Error("Compte créé, mais le profil ou les droits du compte ne sont pas encore disponibles.")
    return { needsConfirmation: false }
  }, [loadProfile])

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!mobileSupabase) throw new Error("L’authentification mobile n’est pas configurée.")
    const cleanEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 254) {
      throw new Error("Saisissez une adresse e-mail valide.")
    }

    const { error: resetError } = await mobileSupabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: getAuthRedirectUrl(),
    })
    if (resetError) throw new Error("La demande de réinitialisation n’a pas pu être envoyée. Réessayez plus tard.")
  }, [])

  const updatePassword = useCallback(async (password: string) => {
    if (!mobileSupabase) throw new Error("L’authentification mobile n’est pas configurée.")
    if (password.length < 8 || password.length > 256) {
      throw new Error("Le nouveau mot de passe doit contenir entre 8 et 256 caractères.")
    }

    const { data: sessionData, error: sessionError } = await mobileSupabase.auth.getSession()
    if (sessionError || !sessionData.session) throw new Error("Le lien de réinitialisation a expiré. Demandez-en un nouveau.")

    const { error: updateError } = await mobileSupabase.auth.updateUser({ password })
    if (updateError) throw new Error("Le nouveau mot de passe n’a pas pu être enregistré. Réessayez.")
    await refresh()
  }, [refresh])

  const signOut = useCallback(async () => {
    if (mobileSupabase) {
      const { error: signOutError } = await mobileSupabase.auth.signOut()
      if (signOutError) throw new Error("Déconnexion impossible. Réessayez.")
    }
    setSession(null)
    setUser(null)
    setError(null)
  }, [])

  const value = useMemo(() => ({
    session,
    user,
    loading,
    error,
    isConfigured: isMobileAuthConfigured,
    signIn,
    signUp,
    requestPasswordReset,
    updatePassword,
    signOut,
    refresh,
  }), [session, user, loading, error, signIn, signUp, requestPasswordReset, updatePassword, signOut, refresh])

  return <MobileAuthContext.Provider value={value}>{children}</MobileAuthContext.Provider>
}

export function useMobileAuth() {
  const context = useContext(MobileAuthContext)
  if (!context) throw new Error("useMobileAuth must be used within MobileAuthProvider")
  return context
}
