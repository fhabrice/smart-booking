import "server-only"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

/** Client limité à la clé publique. Les identités sont vérifiées par Supabase,
 * jamais déduites des métadonnées ou du contenu non vérifié d'un cookie. */
export async function createUserAuthClient() {
  // Activation explicite après vérification du projet Supabase et des droits.
  if (process.env.USER_AUTH_ENABLED !== "true") return null
  const url = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim()
  const key = (process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim()
  if (!url || !key) return null
  const store = await cookies()
  return createServerClient(url, key, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" },
    cookies: {
      getAll() { return store.getAll() },
      setAll(changes) {
        for (const { name, value, options } of changes) {
          store.set(name, value, { ...options, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" })
        }
      },
    },
  })
}

export async function verifiedUser() {
  const client = await createUserAuthClient()
  if (!client) return null
  const { data, error } = await client.auth.getUser()
  return error ? null : data.user
}
