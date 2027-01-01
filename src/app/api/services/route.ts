import { NextRequest, NextResponse } from "next/server"
import { dbUnavailable, isSupabaseConfigured, isSupabasePublicConfigured } from "@/lib/server/supabase"
import { getRequestActor, hasSameOrigin } from "@/lib/server/authorization"
import {
  dbCreateService,
  dbListAllServices,
  dbListProviderServices,
  dbListProviderServicesById,
  dbListPublicServices,
  dbLogActivity,
  DbError,
} from "@/lib/server/db"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams
    const scope = params.get("scope")
    const providerName = params.get("provider")?.trim()
    if (scope === "all") {
      const actor = await getRequestActor(request)
      if (actor?.role !== "admin") return NextResponse.json({ ok: false, error: "Accès réservé à l'administrateur." }, { status: 401 })
      if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
      return NextResponse.json({ ok: true, data: await dbListAllServices() })
    }
    if (scope === "mine" || providerName) {
      const actor = await getRequestActor(request)
      if (actor?.role === "admin") {
        if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
        if (!providerName) return NextResponse.json({ ok: true, data: await dbListAllServices() })
        return NextResponse.json({ ok: true, data: await dbListProviderServices(providerName) })
      }
      if (actor?.role !== "provider" || !actor.providerId) {
        return NextResponse.json({ ok: false, error: "Espace prestataire réservé aux comptes connectés." }, { status: 401 })
      }
      if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
      return NextResponse.json({ ok: true, data: await dbListProviderServicesById(actor.providerId) })
    }
    if (!isSupabasePublicConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
    return NextResponse.json({ ok: true, data: await dbListPublicServices() })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors du chargement des prestations."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ ok: false, error: "Origine non autorisée." }, { status: 403 })
  if (!isSupabaseConfigured) return NextResponse.json(dbUnavailable(), { status: 503 })
  const actor = await getRequestActor(request)
  if (actor?.role !== "provider" || !actor.providerId) {
    return NextResponse.json({ ok: false, error: "Un compte prestataire connecté est requis." }, { status: 401 })
  }
  if (actor.providerStatus === "suspended") {
    return NextResponse.json({ ok: false, error: "Ce compte prestataire est suspendu." }, { status: 403 })
  }
  try {
    const body = await request.json()
    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 120) : ""
    const category = typeof body?.category === "string" ? body.category.trim().slice(0, 80) : ""
    const price = Number(body?.price)
    const duration = Number(body?.duration ?? 240)
    if (!name || !category || !Number.isFinite(price) || price <= 0 || price > 10000000 || !Number.isInteger(duration) || duration < 15 || duration > 100000) {
      return NextResponse.json({ ok: false, error: "Nom, catégorie, prix et durée valides requis." }, { status: 400 })
    }
    const service = await dbCreateService({
      providerId: actor.providerId,
      name,
      category,
      description: typeof body.description === "string" ? body.description.trim().slice(0, 1000) : "",
      longDescription: typeof body.longDescription === "string" ? body.longDescription.trim().slice(0, 5000) : typeof body.description === "string" ? body.description.trim().slice(0, 1000) : "",
      price: Math.round(price),
      priceUnit: typeof body.priceUnit === "string" ? body.priceUnit.trim().slice(0, 80) : "la prestation",
      duration,
      rating: 5,
      reviews: 0,
      image: typeof body.image === "string" ? body.image.slice(0, 1000) : "",
      images: Array.isArray(body.images) ? body.images.filter((x: unknown) => typeof x === "string").slice(0, 8) : [],
      provider: { name: actor.providerName ?? "Prestataire", avatar: "/images/avatar-1.jpg", verified: false, experience: "", rating: 5 },
      city: typeof body.city === "string" ? body.city.trim().slice(0, 80) : "",
      location: typeof body.location === "string" ? body.location.trim().slice(0, 120) : "",
      features: Array.isArray(body.features) ? body.features.filter((x: unknown) => typeof x === "string").slice(0, 20) : [],
      popular: false,
      instant: false,
      paused: false,
      custom: true,
      adminApprovalStatus: "pending",
    })
    await dbLogActivity("service_submit", `Nouvelle prestation soumise : ${service.name}`, `${actor.providerName} a soumis « ${service.name} » (${service.category}) à la modération.`, "provider")
    return NextResponse.json({ ok: true, data: service }, { status: 201 })
  } catch (err) {
    const message = err instanceof DbError ? err.message : "Erreur lors de la publication."
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
