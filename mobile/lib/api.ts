export type MobileService = {
  id: string
  name: string
  category: string
  description: string
  longDescription?: string
  price: number
  priceUnit?: string
  duration?: number
  rating: number
  reviews: number
  image: string
  images?: string[]
  provider?: {
    name?: string
    avatar?: string
    verified?: boolean
    rating?: number
  }
  city: string
  location?: string
  features?: string[]
  popular?: boolean
  instant?: boolean
}

export type MobileUser = {
  id: string
  email?: string
  role: "customer" | "provider"
  displayName?: string | null
  phone?: string | null
  provider?: { id: string; name: string; status: "pending" | "approved" | "suspended" } | null
}

export type MobileBooking = {
  id: string
  eventId?: string
  serviceId: string
  serviceName: string
  serviceImage: string
  serviceCategory: string
  date: string
  time: string
  duration: number
  price: number
  deposit: number
  depositDue: number
  paymentVerified: boolean
  paymentReference?: string
  paymentMethod: string
  status: "confirmed" | "pending" | "cancelled" | "completed"
  customerName: string
  customerPhone: string
  customerEmail?: string
  providerName: string
  city: string
  location: string
  createdAt: string
}

export type CreateBookingPayload = {
  serviceId: string
  customerName: string
  customerPhone: string
  date: string
  time: string
  paymentMethod: "M-Pesa" | "Orange Money" | "Airtel Money"
}

type ApiEnvelope<T> = {
  ok?: boolean
  data?: T
  error?: string
}

const rawApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim() ?? ""
const rawWebsiteUrl = process.env.EXPO_PUBLIC_WEB_URL?.trim() || rawApiUrl

export const API_BASE_URL = rawApiUrl.replace(/\/+$/, "")
const WEBSITE_BASE_URL = rawWebsiteUrl.replace(/\/+$/, "")

export const isApiConfigured = API_BASE_URL.length > 0
export const isWebsiteConfigured = WEBSITE_BASE_URL.length > 0

async function requestData<T>(
  path: string,
  accessToken?: string,
  options: { method?: "GET" | "POST" | "PATCH"; body?: unknown } = {},
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("Le catalogue mobile n’est pas connecté. L’adresse de l’API doit être configurée.")
  }

  const headers: Record<string, string> = { Accept: "application/json" }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  if (options.body !== undefined) headers["Content-Type"] = "application/json"

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new Error("Impossible de joindre Smart Booking. Vérifiez votre connexion puis réessayez.")
  }

  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null
  if (!response.ok || !payload?.ok || payload.data === undefined) {
    throw new Error(payload?.error ?? `Le service Smart Booking est indisponible (${response.status}).`)
  }

  return payload.data
}

export function getPublicServices() {
  return requestData<MobileService[]>("/api/services")
}

export function getPublicService(id: string) {
  return requestData<MobileService>(`/api/services/${encodeURIComponent(id)}`)
}

export function getMobileAuthSession(accessToken: string) {
  return requestData<MobileUser>("/api/mobile/auth/session", accessToken)
}

export function getMyBookings(accessToken: string) {
  return requestData<MobileBooking[]>("/api/bookings", accessToken)
}

export function createMobileBooking(accessToken: string, booking: CreateBookingPayload) {
  return requestData<MobileBooking>("/api/bookings", accessToken, { method: "POST", body: booking })
}

export function cancelMobileBooking(accessToken: string, bookingId: string) {
  return requestData<MobileBooking>(`/api/bookings/${encodeURIComponent(bookingId)}`, accessToken, {
    method: "PATCH",
    body: { status: "cancelled" },
  })
}

export function getServiceImageUrl(path?: string | null) {
  if (!path) return null
  if (/^https?:\/\//i.test(path)) return path
  if (!API_BASE_URL) return null

  try {
    const apiOrigin = new URL(API_BASE_URL).origin
    return new URL(path.replace(/^\/+/, ""), `${apiOrigin}/`).toString()
  } catch {
    return null
  }
}

export function getWebsiteUrl(path: string) {
  if (!WEBSITE_BASE_URL) return null

  try {
    return new URL(path.replace(/^\/+/, ""), `${WEBSITE_BASE_URL}/`).toString()
  } catch {
    return null
  }
}
