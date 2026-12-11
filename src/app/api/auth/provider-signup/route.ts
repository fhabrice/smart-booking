import { NextRequest, NextResponse } from "next/server"
import { createUserAuthClient } from "@/lib/server/user-auth"
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/server/supabase"
import { dbCreateProvider, dbLogActivity, DbError } from "@/lib/server/db"
import { hasSameOrigin } from "@/lib/server/authorization"

export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "no-store" }
const paymentMethods = ["M-Pesa", "Orange Money", "Airtel Money"] as const

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : ""
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403, headers: noStore })
  }
  if (!isSupabaseConfigured) {
    return NextResponse.json({ ok: false, error: "Base de données non configurée." }, { status: 503, headers: noStore })
  }
  const auth = await createUserAuthClient()
  const db = getSupabaseAdmin()
  if (!auth || !db) {
    return NextResponse.json({ ok: false, error: "Authentification non activée." }, { status: 503, headers: noStore })
  }

  let body: Record<string, unknown>
  try { body = await request.json() } catch {
    return NextResponse.json({ ok: false, error: "Requête invalide." }, { status: 400, headers: noStore })
  }

  const email = text(body.email, 254).toLowerCase()
  const password = typeof body.password === "string" ? body.password : ""
  const name = text(body.name, 120)
  const contactPerson = text(body.contactPerson, 120)
  const phone = text(body.phone, 40)
  const payoutNumber = text(body.payoutNumber, 40)
  const payoutMethod = text(body.payoutMethod, 40)
  const city = text(body.city, 80)
  const category = text(body.category, 80)
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 8 || password.length > 256 ||
    !name || !contactPerson || phone.length < 8 || payoutNumber.length < 6 ||
    !paymentMethods.includes(payoutMethod as (typeof paymentMethods)[number]) || !city || !category
  ) {
    return NextResponse.json({ ok: false, error: "Complétez les coordonnées, l'adresse e-mail et un mot de passe de 8 caractères minimum." }, { status: 400, headers: noStore })
  }

  const { data, error } = await auth.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${request.nextUrl.origin}/auth/callback`,
      data: { full_name: contactPerson, phone },
    },
  })
  if (error || !data.user) {
    return NextResponse.json({ ok: false, error: "Inscription impossible. Vérifiez les informations ou réessayez plus tard." }, { status: 400, headers: noStore })
  }

  // L'API Auth renvoie parfois un faux utilisateur sans identités pour une
  // adresse déjà enregistrée. Ne jamais modifier le rôle d'un compte existant.
  if (!data.user.identities?.length) {
    return NextResponse.json({ ok: true, needsConfirmation: true, accountCreated: false }, { status: 202, headers: noStore })
  }

  let providerId: string | null = null
  try {
    const account = await dbCreateProvider({
      userId: data.user.id,
      name,
      contactPerson,
      phone,
      whatsapp: text(body.whatsapp, 40) || phone,
      email,
      city,
      location: text(body.location, 120) || undefined,
      category,
      experience: text(body.experience, 120) || undefined,
      bio: text(body.bio, 1200) || undefined,
      rccm: text(body.rccm, 80) || undefined,
      idNat: text(body.idNat, 80) || undefined,
      avatar: "/images/avatar-1.jpg",
      payoutMethod,
      payoutNumber,
    })
    providerId = account.id

    const { error: profileError } = await db
      .from("user_profiles")
      .upsert({
        user_id: data.user.id,
        role: "provider",
        display_name: contactPerson,
        phone,
      }, { onConflict: "user_id" })
    if (profileError) throw new DbError("Profil Auth indisponible.")

    await dbLogActivity("provider_register", `Nouvelle inscription prestataire : ${account.name}`, `${account.contactPerson} (${account.city}) — en attente de validation.`, "provider")
    return NextResponse.json({ ok: true, data: account, needsConfirmation: !data.session }, { status: 201, headers: noStore })
  } catch (err) {
    if (providerId) await db.from("providers").delete().eq("id", providerId)
    // Cet identifiant Auth vient d'être créé par cette requête ; le rollback
    // évite de laisser un compte privilégié orphelin si l'inscription échoue.
    await db.auth.admin.deleteUser(data.user.id)
    const message = err instanceof DbError && err.message.includes("existe déjà")
      ? err.message
      : "Inscription prestataire impossible. Vérifiez les informations et réessayez."
    return NextResponse.json({ ok: false, error: message }, { status: 400, headers: noStore })
  }
}
