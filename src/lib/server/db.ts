import { getSupabaseAdmin } from "./supabase"
import { splitPayment } from "../commission"
import type {
  Booking,
  CartItem,
  CeremonyEvent,
  ChatMessage,
  PayoutRequest,
  ProviderAccount,
  QuoteData,
  Service,
} from "../types"

/**
 * Couche d'accès aux données — Smart Booking RDC 🇨🇩 (SERVEUR UNIQUEMENT)
 * ---------------------------------------------------------------------------
 * Toutes les données de l'application proviennent de la base Supabase
 * (PostgreSQL). Ce module n'est appelé que par les Route Handlers `/api/*`,
 * avec la clé `service_role` (jamais exposée au navigateur).
 *
 * Les noms de tables / colonnes correspondent exactement à
 * `supabase-schema.sql` (+ `migration-paiement-direct.sql`).
 */

export class DbError extends Error {}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>

function fail(label: string, message?: string): never {
  console.warn(`[db] ${label}:`, message)
  if (message && /fetch failed|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|ECONNRESET|EAI_AGAIN/i.test(message)) {
    throw new DbError(
      "Base de données injoignable — vérifiez SUPABASE_URL et la connectivité réseau du serveur."
    )
  }
  throw new DbError(message || `Erreur base de données (${label})`)
}

// ===========================================================================
//  MAPPERS ligne SQL → types TypeScript
// ===========================================================================

export function rowToService(row: Row): Service {
  return {
    id: String(row.id),
    name: row.name,
    category: row.category,
    description: row.description ?? "",
    longDescription: row.long_description ?? "",
    price: Number(row.price ?? 0),
    priceUnit: row.price_unit ?? "la prestation",
    duration: Number(row.duration ?? 240),
    rating: Number(row.rating ?? 5),
    reviews: Number(row.reviews ?? 0),
    image: row.image ?? "",
    images: row.images ?? [],
    provider: {
      name: row.provider_name ?? "",
      avatar: row.provider_avatar ?? "/images/avatar-1.jpg",
      verified: row.provider_verified ?? false,
      experience: row.provider_experience ?? "",
      rating: Number(row.provider_rating ?? row.rating ?? 5),
    },
    city: row.city ?? "",
    location: row.location ?? "",
    features: row.features ?? [],
    popular: row.popular ?? false,
    instant: row.instant ?? false,
    paused: row.paused ?? false,
    custom: row.is_custom ?? false,
    adminApprovalStatus: row.admin_approval_status ?? "pending",
    adminFeedback: row.admin_feedback ?? undefined,
    isDeleted: row.is_deleted ?? false,
  }
}

export function rowToProvider(row: Row): ProviderAccount {
  return {
    id: String(row.id),
    name: row.name,
    contactPerson: row.contact_person ?? "",
    phone: row.phone ?? "",
    whatsapp: row.whatsapp ?? "",
    email: row.email ?? "",
    city: row.city ?? "",
    location: row.location ?? "",
    category: row.category ?? "",
    experience: row.experience ?? "",
    bio: row.bio ?? "",
    rccm: row.rccm ?? undefined,
    idNat: row.id_nat ?? undefined,
    status: row.status ?? "pending",
    rating: Number(row.rating ?? 5),
    reviewsCount: Number(row.reviews_count ?? 0),
    verified: row.verified ?? false,
    avatar: row.avatar ?? "/images/avatar-1.jpg",
    registeredAt: row.registered_at ?? new Date().toISOString(),
    adminNotes: row.admin_notes ?? undefined,
    payoutMethod: row.payout_method ?? undefined,
    payoutNumber: row.payout_number ?? undefined,
  }
}

export function rowToBooking(row: Row): Booking {
  const paymentVerified = Boolean(row.payment_verified ?? false)
  const historicalDeposit = Number(row.deposit ?? 0)
  return {
    id: String(row.id),
    eventId: row.event_id ?? undefined,
    serviceId: row.service_id ?? "",
    serviceName: row.service_name ?? "",
    serviceImage: row.service_image ?? "",
    serviceCategory: row.service_category ?? "",
    date: typeof row.date === "string" ? row.date.slice(0, 10) : row.date,
    time: String(row.time ?? "10:00").slice(0, 5),
    duration: Number(row.duration ?? 240),
    price: Number(row.price ?? 0),
    deposit: paymentVerified ? historicalDeposit : 0,
    depositDue: Number(row.deposit_due ?? 0) || (!paymentVerified ? historicalDeposit : 0),
    paymentVerified,
    paymentReference: row.payment_reference ?? undefined,
    paymentMethod: row.payment_method ?? "M-Pesa",
    status: row.status ?? "pending",
    customerName: row.customer_name ?? "",
    customerPhone: row.customer_phone ?? "",
    customerEmail: row.customer_email ?? undefined,
    providerName: row.provider_name ?? "",
    location: row.location ?? "",
    city: row.city ?? "",
    createdAt: row.created_at ?? new Date().toISOString(),
    platformFeeUSD: row.platform_fee != null ? Number(row.platform_fee) : undefined,
    providerNetUSD: row.provider_net != null ? Number(row.provider_net) : undefined,
  }
}

export function rowToEvent(row: Row): CeremonyEvent {
  return {
    id: String(row.id),
    type: row.type,
    title: row.title,
    date: typeof row.date === "string" ? row.date.slice(0, 10) : row.date,
    time: String(row.time ?? "10:00").slice(0, 5),
    city: row.city ?? "",
    venue: row.venue ?? "",
    guests: Number(row.guests ?? 100),
    budget: Number(row.budget ?? 0),
    notes: row.notes ?? undefined,
    createdAt: row.created_at ?? new Date().toISOString(),
  }
}

export function rowToMessage(row: Row): ChatMessage {
  return {
    id: String(row.id),
    threadId: row.thread_id,
    fromRole: row.from_role,
    fromName: row.from_name,
    toRole: row.to_role,
    toName: row.to_name,
    content: row.content,
    createdAt: row.created_at,
    bookingId: row.booking_id ?? undefined,
    serviceId: row.service_id ?? undefined,
    read: row.read ?? false,
  }
}

export function rowToPayout(row: Row): PayoutRequest {
  return {
    id: String(row.id),
    providerName: row.provider_name,
    amountUSD: Number(row.amount_usd ?? 0),
    amountFC: Number(row.amount_fc ?? 0),
    method: row.method ?? "M-Pesa",
    phoneNumber: row.phone_number ?? "",
    status: row.status ?? "pending",
    requestedAt: row.requested_at ?? new Date().toISOString(),
    processedAt: row.processed_at ?? undefined,
    transactionRef: row.transaction_ref ?? undefined,
    notes: row.notes ?? undefined,
    adminNotes: row.admin_notes ?? undefined,
  }
}

// ===========================================================================
//  PRESTATIONS (services)
// ===========================================================================

/** Vitrine publique : approuvées, non supprimées, non en pause, prestataire non suspendu. */
export async function dbListPublicServices(): Promise<Service[]> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("listPublicServices", "client indisponible")
  const [{ data, error }, { data: unavailableProviders, error: providersError }] = await Promise.all([
    sb!
      .from("services")
      .select("*")
      .eq("admin_approval_status", "approved")
      .eq("is_deleted", false)
      .eq("paused", false)
      .not("provider_id", "is", null)
      .order("created_at", { ascending: false }),
    sb!.from("providers").select("id, user_id, status"),
  ])
  if (error) fail("listPublicServices", error.message)
  if (providersError) fail("listPublicServices providers", providersError.message)
  const unavailableIds = new Set((unavailableProviders ?? [])
    .filter((provider: Row) => provider.status !== "approved" || !provider.user_id)
    .map((provider: Row) => String(provider.id)))
  return (data ?? [])
    .filter((row: Row) => !unavailableIds.has(String(row.provider_id)))
    .map(rowToService)
    .map((service) => ({ ...service, adminFeedback: undefined }))
}

/** Toutes les prestations (tous statuts, suppressions logiques incluses) — admin. */
export async function dbListAllServices(): Promise<Service[]> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("listAllServices", "client indisponible")
  const { data, error } = await sb.from("services").select("*").order("created_at", { ascending: false })
  if (error) fail("listAllServices", error.message)
  return (data ?? []).map(rowToService)
}

/** Prestations d'un prestataire (hors suppressions logiques). */
export async function dbListProviderServices(providerName: string): Promise<Service[]> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("listProviderServices", "client indisponible")
  const { data, error } = await sb
    .from("services")
    .select("*")
    .ilike("provider_name", providerName)
    .eq("is_deleted", false)
    .order("created_at", { ascending: false })
  if (error) fail("listProviderServices", error.message)
  return (data ?? []).map(rowToService)
}

/** Liste les prestations à partir de l'identifiant lié à la session Auth. */
export async function dbListProviderServicesById(providerId: string): Promise<Service[]> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("listProviderServicesById", "client indisponible")
  const { data, error } = await sb
    .from("services")
    .select("*")
    .eq("provider_id", providerId)
    .eq("is_deleted", false)
    .order("created_at", { ascending: false })
  if (error) fail("listProviderServicesById", error.message)
  return (data ?? []).map(rowToService)
}

/** Récupère l'ID propriétaire serveur d'une prestation. */
export async function dbGetServiceOwner(id: string): Promise<{ providerId: string | null } | null> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("getServiceOwner", "client indisponible")
  const { data, error } = await sb.from("services").select("provider_id").eq("id", id).maybeSingle()
  if (error) fail("getServiceOwner", error.message)
  return data ? { providerId: data.provider_id ? String(data.provider_id) : null } : null
}

/** Prestation réservable et compte de réception issus de la base, jamais du client. */
export async function dbGetBookableService(id: string): Promise<{ service: Service; provider: ProviderAccount; providerUserId: string } | null> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("getBookableService", "client indisponible")
  const { data: service, error: serviceError } = await sb
    .from("services")
    .select("*")
    .eq("id", id)
    .eq("admin_approval_status", "approved")
    .eq("is_deleted", false)
    .eq("paused", false)
    .maybeSingle()
  if (serviceError) fail("getBookableService service", serviceError.message)
  if (!service?.provider_id) return null

  const { data: provider, error: providerError } = await sb
    .from("providers")
    .select("*")
    .eq("id", service.provider_id)
    .eq("status", "approved")
    .maybeSingle()
  if (providerError) fail("getBookableService provider", providerError.message)
  // Un établissement sans compte Auth lié ne peut pas recevoir ni gérer la réservation.
  if (!provider?.user_id) return null

  const enriched = {
    ...service,
    provider_name: provider.name,
    provider_avatar: provider.avatar,
    provider_verified: provider.verified,
    provider_experience: provider.experience,
    provider_rating: provider.rating,
  }
  return {
    service: rowToService(enriched),
    provider: rowToProvider(provider),
    providerUserId: String(provider.user_id),
  }
}

export async function dbGetService(id: string): Promise<Service | null> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("getService", "client indisponible")
  const { data, error } = await sb.from("services").select("*").eq("id", id).maybeSingle()
  if (error) fail("getService", error.message)
  return data ? rowToService(data) : null
}

export type ServiceInsert = Omit<Service, "id"> & { id?: string; providerId?: string }

export async function dbCreateService(service: ServiceInsert): Promise<Service> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("createService", "client indisponible")
  const { data, error } = await sb
    .from("services")
    .insert({
      id: service.id ?? undefined,
      provider_id: service.providerId ?? null,
      provider_name: service.provider.name,
      name: service.name,
      category: service.category,
      description: service.description,
      long_description: service.longDescription,
      price: service.price,
      price_unit: service.priceUnit,
      duration: service.duration,
      rating: service.rating,
      reviews: service.reviews,
      image: service.image,
      images: service.images ?? [],
      city: service.city,
      location: service.location,
      features: service.features ?? [],
      popular: service.popular ?? false,
      instant: service.instant ?? false,
      paused: service.paused ?? false,
      is_custom: service.custom ?? true,
      admin_approval_status: service.adminApprovalStatus ?? "pending",
    })
    .select("*")
    .single()
  if (error) fail("createService", error.message)
  return rowToService(data)
}

/** Champs modifiables d'une prestation (camelCase → colonnes SQL). */
export type ServicePatch = Partial<{
  name: string
  category: string
  description: string
  longDescription: string
  price: number
  priceUnit: string
  duration: number
  image: string
  images: string[]
  city: string
  location: string
  features: string[]
  popular: boolean
  instant: boolean
  paused: boolean
  adminApprovalStatus: "pending" | "approved" | "rejected"
  adminFeedback: string | null
  isDeleted: boolean
}>

export async function dbUpdateService(id: string, patch: ServicePatch): Promise<Service> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("updateService", "client indisponible")
  const update: Row = {}
  if (patch.name !== undefined) update.name = patch.name
  if (patch.category !== undefined) update.category = patch.category
  if (patch.description !== undefined) update.description = patch.description
  if (patch.longDescription !== undefined) update.long_description = patch.longDescription
  if (patch.price !== undefined) update.price = patch.price
  if (patch.priceUnit !== undefined) update.price_unit = patch.priceUnit
  if (patch.duration !== undefined) update.duration = patch.duration
  if (patch.image !== undefined) update.image = patch.image
  if (patch.images !== undefined) update.images = patch.images
  if (patch.city !== undefined) update.city = patch.city
  if (patch.location !== undefined) update.location = patch.location
  if (patch.features !== undefined) update.features = patch.features
  if (patch.popular !== undefined) update.popular = patch.popular
  if (patch.instant !== undefined) update.instant = patch.instant
  if (patch.paused !== undefined) update.paused = patch.paused
  if (patch.adminApprovalStatus !== undefined) update.admin_approval_status = patch.adminApprovalStatus
  if (patch.adminFeedback !== undefined) update.admin_feedback = patch.adminFeedback
  if (patch.isDeleted !== undefined) update.is_deleted = patch.isDeleted
  const { data, error } = await sb.from("services").update(update).eq("id", id).select("*").maybeSingle()
  if (error) fail("updateService", error.message)
  if (!data) throw new DbError("Prestation introuvable.")
  return rowToService(data)
}

/** Suppression définitive d'une prestation (le prestataire retire sa propre publication). */
export async function dbDeleteService(id: string): Promise<void> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("deleteService", "client indisponible")
  const { error } = await sb.from("services").delete().eq("id", id)
  if (error) fail("deleteService", error.message)
}

// ===========================================================================
//  PRESTATAIRES (providers)
// ===========================================================================

export async function dbListProviders(): Promise<ProviderAccount[]> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("listProviders", "client indisponible")
  const { data, error } = await sb.from("providers").select("*").order("registered_at", { ascending: false })
  if (error) fail("listProviders", error.message)
  return (data ?? []).map(rowToProvider)
}

export async function dbGetProviderByUserId(userId: string): Promise<ProviderAccount | null> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("getProviderByUserId", "client indisponible")
  const { data, error } = await sb.from("providers").select("*").eq("user_id", userId).maybeSingle()
  if (error) fail("getProviderByUserId", error.message)
  return data ? rowToProvider(data) : null
}

export async function dbGetProviderByName(name: string): Promise<ProviderAccount | null> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("getProviderByName", "client indisponible")
  const { data, error } = await sb.from("providers").select("*").ilike("name", name).maybeSingle()
  if (error) fail("getProviderByName", error.message)
  return data ? rowToProvider(data) : null
}

export type ProviderInsert = Partial<ProviderAccount> & {
  name: string
  contactPerson: string
  phone: string
  userId?: string
}

export async function dbCreateProvider(account: ProviderInsert): Promise<ProviderAccount> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("createProvider", "client indisponible")
  const { data, error } = await sb
    .from("providers")
    .insert({
      user_id: account.userId ?? null,
      name: account.name,
      contact_person: account.contactPerson,
      phone: account.phone,
      whatsapp: account.whatsapp ?? null,
      email: account.email ?? null,
      city: account.city ?? "Kinshasa",
      location: account.location ?? null,
      category: account.category ?? "salles",
      experience: account.experience ?? null,
      bio: account.bio ?? null,
      rccm: account.rccm ?? null,
      id_nat: account.idNat ?? null,
      status: "pending", // toute nouvelle inscription passe par la validation admin
      verified: false,
      avatar: account.avatar ?? null,
      payout_method: account.payoutMethod ?? null,
      payout_number: account.payoutNumber ?? null,
    })
    .select("*")
    .single()
  if (error) {
    if (error.code === "23505") throw new DbError("Un compte avec ce nom d'établissement existe déjà.")
    fail("createProvider", error.message)
  }
  return rowToProvider(data)
}

export type ProviderPatch = Partial<{
  name: string
  contactPerson: string
  phone: string
  whatsapp: string
  email: string
  city: string
  location: string
  category: string
  experience: string
  bio: string
  rccm: string | null
  idNat: string | null
  status: "pending" | "approved" | "suspended"
  verified: boolean
  avatar: string
  adminNotes: string | null
  payoutMethod: string | null
  payoutNumber: string | null
}>

export async function dbUpdateProvider(id: string, patch: ProviderPatch): Promise<ProviderAccount> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("updateProvider", "client indisponible")
  const update: Row = {}
  if (patch.name !== undefined) update.name = patch.name
  if (patch.contactPerson !== undefined) update.contact_person = patch.contactPerson
  if (patch.phone !== undefined) update.phone = patch.phone
  if (patch.whatsapp !== undefined) update.whatsapp = patch.whatsapp
  if (patch.email !== undefined) update.email = patch.email
  if (patch.city !== undefined) update.city = patch.city
  if (patch.location !== undefined) update.location = patch.location
  if (patch.category !== undefined) update.category = patch.category
  if (patch.experience !== undefined) update.experience = patch.experience
  if (patch.bio !== undefined) update.bio = patch.bio
  if (patch.rccm !== undefined) update.rccm = patch.rccm
  if (patch.idNat !== undefined) update.id_nat = patch.idNat
  if (patch.status !== undefined) update.status = patch.status
  if (patch.verified !== undefined) update.verified = patch.verified
  if (patch.avatar !== undefined) update.avatar = patch.avatar
  if (patch.adminNotes !== undefined) update.admin_notes = patch.adminNotes
  if (patch.payoutMethod !== undefined) update.payout_method = patch.payoutMethod
  if (patch.payoutNumber !== undefined) update.payout_number = patch.payoutNumber
  const { data, error } = await sb.from("providers").update(update).eq("id", id).select("*").maybeSingle()
  if (error) fail("updateProvider", error.message)
  if (!data) throw new DbError("Compte prestataire introuvable.")
  return rowToProvider(data)
}

export async function dbDeleteProvider(id: string): Promise<void> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("deleteProvider", "client indisponible")
  const { error } = await sb.from("providers").delete().eq("id", id)
  if (error) fail("deleteProvider", error.message)
}

// ===========================================================================
//  RÉSERVATIONS (bookings)
// ===========================================================================

export async function dbListBookings(filter?: {
  ids?: string[]
  providerId?: string
  customerUserId?: string
}): Promise<Booking[]> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("listBookings", "client indisponible")
  let query = sb.from("bookings").select("*").order("created_at", { ascending: false })
  if (filter?.ids?.length) query = query.in("id", filter.ids)
  if (filter?.providerId) query = query.eq("provider_id", filter.providerId)
  if (filter?.customerUserId) query = query.eq("customer_user_id", filter.customerUserId)
  const { data, error } = await query
  if (error) fail("listBookings", error.message)
  return (data ?? []).map(rowToBooking)
}

/** Résout la contrepartie d'un fil de réservation après contrôle du client propriétaire. */
export async function dbGetBookingMessageTarget(
  bookingId: string,
  customerUserId: string
): Promise<{ serviceId: string | null; providerId: string; providerUserId: string; providerName: string } | null> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("getBookingMessageTarget", "client indisponible")
  const { data: booking, error: bookingError } = await sb
    .from("bookings")
    .select("service_id, provider_id, customer_user_id")
    .eq("id", bookingId)
    .eq("customer_user_id", customerUserId)
    .maybeSingle()
  if (bookingError) fail("getBookingMessageTarget booking", bookingError.message)
  if (!booking?.provider_id) return null

  const { data: provider, error: providerError } = await sb
    .from("providers")
    .select("id, user_id, name")
    .eq("id", booking.provider_id)
    .maybeSingle()
  if (providerError) fail("getBookingMessageTarget provider", providerError.message)
  if (!provider?.user_id) return null
  return {
    serviceId: booking.service_id ? String(booking.service_id) : null,
    providerId: String(provider.id),
    providerUserId: String(provider.user_id),
    providerName: String(provider.name),
  }
}

export type BookingInsert = Omit<Booking, "id" | "createdAt"> & {
  id?: string
  customerUserId: string
  providerId: string
}

export async function dbCreateBooking(booking: BookingInsert): Promise<Booking> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("createBooking", "client indisponible")
  const { data, error } = await sb
    .from("bookings")
    .insert({
      id: booking.id ?? undefined,
      customer_user_id: booking.customerUserId,
      provider_id: booking.providerId,
      event_id: booking.eventId ?? null,
      service_id: booking.serviceId || null,
      provider_name: booking.providerName,
      service_name: booking.serviceName,
      service_image: booking.serviceImage,
      service_category: booking.serviceCategory,
      date: booking.date,
      time: booking.time,
      duration: booking.duration,
      price: booking.price,
      deposit: booking.deposit,
      deposit_due: booking.depositDue,
      payment_verified: booking.paymentVerified,
      payment_reference: booking.paymentReference ?? null,
      payment_method: booking.paymentMethod,
      status: booking.status,
      customer_name: booking.customerName,
      customer_phone: booking.customerPhone,
      customer_email: booking.customerEmail ?? null,
      location: booking.location,
      city: booking.city,
      platform_fee: booking.platformFeeUSD ?? undefined,
      provider_net: booking.providerNetUSD ?? undefined,
    })
    .select("*")
    .single()
  if (error) fail("createBooking", error.message)
  return rowToBooking(data)
}

export async function dbUpdateBookingStatus(
  id: string,
  status: Booking["status"],
  filter?: { providerId?: string; customerUserId?: string; onlyStatuses?: Booking["status"][]; paymentVerified?: boolean },
  verification?: { paymentReference: string }
): Promise<Booking> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("updateBookingStatus", "client indisponible")
  if (status === "confirmed" && !verification) throw new DbError("Une confirmation exige une vérification de paiement administrateur.")

  const update: Row = { status }
  if (verification) {
    const { data: current, error: currentError } = await sb
      .from("bookings")
      .select("deposit_due, deposit")
      .eq("id", id)
      .maybeSingle()
    if (currentError) fail("updateBookingStatus payment", currentError.message)
    if (!current) throw new DbError("Réservation introuvable ou non autorisée.")
    const amount = Number(current.deposit_due ?? 0) || Number(current.deposit ?? 0)
    if (!Number.isFinite(amount) || amount <= 0) throw new DbError("Aucun acompte à vérifier pour cette réservation.")
    const split = splitPayment(amount)
    update.deposit = amount
    update.payment_verified = true
    update.payment_reference = verification.paymentReference
    update.payment_verified_at = new Date().toISOString()
    update.platform_fee = split.platformFeeUSD
    update.provider_net = split.providerNetUSD
  }

  let query = sb.from("bookings").update(update).eq("id", id)
  if (filter?.providerId) query = query.eq("provider_id", filter.providerId)
  if (filter?.customerUserId) query = query.eq("customer_user_id", filter.customerUserId)
  if (filter?.onlyStatuses?.length) query = query.in("status", filter.onlyStatuses)
  if (filter?.paymentVerified !== undefined) query = query.eq("payment_verified", filter.paymentVerified)
  const { data, error } = await query.select("*").maybeSingle()
  if (error) fail("updateBookingStatus", error.message)
  if (!data) throw new DbError("Réservation introuvable ou non autorisée.")
  return rowToBooking(data)
}

// ===========================================================================
//  CÉRÉMONIES (ceremony_events)
// ===========================================================================

export async function dbListEvents(ids: string[] = [], customerUserId?: string): Promise<CeremonyEvent[]> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("listEvents", "client indisponible")
  if (!customerUserId) return []
  let query = sb.from("ceremony_events").select("*").eq("customer_user_id", customerUserId)
  if (ids.length > 0) query = query.in("id", ids)
  const { data, error } = await query.order("created_at", { ascending: false })
  if (error) fail("listEvents", error.message)
  return (data ?? []).map(rowToEvent)
}

export async function dbGetEvent(id: string, customerUserId?: string): Promise<CeremonyEvent | null> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("getEvent", "client indisponible")
  let query = sb.from("ceremony_events").select("*").eq("id", id)
  if (customerUserId) query = query.eq("customer_user_id", customerUserId)
  const { data, error } = await query.maybeSingle()
  if (error) fail("getEvent", error.message)
  return data ? rowToEvent(data) : null
}

export async function dbCreateEvent(
  event: Omit<CeremonyEvent, "id" | "createdAt"> & { id?: string },
  customerUserId: string
): Promise<CeremonyEvent> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("createEvent", "client indisponible")
  const { data, error } = await sb
    .from("ceremony_events")
    .insert({
      customer_user_id: customerUserId,
      type: event.type,
      title: event.title,
      date: event.date,
      time: event.time,
      city: event.city,
      venue: event.venue,
      guests: event.guests,
      budget: event.budget,
      notes: event.notes ?? null,
    })
    .select("*")
    .single()
  if (error) fail("createEvent", error.message)
  return rowToEvent(data)
}

// ===========================================================================
//  DEVIS (quotes)
// ===========================================================================

export async function dbCreateQuote(
  quote: QuoteData & { paymentMethod?: string; sessionId?: string; customerUserId: string }
): Promise<void> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("createQuote", "client indisponible")
  const { error } = await sb.from("quotes").insert({
    customer_user_id: quote.customerUserId,
    quote_number: quote.quoteNumber,
    kind: "devis",
    session_id: quote.sessionId ?? null,
    customer_name: quote.customerName,
    customer_phone: quote.customerPhone,
    customer_email: quote.customerEmail ?? null,
    ceremony_type: quote.ceremonyType ?? null,
    ceremony_date: quote.ceremonyDate ?? null,
    city: quote.city ?? null,
    items: quote.items.map((i) => ({
      serviceId: i.serviceId,
      name: i.service.name,
      price: i.service.price,
      priceUnit: i.service.priceUnit,
      date: i.date,
      time: i.time,
      provider: i.service.provider.name,
    })),
    subtotal: quote.subtotal,
    discount: quote.discount,
    total: quote.total,
    deposit: quote.deposit,
    balance: quote.balance,
    payment_method: quote.paymentMethod ?? "M-Pesa",
    notes: quote.notes ?? null,
    date: quote.date,
    valid_until: quote.validUntil,
  })
  if (error) fail("createQuote", error.message)
}

// ===========================================================================
//  MESSAGERIE (messages)
// ===========================================================================

export async function dbListMessages(filter?: {
  userId?: string
  adminThreads?: boolean
}): Promise<ChatMessage[]> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("listMessages", "client indisponible")
  let query = sb.from("messages").select("*").order("created_at", { ascending: true })
  if (filter?.userId) {
    query = query.or(`sender_user_id.eq.${filter.userId},recipient_user_id.eq.${filter.userId}`)
  } else if (filter?.adminThreads) {
    query = query.like("thread_id", "admin-%")
  } else {
    return []
  }
  const { data, error } = await query
  if (error) fail("listMessages", error.message)
  return (data ?? []).map(rowToMessage)
}

export async function dbGetThreadCounterparty(
  threadId: string,
  userId: string
): Promise<{ userId: string | null; role: string; name: string; bookingId?: string | null; serviceId?: string | null } | null> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("getThreadCounterparty", "client indisponible")
  const { data, error } = await sb
    .from("messages")
    .select("sender_user_id, recipient_user_id, from_role, to_role, from_name, to_name, booking_id, service_id")
    .eq("thread_id", threadId)
    .or(`sender_user_id.eq.${userId},recipient_user_id.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) fail("getThreadCounterparty", error.message)
  if (!data) return null
  if (data.sender_user_id === userId) {
    return {
      userId: data.recipient_user_id ?? null,
      role: data.to_role,
      name: data.to_name,
      bookingId: data.booking_id ?? null,
      serviceId: data.service_id ?? null,
    }
  }
  return {
    userId: data.sender_user_id ?? null,
    role: data.from_role,
    name: data.from_name,
    bookingId: data.booking_id ?? null,
    serviceId: data.service_id ?? null,
  }
}

/** Retourne un prestataire Auth participant à un fil de support admin existant. */
export async function dbGetAdminThreadProvider(
  threadId: string
): Promise<{ userId: string; providerName: string } | null> {
  if (!threadId.startsWith("admin-")) return null
  const sb = getSupabaseAdmin()
  if (!sb) fail("getAdminThreadProvider", "client indisponible")
  const { data, error } = await sb
    .from("messages")
    .select("sender_user_id, from_name, to_name, to_role")
    .eq("thread_id", threadId)
    .eq("from_role", "provider")
    .not("sender_user_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) fail("getAdminThreadProvider", error.message)
  if (!data?.sender_user_id) return null
  return { userId: String(data.sender_user_id), providerName: String(data.from_name || data.to_name || "Prestataire") }
}

export async function dbCreateMessage(
  message: Omit<ChatMessage, "id" | "createdAt"> & {
    senderUserId?: string | null
    recipientUserId?: string | null
  }
): Promise<ChatMessage> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("createMessage", "client indisponible")
  const { data, error } = await sb
    .from("messages")
    .insert({
      sender_user_id: message.senderUserId ?? null,
      recipient_user_id: message.recipientUserId ?? null,
      thread_id: message.threadId,
      from_role: message.fromRole,
      from_name: message.fromName,
      to_role: message.toRole,
      to_name: message.toName,
      content: message.content,
      booking_id: message.bookingId ?? null,
      service_id: message.serviceId ?? null,
      read: message.read ?? false,
    })
    .select("*")
    .single()
  if (error) fail("createMessage", error.message)
  return rowToMessage(data)
}

export async function dbMarkThreadRead(threadId: string, role?: string, userId?: string): Promise<void> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("markThreadRead", "client indisponible")
  let query = sb.from("messages").update({ read: true }).eq("thread_id", threadId)
  if (userId) query = query.eq("recipient_user_id", userId)
  if (role) query = query.eq("to_role", role)
  const { error } = await query
  if (error) fail("markThreadRead", error.message)
}

// ===========================================================================
//  RETRAITS MOBILE MONEY (payout_requests)
// ===========================================================================

export async function dbListPayouts(providerId?: string): Promise<PayoutRequest[]> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("listPayouts", "client indisponible")
  let query = sb.from("payout_requests").select("*").order("requested_at", { ascending: false })
  if (providerId) query = query.eq("provider_id", providerId)
  const { data, error } = await query
  if (error) fail("listPayouts", error.message)
  return (data ?? []).map(rowToPayout)
}

export async function dbCreatePayout(
  payout: Omit<PayoutRequest, "id" | "requestedAt" | "status"> & { providerId: string }
): Promise<PayoutRequest> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("createPayout", "client indisponible")
  const { data, error } = await sb
    .from("payout_requests")
    .insert({
      provider_id: payout.providerId,
      provider_name: payout.providerName,
      amount_usd: payout.amountUSD,
      amount_fc: payout.amountFC,
      method: payout.method,
      phone_number: payout.phoneNumber,
      status: "pending",
      notes: payout.notes ?? null,
    })
    .select("*")
    .single()
  if (error) fail("createPayout", error.message)
  return rowToPayout(data)
}

export async function dbUpdatePayout(
  id: string,
  patch: { status: "paid" | "rejected" | "processing"; transactionRef?: string; adminNotes?: string }
): Promise<PayoutRequest> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("updatePayout", "client indisponible")
  const { data, error } = await sb
    .from("payout_requests")
    .update({
      status: patch.status,
      transaction_ref: patch.transactionRef ?? null,
      admin_notes: patch.adminNotes ?? null,
      processed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .in("status", ["pending", "processing"])
    .select("*")
    .maybeSingle()
  if (error) fail("updatePayout", error.message)
  if (!data) throw new DbError("Demande de retrait introuvable ou déjà traitée.")
  return rowToPayout(data)
}

// ===========================================================================
//  PANIER VISITEUR (cart_items)
// ===========================================================================

export async function dbListCartItems(userId: string): Promise<CartItem[]> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("listCartItems", "client indisponible")
  const { data, error } = await sb
    .from("cart_items")
    .select("*, services(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
  if (error) fail("listCartItems", error.message)
  return (data ?? [])
    .filter((row: Row) => row.services)
    .map((row: Row) => ({
      id: String(row.id),
      serviceId: String(row.service_id),
      service: rowToService(row.services),
      date: typeof row.date === "string" ? row.date.slice(0, 10) : row.date,
      time: String(row.time ?? "10:00").slice(0, 5),
      notes: row.notes ?? undefined,
    }))
}

/** Remplace uniquement le panier de l'utilisateur Auth vérifié. */
export async function dbReplaceCartItems(
  userId: string,
  items: Array<{ serviceId: string; date: string; time: string; notes?: string }>
): Promise<void> {
  const sb = getSupabaseAdmin()
  if (!sb) fail("replaceCartItems", "client indisponible")
  const { error: delError } = await sb.from("cart_items").delete().eq("user_id", userId)
  if (delError) fail("replaceCartItems:delete", delError.message)
  if (items.length === 0) return
  const { error } = await sb.from("cart_items").insert(
    items.map((i) => ({
      user_id: userId,
      session_id: null,
      service_id: i.serviceId,
      date: i.date,
      time: i.time,
      notes: i.notes ?? null,
    }))
  )
  if (error) fail("replaceCartItems:insert", error.message)
}

// ===========================================================================
//  JOURNAL D'ACTIVITÉ (activity_log)
// ===========================================================================

export type ActivityType =
  | "provider_register"
  | "service_submit"
  | "service_approve"
  | "service_reject"
  | "booking_created"
  | "payout_request"

/** Trace une action métier dans le journal d'activité (jamais bloquant). */
export async function dbLogActivity(
  type: ActivityType,
  title: string,
  description?: string,
  actorRole: "client" | "provider" | "admin" = "admin"
): Promise<void> {
  try {
    const sb = getSupabaseAdmin()
    if (!sb) return
    await sb.from("activity_log").insert({ type, title, description, actor_role: actorRole })
  } catch (err) {
    console.warn("[db] logActivity:", err)
  }
}
