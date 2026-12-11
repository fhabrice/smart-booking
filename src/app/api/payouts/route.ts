import { NextRequest, NextResponse } from "next/server"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import { dbCreatePayout, dbListBookings, dbListPayouts, dbLogActivity, DbError } from "@/lib/server/db"
import { splitPayment } from "@/lib/commission"

export const dynamic = "force-dynamic"
const USD_TO_FC = Number(process.env.USD_TO_FC_RATE ?? process.env.NEXT_PUBLIC_USD_TO_FC_RATE ?? 2850) || 2850
const PAYMENT_METHODS = ["M-Pesa", "Orange Money", "Airtel Money"]

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ ok: false, error: "Accès temporairement réservé à l’administrateur : authentification en cours de mise en place." }, { status: 401 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor) return NextResponse.json({ ok: false, error: "Connexion requise." }, { status: 401 })
  try {
    if (actor.role === "admin") {
      if (request.nextUrl.searchParams.get("scope") === "all") return NextResponse.json({ ok: true, data: await dbListPayouts() })
      return NextResponse.json({ ok: true, data: [] })
    }
    if (actor.role === "provider" && actor.providerId) return NextResponse.json({ ok: true, data: await dbListPayouts(actor.providerId) })
    return NextResponse.json({ ok: false, error: "Accès réservé aux prestataires." }, { status: 403 })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors du chargement des retraits."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (actor?.role !== "provider" || !actor.providerId || !actor.userId) {
    return NextResponse.json({ ok: false, error: "Un compte prestataire connecté est requis." }, { status: 401 })
  }
  if (actor.providerStatus !== "approved") return NextResponse.json({ ok: false, error: "Seul un prestataire approuvé peut demander un retrait." }, { status: 403 })
  if (!actor.payoutNumber || !actor.payoutMethod || !PAYMENT_METHODS.includes(actor.payoutMethod)) {
    return NextResponse.json({ ok: false, error: "Enregistrez d'abord un numéro Mobile Money dans votre profil." }, { status: 400 })
  }
  try {
    const body = await request.json()
    const rawAmount = Number(body?.amountUSD ?? 0)
    if (!Number.isFinite(rawAmount) || rawAmount <= 0 || rawAmount > 10000000) {
      return NextResponse.json({ ok: false, error: "Montant invalide." }, { status: 400 })
    }
    const amountUSD = Math.round(rawAmount * 100) / 100
    if (amountUSD < 10) return NextResponse.json({ ok: false, error: "Le montant minimum de retrait est de 10 USD." }, { status: 400 })

    const [bookings, existingPayouts] = await Promise.all([
      dbListBookings({ providerId: actor.providerId }),
      dbListPayouts(actor.providerId),
    ])
    const earned = bookings
      .filter((booking) => booking.paymentVerified && (booking.status === "confirmed" || booking.status === "completed"))
      .reduce((sum, booking) => sum + (booking.providerNetUSD ?? splitPayment(booking.deposit).providerNetUSD), 0)
    const reserved = existingPayouts
      .filter((payout) => ["pending", "processing", "paid", "processed"].includes(payout.status))
      .reduce((sum, payout) => sum + payout.amountUSD, 0)
    const available = Math.max(0, earned - reserved)
    if (amountUSD > available) {
      return NextResponse.json({
        ok: false,
        error: `Le montant dépasse le solde vérifié disponible (${available.toFixed(2)} USD).`,
      }, { status: 400 })
    }

    const payout = await dbCreatePayout({
      providerId: actor.providerId,
      providerName: actor.providerName ?? "Prestataire",
      amountUSD,
      amountFC: Math.round(amountUSD * USD_TO_FC),
      method: actor.payoutMethod as "M-Pesa" | "Orange Money" | "Airtel Money",
      phoneNumber: actor.payoutNumber,
      notes: typeof body?.notes === "string" ? body.notes.trim().slice(0, 500) : undefined,
    })
    await dbLogActivity("payout_request", `Demande de retrait : ${amountUSD} USD — ${actor.providerName}`, `${actor.payoutMethod} → ${actor.payoutNumber}`, "provider")
    return NextResponse.json({ ok: true, data: payout }, { status: 201 })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de la demande de retrait."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
