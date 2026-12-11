import { NextResponse } from "next/server"
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/server/supabase"

export const dynamic = "force-dynamic"

/** Contrôle synthétique du schéma et de la clé service côté serveur. */
export async function GET() {
  if (!isSupabaseConfigured) {
    return NextResponse.json({ ok: false, database: "not_configured" }, { status: 503, headers: { "Cache-Control": "no-store" } })
  }
  const db = getSupabaseAdmin()
  if (!db) return NextResponse.json({ ok: false, database: "unavailable" }, { status: 503 })

  const { error } = await db.from("user_profiles").select("user_id", { head: true, count: "exact" })
  if (error) {
    return NextResponse.json({ ok: false, database: "unavailable", schema: "not_ready" }, { status: 503, headers: { "Cache-Control": "no-store" } })
  }

  const url = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim()
  let projectRef: string | null = null
  try { projectRef = new URL(url).hostname.split(".")[0] ?? null } catch {}
  return NextResponse.json({
    ok: true,
    service: "smart-booking",
    database: "connected",
    projectRef,
  }, { headers: { "Cache-Control": "no-store" } })
}
