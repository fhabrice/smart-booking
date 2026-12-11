import { NextRequest, NextResponse } from "next/server"
import { isAdminRequest } from "@/lib/server/admin-auth"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import { dbUpdateBookingStatus, DbError } from "@/lib/server/db"
import type { Booking } from "@/lib/types"

export const dynamic = "force-dynamic"
type Params = { params: Promise<{ id: string }> }
const ALLOWED_STATUSES: Booking["status"][] = ["confirmed", "completed", "cancelled"]

export async function PATCH(request: NextRequest, { params }: Params) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor) return NextResponse.json({ ok: false, error: "Connexion requise." }, { status: 401 })

  try {
    const { id } = await params
    const body = await request.json()
    const status = body?.status as Booking["status"]
    if (!ALLOWED_STATUSES.includes(status)) return NextResponse.json({ ok: false, error: "Statut invalide." }, { status: 400 })

    let filter: { providerId?: string; customerUserId?: string; onlyStatuses?: Booking["status"][]; paymentVerified?: boolean }
    let verification: { paymentReference: string } | undefined

    if (actor.role === "customer" && actor.userId) {
      if (status !== "cancelled") return NextResponse.json({ ok: false, error: "Le client peut uniquement annuler une demande en attente." }, { status: 403 })
      filter = { customerUserId: actor.userId, onlyStatuses: ["pending"] }
    } else if (actor.role === "provider" && actor.providerId) {
      if (actor.providerStatus === "suspended") return NextResponse.json({ ok: false, error: "Ce compte prestataire est suspendu." }, { status: 403 })
      if (status === "cancelled") {
        filter = { providerId: actor.providerId, onlyStatuses: ["pending", "confirmed"] }
      } else if (status === "completed") {
        filter = { providerId: actor.providerId, onlyStatuses: ["confirmed"], paymentVerified: true }
      } else {
        return NextResponse.json({ ok: false, error: "Seul l'administrateur peut confirmer une réservation après vérification du paiement." }, { status: 403 })
      }
    } else if (actor.role === "admin") {
      if (status === "confirmed") {
        const reference = typeof body.paymentReference === "string" ? body.paymentReference.trim().slice(0, 120) : ""
        if (body.paymentVerified !== true || reference.length < 3) {
          return NextResponse.json({ ok: false, error: "Confirmez le paiement et sa référence avant de valider la réservation." }, { status: 400 })
        }
        verification = { paymentReference: reference }
        filter = { onlyStatuses: ["pending", "confirmed"], paymentVerified: false }
      } else if (status === "completed") {
        filter = { onlyStatuses: ["confirmed"], paymentVerified: true }
      } else {
        filter = { onlyStatuses: ["pending", "confirmed"] }
      }
    } else {
      return NextResponse.json({ ok: false, error: "Action non autorisée." }, { status: 403 })
    }

    const booking = await dbUpdateBookingStatus(id, status, filter, verification)
    return NextResponse.json({ ok: true, data: booking })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de la mise à jour."
    const statusCode = err instanceof DbError && message.includes("introuvable") ? 404 : 400
    return NextResponse.json({ ok: false, error: message }, { status: statusCode })
  }
}
