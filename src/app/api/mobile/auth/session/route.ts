import { NextRequest, NextResponse } from "next/server"
import { getRequestActor } from "@/lib/server/authorization"
import { isSupabaseConfigured } from "@/lib/server/supabase"

export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "no-store" }

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured || process.env.USER_AUTH_ENABLED !== "true") {
    return NextResponse.json({ ok: false, error: "Authentification non activée." }, { status: 503, headers: noStore })
  }

  const actor = await getRequestActor(request)
  if (!actor?.userId || (actor.role !== "customer" && actor.role !== "provider")) {
    return NextResponse.json({ ok: false, error: "Session mobile invalide ou expirée." }, { status: 401, headers: noStore })
  }

  return NextResponse.json({
    ok: true,
    data: {
      id: actor.userId,
      email: actor.email,
      role: actor.role,
      displayName: actor.displayName ?? null,
      phone: actor.phone ?? null,
      provider: actor.role === "provider" && actor.providerId
        ? {
            id: actor.providerId,
            name: actor.providerName ?? "Prestataire",
            status: actor.providerStatus ?? "pending",
          }
        : null,
    },
  }, { headers: noStore })
}
