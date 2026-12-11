import { NextRequest, NextResponse } from "next/server"
import { isAdminRequest } from "@/lib/server/admin-auth"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import { dbGetBookableService, dbListCartItems, dbReplaceCartItems, DbError } from "@/lib/server/db"

export const dynamic = "force-dynamic"
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ ok: false, error: "Accès temporairement réservé à l’administrateur : authentification en cours de mise en place." }, { status: 401 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor?.userId || actor.role !== "customer") {
    return NextResponse.json({ ok: false, error: "Connexion à un compte client requise pour le panier." }, { status: 401 })
  }
  try {
    return NextResponse.json({ ok: true, data: await dbListCartItems(actor.userId) })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors du chargement du panier."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor?.userId || actor.role !== "customer") {
    return NextResponse.json({ ok: false, error: "Connexion à un compte client requise pour le panier." }, { status: 401 })
  }
  try {
    const body = await request.json()
    const rawItems: unknown = body?.items
    if (!Array.isArray(rawItems) || rawItems.length > 20) {
      return NextResponse.json({ ok: false, error: "Le panier ne peut contenir que 20 prestations au maximum." }, { status: 400 })
    }
    const cleaned: Array<{ serviceId: string; date: string; time: string; notes?: string }> = rawItems.map((rawItem: unknown) => {
      const item = rawItem && typeof rawItem === "object" ? rawItem as Record<string, unknown> : {}
      return {
        serviceId: typeof item.serviceId === "string" ? item.serviceId.trim() : "",
        date: typeof item.date === "string" ? item.date.trim() : "",
        time: typeof item.time === "string" ? item.time.trim().slice(0, 5) : "",
        notes: typeof item.notes === "string" ? item.notes.trim().slice(0, 500) : undefined,
      }
    })
    if (cleaned.some((item) => !item.serviceId || !DATE_RE.test(item.date) || !TIME_RE.test(item.time))) {
      return NextResponse.json({ ok: false, error: "Une prestation, une date ou une heure du panier est invalide." }, { status: 400 })
    }
    const bookable = await Promise.all(cleaned.map((item) => dbGetBookableService(item.serviceId)))
    if (bookable.some((service) => !service)) {
      return NextResponse.json({ ok: false, error: "Une prestation n'est plus disponible dans la vitrine." }, { status: 409 })
    }
    await dbReplaceCartItems(actor.userId, cleaned)
    return NextResponse.json({ ok: true, data: await dbListCartItems(actor.userId) })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de l'enregistrement du panier."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
