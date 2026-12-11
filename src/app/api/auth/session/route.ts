import { NextRequest, NextResponse } from "next/server"
import { createUserAuthClient } from "@/lib/server/user-auth"
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/server/supabase"
import { hasSameOrigin } from "@/lib/server/authorization"

export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "no-store" }

export async function GET() {
  if (!isSupabaseConfigured) {
    return NextResponse.json({ ok: false, error: "Authentification non configurée." }, { status: 503, headers: noStore })
  }
  const client = await createUserAuthClient()
  if (!client) return NextResponse.json({ ok: false, error: "Authentification non activée." }, { status: 503, headers: noStore })
  const { data, error } = await client.auth.getUser()
  if (error || !data.user) return NextResponse.json({ ok: true, user: null }, { headers: noStore })

  const db = getSupabaseAdmin()
  if (!db) return NextResponse.json({ ok: false, error: "Base de données indisponible." }, { status: 503, headers: noStore })
  const { data: profile, error: profileError } = await db
    .from("user_profiles")
    .select("role, display_name")
    .eq("user_id", data.user.id)
    .maybeSingle()
  if (profileError || !profile) {
    return NextResponse.json({ ok: false, error: "Profil de compte indisponible." }, { status: 503, headers: noStore })
  }

  let provider: { id: string; name: string; status: string } | null = null
  if (profile.role === "provider") {
    const { data: providerRow, error: providerError } = await db
      .from("providers")
      .select("id, name, status")
      .eq("user_id", data.user.id)
      .maybeSingle()
    if (providerError || !providerRow) {
      return NextResponse.json({ ok: false, error: "Profil prestataire indisponible." }, { status: 503, headers: noStore })
    }
    provider = { id: String(providerRow.id), name: String(providerRow.name), status: String(providerRow.status) }
  }

  return NextResponse.json({
    ok: true,
    user: {
      id: data.user.id,
      email: data.user.email,
      role: profile.role,
      displayName: profile.display_name ?? null,
      provider,
    },
  }, { headers: noStore })
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403, headers: noStore })
  }
  if (!isSupabaseConfigured) {
    return NextResponse.json({ ok: false, error: "Authentification non configurée." }, { status: 503, headers: noStore })
  }
  const client = await createUserAuthClient()
  if (!client) return NextResponse.json({ ok: false, error: "Authentification non activée." }, { status: 503, headers: noStore })

  let body: { action?: string; email?: unknown; password?: unknown; displayName?: unknown }
  try { body = await request.json() } catch {
    return NextResponse.json({ ok: false, error: "Requête invalide." }, { status: 400, headers: noStore })
  }

  if (body?.action === "logout") {
    const { error } = await client.auth.signOut()
    if (error) return NextResponse.json({ ok: false, error: "Déconnexion impossible." }, { status: 500, headers: noStore })
    return NextResponse.json({ ok: true }, { headers: noStore })
  }

  const action = body?.action
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : ""
  const password = typeof body?.password === "string" ? body.password : ""
  const displayName = typeof body?.displayName === "string" ? body.displayName.trim().slice(0, 120) : ""
  if (!["login", "signup"].includes(action ?? "") || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 8 || password.length > 256) {
    return NextResponse.json({ ok: false, error: "Adresse e-mail ou mot de passe invalide (8 caractères minimum)." }, { status: 400, headers: noStore })
  }

  if (action === "signup") {
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${request.nextUrl.origin}/auth/callback`,
        data: displayName ? { full_name: displayName } : {},
      },
    })
    if (error) {
      return NextResponse.json({ ok: false, error: "Inscription impossible. Vérifiez les informations ou réessayez plus tard." }, { status: 400, headers: noStore })
    }
    // Supabase peut retourner un utilisateur vide pour éviter l'énumération
    // d'adresses déjà inscrites. Le message reste identique dans les deux cas.
    return NextResponse.json({ ok: true, needsConfirmation: !data.session }, { headers: noStore })
  }

  const { error } = await client.auth.signInWithPassword({ email, password })
  if (error) {
    return NextResponse.json({ ok: false, error: "Connexion impossible. Vérifiez vos identifiants et la confirmation de votre adresse." }, { status: 401, headers: noStore })
  }
  return NextResponse.json({ ok: true }, { headers: noStore })
}
