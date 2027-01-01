import { NextRequest, NextResponse } from "next/server"
import { dbUnavailable, isSupabaseConfigured, isSupabasePublicConfigured } from "@/lib/server/supabase"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import {
  dbDeleteService,
  dbGetService,
  dbGetServiceOwner,
  dbListPublicServices,
  dbLogActivity,
  dbUpdateService,
  DbError,
  type ServicePatch,
} from "@/lib/server/db"

export const dynamic = "force-dynamic"
type Params = { params: Promise<{ id: string }> }
const PROVIDER_EDITABLE = new Set([
  "name", "category", "description", "longDescription", "price", "priceUnit",
  "duration", "image", "images", "city", "location", "features", "instant", "paused",
])

export async function GET(request: NextRequest, { params }: Params) {
  if (!isSupabasePublicConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  try {
    const { id } = await params
    const actor = await getRequestActor(request)
    if (actor?.role === "admin") {
      if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
      const service = await dbGetService(id)
      return service ? NextResponse.json({ ok: true, data: service }) : NextResponse.json({ ok: false, error: "Prestation introuvable." }, { status: 404 })
    }
    if (actor?.role === "provider" && actor.providerId) {
      if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
      const owner = await dbGetServiceOwner(id)
      if (owner?.providerId === actor.providerId) {
        const service = await dbGetService(id)
        return service ? NextResponse.json({ ok: true, data: service }) : NextResponse.json({ ok: false, error: "Prestation introuvable." }, { status: 404 })
      }
    }
    const service = (await dbListPublicServices()).find((item) => item.id === id)
    return service
      ? NextResponse.json({ ok: true, data: service })
      : NextResponse.json({ ok: false, error: "Prestation introuvable." }, { status: 404 })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors du chargement."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor) return NextResponse.json({ ok: false, error: "Connexion requise." }, { status: 401 })
  try {
    const { id } = await params
    const body = await request.json()
    let patch: ServicePatch
    if (actor.role === "admin") {
      patch = body as ServicePatch
    } else if (actor.role === "provider" && actor.providerId) {
      if (actor.providerStatus === "suspended") return NextResponse.json({ ok: false, error: "Ce compte prestataire est suspendu." }, { status: 403 })
      if (!body || typeof body !== "object" || Object.keys(body).some((key) => !PROVIDER_EDITABLE.has(key))) {
        return NextResponse.json({ ok: false, error: "Champ non autorisé pour le prestataire." }, { status: 403 })
      }
      const owner = await dbGetServiceOwner(id)
      if (!owner || owner.providerId !== actor.providerId) return NextResponse.json({ ok: false, error: "Prestation introuvable." }, { status: 404 })
      patch = { ...(body as ServicePatch), adminApprovalStatus: "pending", adminFeedback: null }
    } else {
      return NextResponse.json({ ok: false, error: "Action non autorisée." }, { status: 403 })
    }
    if (!patch || Object.keys(patch).length === 0) return NextResponse.json({ ok: false, error: "Aucun champ modifiable fourni." }, { status: 400 })

    const before = actor.role === "admin" ? await dbGetService(id) : null
    const service = await dbUpdateService(id, patch)
    if (actor.role === "admin" && before && patch.adminApprovalStatus && before.adminApprovalStatus !== patch.adminApprovalStatus) {
      await dbLogActivity(
        patch.adminApprovalStatus === "approved" ? "service_approve" : "service_reject",
        patch.adminApprovalStatus === "approved" ? `Prestation approuvée : ${service.name}` : `Prestation rejetée : ${service.name}`,
        patch.adminFeedback ?? undefined,
      )
    }
    return NextResponse.json({ ok: true, data: service })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de la mise à jour."
    const status = err instanceof DbError && message.includes("introuvable") ? 404 : 500
    return NextResponse.json({ ok: false, error: message }, { status })
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (actor?.role !== "admin") return NextResponse.json({ ok: false, error: "Suppression réservée à l'administrateur." }, { status: 403 })
  try {
    const { id } = await params
    await dbDeleteService(id)
    return NextResponse.json({ ok: true, data: { id } })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de la suppression."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
