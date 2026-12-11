import { NextRequest, NextResponse } from "next/server"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { dbGetProviderByUserId, dbListProviders, DbError } from "@/lib/server/db"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor) return NextResponse.json({ ok: false, error: "Connexion requise." }, { status: 401 })
  try {
    if (actor.role === "admin") return NextResponse.json({ ok: true, data: await dbListProviders() })
    if (actor.role === "provider" && actor.userId) {
      const account = await dbGetProviderByUserId(actor.userId)
      return NextResponse.json({ ok: true, data: account ? [account] : [] })
    }
    return NextResponse.json({ ok: false, error: "Accès réservé au prestataire ou à l'administrateur." }, { status: 403 })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors du chargement des prestataires."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

/** Les fournisseurs doivent créer leur propre identité Auth via l'inscription sécurisée. */
export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  return NextResponse.json({ ok: false, error: "Les prestataires doivent créer leur compte via /provider pour le lier à une identité Auth." }, { status: 403 })
}
