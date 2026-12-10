import { NextRequest, NextResponse } from "next/server"
import { createUserAuthClient } from "@/lib/server/user-auth"

export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "no-store" }

export async function GET() {
  const client = await createUserAuthClient()
  if (!client) return NextResponse.json({ ok: false, error: "Authentification non configurée." }, { status: 503, headers: noStore })
  const { data, error } = await client.auth.getUser()
  return NextResponse.json({ ok: true, user: error || !data.user ? null : { id: data.user.id, email: data.user.email } }, { headers: noStore })
}

export async function POST(request: NextRequest) {
  // Reject cross-site form posts and requests with no Origin; this endpoint is browser-only.
  const origin = request.headers.get("origin")
  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403, headers: noStore })
  }
  const client = await createUserAuthClient()
  if (!client) return NextResponse.json({ ok: false, error: "Authentification non configurée." }, { status: 503, headers: noStore })
  let body: { action?: string; email?: unknown; password?: unknown }
  try { body = await request.json() } catch {
    return NextResponse.json({ ok: false, error: "Requête invalide." }, { status: 400, headers: noStore })
  }
  if (body?.action === "logout") {
    const { error } = await client.auth.signOut()
    if (error) return NextResponse.json({ ok: false, error: "Déconnexion impossible." }, { status: 500, headers: noStore })
    return NextResponse.json({ ok: true }, { headers: noStore })
  }
  if (!["login", "signup"].includes(body?.action ?? "") || typeof body.email !== "string" || typeof body.password !== "string" || !body.email.trim() || body.email.length > 254 || body.password.length < 8 || body.password.length > 256) {
    return NextResponse.json({ ok: false, error: "Adresse e-mail et mot de passe valides requis (8 caractères minimum)." }, { status: 400, headers: noStore })
  }
  const credentials = { email: body.email.trim(), password: body.password }
  if (body.action === "signup") {
    const { data, error } = await client.auth.signUp({ ...credentials, options: { emailRedirectTo: `${request.nextUrl.origin}/auth/callback` } })
    if (error) return NextResponse.json({ ok: false, error: "Inscription impossible. Vérifiez les informations ou réessayez plus tard." }, { status: 400, headers: noStore })
    return NextResponse.json({ ok: true, needsConfirmation: !data.session }, { headers: noStore })
  }
  const { error } = await client.auth.signInWithPassword(credentials)
  if (error) return NextResponse.json({ ok: false, error: "Connexion impossible. Vérifiez votre adresse, votre mot de passe et la confirmation de votre e-mail." }, { status: 401, headers: noStore })
  return NextResponse.json({ ok: true }, { headers: noStore })
}
