import { NextRequest, NextResponse } from "next/server"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import { createAuthorizedMessage } from "@/lib/server/message-service"
import { dbListMessages, DbError } from "@/lib/server/db"
import type { ChatMessage } from "@/lib/types"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ ok: false, error: "Accès temporairement réservé à l’administrateur : authentification en cours de mise en place." }, { status: 401 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor) return NextResponse.json({ ok: false, error: "Connexion requise." }, { status: 401 })
  try {
    const data: ChatMessage[] = actor.role === "admin"
      ? await dbListMessages({ adminThreads: true })
      : actor.userId
        ? await dbListMessages({ userId: actor.userId })
        : []
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors du chargement des conversations."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor) return NextResponse.json({ ok: false, error: "Connexion requise." }, { status: 401 })
  try {
    const body: unknown = await request.json()
    const message = await createAuthorizedMessage(actor, body)
    return NextResponse.json({ ok: true, data: message }, { status: 201 })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de l'envoi du message."
    const status = message.includes("introuvable") || message.includes("non autorisée") ? 404 : 400
    return NextResponse.json({ ok: false, error: message }, { status })
  }
}
