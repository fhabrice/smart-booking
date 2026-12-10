"use client"

import { useEffect, useState } from "react"

type Account = { id: string; email?: string }
export default function AccountPage() {
  const [user, setUser] = useState<Account | null>(null)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  async function refresh() {
    try {
      const response = await fetch("/api/auth/session", { cache: "no-store" })
      const data = await response.json()
      if (!response.ok) { setMessage(data.error ?? "Authentification indisponible."); return }
      setUser(data.user)
    } catch { setMessage("Impossible de joindre le serveur.") }
  }
  useEffect(() => {
    let active = true
    fetch("/api/auth/session", { cache: "no-store" })
      .then(async (response) => ({ response, data: await response.json() }))
      .then(({ response, data }) => {
        if (!active) return
        if (!response.ok) setMessage(data.error ?? "Authentification indisponible.")
        else setUser(data.user)
      })
      .catch(() => { if (active) setMessage("Impossible de joindre le serveur.") })
    return () => { active = false }
  }, [])
  async function submit(action: "login" | "signup" | "logout") {
    setBusy(true); setMessage("")
    try {
      const response = await fetch("/api/auth/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, email, password }) })
      const data = await response.json()
      if (!response.ok) { setMessage(data.error ?? "Une erreur est survenue."); return }
      setPassword("")
      if (data.needsConfirmation) setMessage("Si l'inscription est acceptée, consultez votre messagerie pour confirmer votre adresse.")
      else { await refresh(); setMessage(action === "logout" ? "Vous êtes déconnecté." : "Connexion réussie.") }
    } catch { setMessage("Impossible de joindre le serveur.") } finally { setBusy(false) }
  }
  return <div className="mx-auto max-w-md px-5 py-16"><h1 className="text-3xl font-semibold">Votre compte</h1><p className="mt-3 text-sm text-zinc-600">La connexion aux espaces client et prestataire est en cours de sécurisation.</p>{message && <p role="status" className="mt-4 rounded bg-amber-50 p-3 text-sm">{message}</p>}{user ? <div className="mt-6"><p>Connecté : {user.email}</p><button disabled={busy} onClick={() => void submit("logout")} className="mt-4 rounded bg-zinc-900 px-4 py-2 text-white">Se déconnecter</button></div> : <form onSubmit={(event) => { event.preventDefault(); void submit("login") }} className="mt-6 space-y-4"><label className="block text-sm">Adresse e-mail<input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 block w-full rounded border border-zinc-300 p-3" /></label><label className="block text-sm">Mot de passe<input type="password" required minLength={8} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 block w-full rounded border border-zinc-300 p-3" /></label><div className="flex gap-3"><button disabled={busy} type="submit" className="rounded bg-zinc-900 px-4 py-2 text-white">Se connecter</button><button disabled={busy} type="button" onClick={() => void submit("signup")} className="rounded border px-4 py-2">Créer un compte</button></div></form>}</div>
}
