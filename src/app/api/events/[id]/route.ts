import { NextRequest, NextResponse } from "next/server"
import { isAdminRequest } from "@/lib/server/admin-auth"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { getRequestActor } from "@/lib/server/authorization"
import { dbGetEvent, DbError } from "@/lib/server/db"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor) return NextResponse.json({ ok: false, error: "Connexion requise." }, { status: 401 })
  if (actor.role === "provider") return NextResponse.json({ ok: false, error: "Accès non autorisé." }, { status: 403 })
  try {
    const { id } = await params
    const event = await dbGetEvent(id, actor.role === "admin" ? undefined : actor.userId)
    if (!event) return NextResponse.json({ ok: false, error: "Cérémonie introuvable." }, { status: 404 })
    return NextResponse.json({ ok: true, data: event })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors du chargement."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
