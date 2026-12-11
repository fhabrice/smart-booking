import { NextRequest, NextResponse } from "next/server"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { dbGetAdminThreadProvider, dbGetThreadCounterparty, dbMarkThreadRead, DbError } from "@/lib/server/db"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor) return NextResponse.json({ ok: false, error: "Connexion requise." }, { status: 401 })
  try {
    const body = await request.json()
    const threadId = typeof body?.threadId === "string" ? body.threadId.trim().slice(0, 180) : ""
    if (!threadId) return NextResponse.json({ ok: false, error: "threadId manquant." }, { status: 400 })

    if (actor.role === "admin") {
      if (!await dbGetAdminThreadProvider(threadId)) return NextResponse.json({ ok: false, error: "Fil de support introuvable." }, { status: 404 })
      await dbMarkThreadRead(threadId, "admin")
    } else {
      if (!actor.userId || !await dbGetThreadCounterparty(threadId, actor.userId)) {
        return NextResponse.json({ ok: false, error: "Conversation introuvable ou non autorisée." }, { status: 404 })
      }
      const toRole = actor.role === "customer" ? "client" : "provider"
      await dbMarkThreadRead(threadId, toRole, actor.userId)
    }
    return NextResponse.json({ ok: true, data: { threadId } })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de la mise à jour."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
