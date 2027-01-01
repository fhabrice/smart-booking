import { createClient, type SupabaseClient } from "@supabase/supabase-js"

/**
 * Client Supabase SERVEUR — FESTIKIVU 🇨🇩
 * ---------------------------------------------------------------------------
 * RÈGLE D'OR : ce module ne doit JAMAIS être importé par un composant client.
 * La clé `service_role` contourne les politiques RLS — elle reste donc
 * exclusivement côté serveur (Route Handlers /api/*).
 *
 * Le navigateur ne reçoit AUCUNE clé : toutes les données (catalogue,
 * réservations, messagerie, retraits…) transitent par /api/* en lecture
 * comme en écriture. Sans variables configurées, les routes répondent 503
 * et l'interface affiche un état vide explicite, sans catalogue de secours.
 *
 * Variables d'environnement (voir .env.example) :
 *   SUPABASE_URL                 — ex. https://xxxxxxxxxxxx.supabase.co
 *                                  (NEXT_PUBLIC_SUPABASE_URL accepté en repli)
 *   SUPABASE_SERVICE_ROLE_KEY    — clé secrète "service_role" (serveur only)
 */

const supabaseUrl =
  process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || ""
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim()
const supabaseAnonKey =
  process.env.SUPABASE_ANON_KEY?.trim() || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || ""
const validSupabaseUrl = /^https?:\/\//.test(supabaseUrl)

/** Les routes privées et mutantes nécessitent la clé service_role côté serveur. */
export const isSupabaseConfigured =
  supabaseUrl.length > 0 && supabaseServiceKey.length > 0 && validSupabaseUrl

/** La vitrine publique lit la vue dédiée services_public avec la clé anon. */
export const isSupabasePublicConfigured =
  validSupabaseUrl && (supabaseAnonKey.length > 0 || isSupabaseConfigured)

let adminClient: SupabaseClient | null = null
let publicClient: SupabaseClient | null = null

/**
 * Client Supabase "service_role" — contourne les RLS.
 * Retourne `null` si la base n'est pas configurée (les routes doivent alors
 * répondre 503 via `dbUnavailable()`).
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error("getSupabaseAdmin() ne doit jamais être appelé dans le navigateur.")
  }
  if (!isSupabaseConfigured) return null
  if (!adminClient) {
    adminClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }
  return adminClient
}

/**
 * Client de lecture publique — utilise la clé anon sur la vue services_public
 * à colonnes filtrées. La vue n'accorde aucun accès direct aux tables privées
 * et permet au catalogue de fonctionner sur un preview sans service_role.
 */
export function getSupabasePublic(): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error("getSupabasePublic() est réservé aux routes serveur.")
  }
  if (!validSupabaseUrl || !supabaseAnonKey) return null
  if (!publicClient) {
    publicClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }
  return publicClient
}

/** Réponse JSON standard quand la base n'est pas branchée. */
export function dbUnavailable() {
  return {
    ok: false as const,
    error:
      "Base de données non configurée : vérifiez SUPABASE_URL et les clés Supabase côté serveur (voir .env.example).",
  }
}
