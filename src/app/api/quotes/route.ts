import { randomUUID } from "crypto"
import { NextRequest, NextResponse } from "next/server"
import { isAdminRequest } from "@/lib/server/admin-auth"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import { dbCreateQuote, dbGetBookableService, DbError } from "@/lib/server/db"
import type { QuoteData } from "@/lib/types"

export const dynamic = "force-dynamic"
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const PAYMENT_METHODS = ["M-Pesa", "Orange Money", "Airtel Money"]

function validDate(value: string) {
  if (!DATE_RE.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor?.userId || actor.role !== "customer") {
    return NextResponse.json({ ok: false, error: "Un compte client connecté est requis pour créer un devis." }, { status: 401 })
  }
  try {
    const body = await request.json()
    const customerName = typeof body?.customerName === "string" ? body.customerName.trim().slice(0, 120) : ""
    const customerPhone = typeof body?.customerPhone === "string" ? body.customerPhone.trim().slice(0, 40) : ""
    const rawItems: unknown = body?.items
    const incoming = Array.isArray(rawItems) ? rawItems.slice(0, 20) : []
    if (!customerName || customerPhone.length < 8 || incoming.length === 0 || (Array.isArray(rawItems) && rawItems.length > 20)) {
      return NextResponse.json({ ok: false, error: "Devis incomplet ou trop volumineux." }, { status: 400 })
    }
    const requested: Array<{ serviceId: string; date: string; time: string; notes?: string }> = incoming.map((rawItem: unknown) => {
      const item = rawItem && typeof rawItem === "object" ? rawItem as Record<string, unknown> : {}
      return {
        serviceId: typeof item.serviceId === "string" ? item.serviceId.trim() : "",
        date: typeof item.date === "string" ? item.date.trim() : "",
        time: typeof item.time === "string" ? item.time.trim().slice(0, 5) : "10:00",
        notes: typeof item.notes === "string" ? item.notes.trim().slice(0, 500) : undefined,
      }
    })
    if (requested.some((item) => !item.serviceId || !validDate(item.date) || !TIME_RE.test(item.time))) {
      return NextResponse.json({ ok: false, error: "Une prestation, une date ou une heure du devis est invalide." }, { status: 400 })
    }
    const offers = await Promise.all(requested.map((item) => dbGetBookableService(item.serviceId)))
    if (offers.some((offer) => !offer)) return NextResponse.json({ ok: false, error: "Une prestation du devis n'est plus disponible." }, { status: 409 })

    const items = requested.map((item, index) => ({
      id: `quote-${index}`,
      serviceId: item.serviceId,
      service: offers[index]!.service,
      date: item.date,
      time: item.time,
      notes: item.notes,
    }))
    const subtotal = items.reduce((sum, item) => sum + item.service.price, 0)
    const discount = items.length >= 3 ? Math.round(subtotal * 0.05) : 0
    const total = subtotal - discount
    const deposit = Math.round(total * 0.5)
    const today = new Date()
    const validUntil = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
    const quote: QuoteData = {
      quoteNumber: `DEV-${today.getUTCFullYear()}-${randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`,
      date: today.toISOString().slice(0, 10),
      validUntil: validUntil.toISOString().slice(0, 10),
      customerName,
      customerPhone,
      customerEmail: actor.email,
      ceremonyType: typeof body.ceremonyType === "string" ? body.ceremonyType.trim().slice(0, 80) : undefined,
      ceremonyDate: items[0]?.date,
      city: items[0]?.service.city,
      items,
      subtotal,
      discount,
      total,
      deposit,
      balance: total - deposit,
      notes: typeof body.notes === "string" ? body.notes.trim().slice(0, 1500) : undefined,
    }
    await dbCreateQuote({ ...quote, paymentMethod: PAYMENT_METHODS.includes(body.paymentMethod) ? body.paymentMethod : "M-Pesa", customerUserId: actor.userId })
    return NextResponse.json({ ok: true, data: quote }, { status: 201 })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de l'enregistrement du devis."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
