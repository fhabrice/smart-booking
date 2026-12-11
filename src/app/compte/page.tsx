"use client"

import Link from "next/link"
import { useState } from "react"
import { useUserAuth } from "@/lib/user-auth-context"

export default function AccountPage() {
  const { user, loading, error: authError, signIn, signUp, signOut } = useUserAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [displayName, setDisplayName] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function submit(action: "login" | "signup") {
    setBusy(true)
    setError("")
    setMessage("")
    try {
      if (action === "login") {
        await signIn(email.trim(), password)
        setPassword("")
        setMessage("Connexion réussie.")
      } else {
        const result = await signUp(email.trim(), password, displayName.trim())
        setPassword("")
        setMessage(result.needsConfirmation
          ? "Si l'inscription est acceptée, consultez votre messagerie pour confirmer votre adresse."
          : "Votre compte est créé. Vous pouvez maintenant parcourir la vitrine et réserver.")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.")
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    setBusy(true)
    setError("")
    setMessage("")
    try {
      await signOut()
      setMessage("Vous êtes déconnecté.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Déconnexion impossible.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl px-5 py-16">
      <h1 className="text-3xl font-semibold">Votre compte Smart Booking</h1>
      <p className="mt-3 text-sm text-zinc-600">Connectez-vous pour gérer vos réservations et vos cérémonies. Les prestataires se connectent avec le même compte sécurisé.</p>

      {(message || error || authError) && (
        <p role="status" className={`mt-5 rounded p-3 text-sm ${error || authError ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-950"}`}>
          {error || authError || message}
        </p>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-zinc-500">Vérification de la session…</p>
      ) : user ? (
        <section className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Connecté en tant que</p>
          <p className="mt-1 font-semibold">{user.displayName || user.email}</p>
          <p className="mt-1 text-sm text-zinc-600">{user.email} · {user.role === "provider" ? "Prestataire" : "Client"}</p>
          {user.role === "provider" && user.provider && (
            <div className="mt-4 rounded-xl bg-zinc-50 p-4 text-sm dark:bg-zinc-800">
              <p className="font-medium">{user.provider.name}</p>
              <p className="mt-1 text-zinc-600 dark:text-zinc-300">Statut : {user.provider.status === "approved" ? "Approuvé" : user.provider.status === "suspended" ? "Suspendu" : "En attente de validation"}</p>
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {user.role === "provider" ? (
              <Link href="/provider/dashboard" className="rounded bg-zinc-900 px-4 py-2 text-sm text-white">Espace prestataire</Link>
            ) : (
              <Link href="/bookings" className="rounded bg-zinc-900 px-4 py-2 text-sm text-white">Mes réservations</Link>
            )}
            <button disabled={busy} onClick={() => void logout()} className="rounded border px-4 py-2 text-sm disabled:opacity-60">Se déconnecter</button>
          </div>
        </section>
      ) : (
        <form onSubmit={(event) => { event.preventDefault(); void submit("login") }} className="mt-8 space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <label className="block text-sm">Nom affiché (pour créer un compte)
            <input type="text" autoComplete="name" maxLength={120} value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="mt-1 block w-full rounded border border-zinc-300 p-3 dark:border-zinc-700 dark:bg-zinc-950" />
          </label>
          <label className="block text-sm">Adresse e-mail
            <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 block w-full rounded border border-zinc-300 p-3 dark:border-zinc-700 dark:bg-zinc-950" />
          </label>
          <label className="block text-sm">Mot de passe
            <input type="password" required minLength={8} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 block w-full rounded border border-zinc-300 p-3 dark:border-zinc-700 dark:bg-zinc-950" />
          </label>
          <div className="flex flex-wrap gap-3">
            <button disabled={busy} type="submit" className="rounded bg-zinc-900 px-4 py-2 text-white disabled:opacity-60">Se connecter</button>
            <button disabled={busy} type="button" onClick={() => void submit("signup")} className="rounded border px-4 py-2 disabled:opacity-60">Créer un compte client</button>
          </div>
          <p className="text-xs text-zinc-500">Compte prestataire ? <Link href="/provider" className="underline">Inscription / connexion prestataire</Link></p>
        </form>
      )}
    </div>
  )
}
