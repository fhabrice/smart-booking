import { NextRequest, NextResponse } from "next/server"
import { isAdminRequest } from "@/lib/server/admin-auth"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import { dbCreateEvent, dbListEvents, DbError } from "@/lib/server/db"

export const dynamic = "force-dynamic"
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ ok: false, error: "Accès temporairement réservé à l’administrateur : authentification en cours de mise en place." }, { status: 401 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor) return NextResponse.json({ ok: false, error: "Connexion requise pour consulter les cérémonies." }, { status: 401 })
  if (actor.role === "admin") return NextResponse.json({ ok: true, data: [] })
  if (actor.role !== "customer" || !actor.userId) return NextResponse.json({ ok: true, data: [] })
  try {
    const ids = (request.nextUrl.searchParams.get("ids") ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 200)
    return NextResponse.json({ ok: true, data: await dbListEvents(ids, actor.userId) })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors du chargement des cérémonies."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor?.userId || actor.role !== "customer") {
    return NextResponse.json({ ok: false, error: "Un compte client connecté est requis." }, { status: 401 })
  }
  try {
    const body = await request.json()
    const type = typeof body?.type === "string" ? body.type.trim().slice(0, 80) : ""
    const title = typeof body?.title === "string" ? body.title.trim().slice(0, 160) : ""
    const date = typeof body?.date === "string" ? body.date.trim() : ""
    const city = typeof body?.city === "string" ? body.city.trim().slice(0, 80) : ""
    const guests = Number(body?.guests ?? 100)
    const budget = Number(body?.budget ?? 0)
    if (!type || !title || !DATE_RE.test(date) || !city || !Number.isInteger(guests) || guests < 1 || guests > 100000 || !Number.isFinite(budget) || budget < 0) {
      return NextResponse.json({ ok: false, error: "Champs requis : type, titre, date valide, ville et nombre d'invités." }, { status: 400 })
    }
    const event = await dbCreateEvent({
      type,
      title,
      date,
      time: typeof body.time === "string" ? body.time.slice(0, 5) : "10:00",
      city,
      venue: typeof body.venue === "string" ? body.venue.trim().slice(0, 160) : "",
      guests,
      budget,
      notes: typeof body.notes === "string" ? body.notes.trim().slice(0, 2000) : undefined,
    }, actor.userId)
    return NextResponse.json({ ok: true, data: event }, { status: 201 })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de la création de la cérémonie."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
