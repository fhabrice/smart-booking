import { NextRequest, NextResponse } from "next/server"
import { dbUnavailable, isSupabaseConfigured } from "@/lib/server/supabase"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import { dbUpdatePayout, DbError } from "@/lib/server/db"

export const dynamic = "force-dynamic"
type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, { params }: Params) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (actor?.role !== "admin") return NextResponse.json({ ok: false, error: "Action réservée à l'administrateur." }, { status: 403 })
  try {
    const { id } = await params
    const body = await request.json()
    let patch: { status: "paid" | "rejected" | "processing"; transactionRef?: string; adminNotes?: string }
    if (body?.action === "process") {
      const transactionRef = typeof body.transactionRef === "string" ? body.transactionRef.trim().slice(0, 120) : ""
      if (!transactionRef) return NextResponse.json({ ok: false, error: "Référence de transaction requise." }, { status: 400 })
      patch = { status: "paid", transactionRef, adminNotes: typeof body.notes === "string" ? body.notes.trim().slice(0, 500) : undefined }
    } else if (body?.action === "reject") {
      patch = { status: "rejected", adminNotes: typeof body.notes === "string" ? body.notes.trim().slice(0, 500) : "Demande rejetée par l'administrateur." }
    } else if (body?.status === "processing" || body?.status === "rejected") {
      patch = {
        status: body.status,
        transactionRef: typeof body.transactionRef === "string" ? body.transactionRef.trim().slice(0, 120) : undefined,
        adminNotes: typeof body.adminNotes === "string" ? body.adminNotes.trim().slice(0, 500) : undefined,
      }
    } else {
      return NextResponse.json({ ok: false, error: "Action ou statut de retrait invalide." }, { status: 400 })
    }
    const payout = await dbUpdatePayout(id, patch)
    return NextResponse.json({ ok: true, data: payout })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de la mise à jour du retrait."
    const status = err instanceof DbError && message.includes("introuvable") ? 404 : 500
    return NextResponse.json({ ok: false, error: message }, { status })
  }
}
