import { NextRequest, NextResponse } from "next/server"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { getRequestActor, hasSameOriginOrAuthenticatedUser } from "@/lib/server/authorization"
import {
  dbCreateBooking,
  dbGetBookableService,
  dbGetEvent,
  dbListBookings,
  dbLogActivity,
  DbError,
} from "@/lib/server/db"

export const dynamic = "force-dynamic"
const PAYMENT_METHODS = ["M-Pesa", "Orange Money", "Airtel Money"]
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/

function validDate(value: string) {
  if (!DATE_RE.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

function withinBookingWindow(value: string) {
  if (!validDate(value)) return false
  const selected = new Date(`${value}T00:00:00.000Z`).valueOf()
  const today = new Date()
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  const targetMonth = today.getUTCMonth() + 24
  const targetYear = today.getUTCFullYear() + Math.floor(targetMonth / 12)
  const normalizedMonth = targetMonth % 12
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate()
  const end = Date.UTC(targetYear, normalizedMonth, Math.min(today.getUTCDate(), lastDayOfTargetMonth))
  return selected >= start && selected <= end
}

function validBookingTime(value: string) {
  if (!TIME_RE.test(value)) return false
  const [hour, minute] = value.split(":").map(Number)
  return hour >= 6 && (minute === 0 || minute === 30) && !(hour === 23 && minute === 30)
}

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor) return NextResponse.json({ ok: false, error: "Connexion requise pour consulter les réservations." }, { status: 401 })
  try {
    const params = request.nextUrl.searchParams
    const ids = (params.get("ids") ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 200)
    if (actor.role === "admin") {
      if (params.get("scope") === "all") return NextResponse.json({ ok: true, data: await dbListBookings() })
      return NextResponse.json({ ok: true, data: [] })
    }
    if (actor.role === "provider" && actor.providerId) {
      return NextResponse.json({ ok: true, data: await dbListBookings({ ids, providerId: actor.providerId }) })
    }
    if (actor.role === "customer" && actor.userId) {
      return NextResponse.json({ ok: true, data: await dbListBookings({ ids, customerUserId: actor.userId }) })
    }
    return NextResponse.json({ ok: true, data: [] })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors du chargement des réservations."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!hasSameOriginOrAuthenticatedUser(request, actor)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!actor?.userId || actor.role !== "customer") {
    return NextResponse.json({ ok: false, error: "Un compte client connecté est requis pour réserver." }, { status: 401 })
  }

  try {
    const body = await request.json()
    const serviceId = typeof body?.serviceId === "string" ? body.serviceId.trim() : ""
    const customerName = typeof body?.customerName === "string" ? body.customerName.trim().slice(0, 120) : ""
    const customerPhone = typeof body?.customerPhone === "string" ? body.customerPhone.trim().slice(0, 40) : ""
    const date = typeof body?.date === "string" ? body.date.trim() : ""
    const time = typeof body?.time === "string" ? body.time.trim().slice(0, 5) : ""
    const paymentMethod = String(body?.paymentMethod ?? "")
    if (!serviceId || !customerName || customerPhone.length < 8 || !withinBookingWindow(date) || !validBookingTime(time) || !PAYMENT_METHODS.includes(paymentMethod)) {
      return NextResponse.json({ ok: false, error: "Service, date dans les 24 prochains mois, créneau valide, coordonnées client et moyen de paiement requis." }, { status: 400 })
    }

    const offer = await dbGetBookableService(serviceId)
    if (!offer) return NextResponse.json({ ok: false, error: "Cette prestation n'est pas disponible à la réservation." }, { status: 409 })

    const eventId = typeof body?.eventId === "string" && body.eventId.trim() ? body.eventId.trim() : undefined
    if (eventId && !(await dbGetEvent(eventId, actor.userId))) {
      return NextResponse.json({ ok: false, error: "Cérémonie introuvable ou non autorisée." }, { status: 404 })
    }

    const { service } = offer
    const provider = offer.provider
    const depositDue = Math.round(service.price * 0.5)
    const booking = await dbCreateBooking({
      customerUserId: actor.userId,
      providerId: provider.id,
      eventId,
      serviceId: service.id,
      serviceName: service.name,
      serviceImage: service.image,
      serviceCategory: service.category,
      date,
      time,
      duration: service.duration,
      price: service.price,
      deposit: 0,
      depositDue,
      paymentVerified: false,
      paymentMethod,
      // Une demande reste en attente tant qu'aucun paiement n'est vérifié.
      status: "pending",
      customerName,
      customerPhone,
      customerEmail: actor.email,
      providerName: provider.name,
      location: service.location,
      city: service.city,
    })
    await dbLogActivity(
      "booking_created",
      `Nouvelle réservation : ${booking.serviceName}`,
      `${booking.customerName} → ${booking.providerName} le ${booking.date} (${booking.price} USD).`,
      "client"
    )
    return NextResponse.json({ ok: true, data: booking }, { status: 201 })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de la réservation."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
