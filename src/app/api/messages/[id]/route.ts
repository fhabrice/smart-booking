import { NextRequest, NextResponse } from "next/server"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import { createAuthorizedMessage } from "@/lib/server/message-service"
import { DbError } from "@/lib/server/db"

export const dynamic = "force-dynamic"
type Params = { params: Promise<{ id: string }> }

/** Alias historique pour répondre dans un fil ; l'ID seul ne donne aucun droit. */
export async function POST(request: NextRequest, { params }: Params) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor) return NextResponse.json({ ok: false, error: "Connexion requise." }, { status: 401 })
  try {
    const { id } = await params
    const body: unknown = await request.json()
    const message = await createAuthorizedMessage(actor, body, id)
    return NextResponse.json({ ok: true, data: message }, { status: 201 })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de l'envoi du message."
    const status = message.includes("introuvable") || message.includes("non autorisée") ? 404 : 400
    return NextResponse.json({ ok: false, error: message }, { status })
  }
}
