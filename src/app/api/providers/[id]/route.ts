import { NextRequest, NextResponse } from "next/server"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { dbDeleteProvider, dbUpdateProvider, DbError, type ProviderPatch } from "@/lib/server/db"

export const dynamic = "force-dynamic"
type Params = { params: Promise<{ id: string }> }
const SELF_EDITABLE: (keyof ProviderPatch)[] = [
  "contactPerson", "phone", "whatsapp", "email", "city", "location", "category",
  "experience", "bio", "avatar", "payoutMethod", "payoutNumber",
]
const PAYMENT_METHODS = ["M-Pesa", "Orange Money", "Airtel Money"]

export async function PATCH(request: NextRequest, { params }: Params) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (!actor) return NextResponse.json({ ok: false, error: "Connexion requise." }, { status: 401 })
  try {
    const { id } = await params
    const body = await request.json()
    let patch: ProviderPatch
    if (actor.role === "admin") {
      patch = body as ProviderPatch
    } else if (actor.role === "provider" && actor.providerId === id) {
      if (actor.providerStatus === "suspended") return NextResponse.json({ ok: false, error: "Ce compte prestataire est suspendu." }, { status: 403 })
      if (!body || typeof body !== "object" || Object.keys(body).some((key) => !SELF_EDITABLE.includes(key as keyof ProviderPatch))) {
        return NextResponse.json({ ok: false, error: "Champ non autorisé pour le prestataire." }, { status: 403 })
      }
      patch = Object.fromEntries(SELF_EDITABLE.filter((key) => body[key] !== undefined).map((key) => [key, body[key]])) as ProviderPatch
    } else {
      return NextResponse.json({ ok: false, error: "Modification réservée au propriétaire ou à l'administrateur." }, { status: 403 })
    }
    if (Object.keys(patch).length === 0) return NextResponse.json({ ok: false, error: "Aucun champ modifiable fourni." }, { status: 400 })
    if (patch.status !== undefined) patch.verified = patch.status === "approved"
    if (patch.payoutMethod !== undefined && patch.payoutMethod !== null && !PAYMENT_METHODS.includes(patch.payoutMethod)) {
      return NextResponse.json({ ok: false, error: "Moyen de paiement Mobile Money invalide." }, { status: 400 })
    }
    if (patch.payoutNumber !== undefined && patch.payoutNumber !== null && String(patch.payoutNumber).trim().length < 6) {
      return NextResponse.json({ ok: false, error: "Numéro de paiement invalide." }, { status: 400 })
    }
    const account = await dbUpdateProvider(id, patch)
    return NextResponse.json({ ok: true, data: account })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de la mise à jour du compte."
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
    await dbDeleteProvider(id)
    return NextResponse.json({ ok: true, data: { id } })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de la suppression du compte."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
