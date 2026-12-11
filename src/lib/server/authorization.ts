import "server-only"
import type { NextRequest } from "next/server"
import { isAdminRequest } from "@/lib/server/admin-auth"
import { createUserAuthClient } from "@/lib/server/user-auth"
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/server/supabase"

export type AccountRole = "customer" | "provider" | "admin"

export type RequestActor = {
  role: AccountRole
  userId?: string
  email?: string
  displayName?: string
  providerId?: string
  providerName?: string
  providerStatus?: "pending" | "approved" | "suspended"
  payoutMethod?: string | null
  payoutNumber?: string | null
  contactPerson?: string
  phone?: string
}

/**
 * Résout l'identité depuis une session Supabase vérifiée par Auth. Les rôles ne
 * proviennent jamais du corps de requête, des métadonnées Auth ou du navigateur.
 * Les navigateurs gardent leur session httpOnly; l'application native présente
 * un access token Bearer validé par Supabase avant toute lecture de profil.
 * L'administrateur reste reconnu par son cookie HMAC indépendant.
 */
export async function getRequestActor(request: NextRequest): Promise<RequestActor | null> {
  if (isAdminRequest(request)) return { role: "admin" }
  if (!isSupabaseConfigured) return null

  const db = getSupabaseAdmin()
  if (!db) return null

  const authorization = request.headers.get("authorization") ?? ""
  const bearer = authorization.match(/^Bearer\s+([^\s]+)$/i)?.[1]
  let user
  if (bearer) {
    if (process.env.USER_AUTH_ENABLED !== "true") return null
    const { data, error } = await db.auth.getUser(bearer)
    if (error || !data.user) return null
    user = data.user
  } else {
    const auth = await createUserAuthClient()
    if (!auth) return null
    const { data, error } = await auth.auth.getUser()
    if (error || !data.user) return null
    user = data.user
  }

  const { data: profile, error: profileError } = await db
    .from("user_profiles")
    .select("role, display_name, phone")
    .eq("user_id", user.id)
    .maybeSingle()
  if (profileError || !profile || !["customer", "provider"].includes(profile.role)) return null

  if (profile.role === "customer") {
    return {
      role: "customer",
      userId: user.id,
      email: user.email ?? undefined,
      displayName: profile.display_name ?? undefined,
      phone: profile.phone ?? undefined,
    }
  }

  const { data: provider, error: providerError } = await db
    .from("providers")
    .select("id, name, status, payout_method, payout_number, contact_person, phone")
    .eq("user_id", user.id)
    .maybeSingle()
  if (providerError || !provider) return null

  return {
    role: "provider",
    userId: user.id,
    email: user.email ?? undefined,
    displayName: profile.display_name ?? undefined,
    providerId: String(provider.id),
    providerName: String(provider.name),
    providerStatus: provider.status,
    payoutMethod: provider.payout_method ?? null,
    payoutNumber: provider.payout_number ?? null,
    contactPerson: provider.contact_person ?? undefined,
    phone: provider.phone ?? undefined,
  }
}

/** Tous les appels qui écrivent à l'aide d'un cookie doivent être same-origin. */
export function hasSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin")
  return Boolean(origin && origin === request.nextUrl.origin)
}

/** Un access token explicite remplace le cookie navigateur pour les clients natifs. */
export function hasSameOriginOrAuthenticatedUser(request: NextRequest, actor: RequestActor | null): boolean {
  const authorization = request.headers.get("authorization") ?? ""
  const hasBearer = /^Bearer\s+[^\s]+$/i.test(authorization)
  return hasSameOrigin(request) || (hasBearer && Boolean(actor?.userId))
}

export function unauthenticated(message = "Connexion requise.") {
  return { ok: false as const, error: message }
}
