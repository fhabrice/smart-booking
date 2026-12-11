import "server-only"
import type { ChatMessage } from "@/lib/types"
import type { RequestActor } from "@/lib/server/authorization"
import {
  dbCreateMessage,
  dbGetAdminThreadProvider,
  dbGetBookableService,
  dbGetBookingMessageTarget,
  dbGetThreadCounterparty,
  DbError,
} from "@/lib/server/db"

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : ""
}

function clientProviderThreadId(customerUserId: string, providerUserId: string): string {
  const [first, second] = [customerUserId, providerUserId].sort()
  return `cp-${first}-${second}`
}

/**
 * Écrit un message après avoir résolu le destinataire depuis l'identité serveur,
 * une prestation publique, une réservation possédée ou un fil auquel l'acteur
 * participe déjà. Les noms, rôles et IDs fournis par le navigateur sont ignorés.
 */
export async function createAuthorizedMessage(
  actor: RequestActor,
  input: unknown,
  forcedThreadId?: string
): Promise<ChatMessage> {
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {}
  const content = text(body.content ?? body.text, 3000)
  if (!content) throw new DbError("Le message ne peut pas être vide.")

  if (actor.role === "admin") {
    const threadId = forcedThreadId || text(body.threadId, 180)
    const peer = await dbGetAdminThreadProvider(threadId)
    if (!peer) throw new DbError("Fil de support introuvable.")
    return dbCreateMessage({
      threadId,
      fromRole: "admin",
      fromName: "Smart Booking Admin",
      toRole: "provider",
      toName: peer.providerName,
      content,
      senderUserId: null,
      recipientUserId: peer.userId,
    })
  }

  if (!actor.userId) throw new DbError("Connexion requise.")

  if (actor.role === "provider") {
    const toRole = text(body.toRole, 20)
    if (toRole === "admin") {
      if (!actor.providerId) throw new DbError("Compte prestataire introuvable.")
      return dbCreateMessage({
        threadId: `admin-${actor.providerId}`,
        fromRole: "provider",
        fromName: actor.providerName ?? actor.displayName ?? "Prestataire",
        toRole: "admin",
        toName: "Smart Booking Admin",
        content,
        senderUserId: actor.userId,
        recipientUserId: null,
      })
    }

    const threadId = forcedThreadId || text(body.threadId, 180)
    const peer = await dbGetThreadCounterparty(threadId, actor.userId)
    if (!peer || peer.role !== "client" || !peer.userId) throw new DbError("Conversation client introuvable ou non autorisée.")
    return dbCreateMessage({
      threadId,
      fromRole: "provider",
      fromName: actor.providerName ?? actor.displayName ?? "Prestataire",
      toRole: "client",
      toName: peer.name,
      content,
      senderUserId: actor.userId,
      recipientUserId: peer.userId,
      bookingId: peer.bookingId ?? undefined,
      serviceId: peer.serviceId ?? undefined,
    })
  }

  const bookingId = text(body.bookingId, 180)
  let serviceId = text(body.serviceId, 180)
  let target: { providerId: string; providerUserId: string; providerName: string } | null = null
  if (bookingId) {
    const bookingTarget = await dbGetBookingMessageTarget(bookingId, actor.userId)
    if (!bookingTarget) throw new DbError("Réservation introuvable ou non autorisée.")
    serviceId = bookingTarget.serviceId ?? serviceId
    target = bookingTarget
  } else if (serviceId) {
    const offer = await dbGetBookableService(serviceId)
    if (offer) {
      target = {
        providerId: offer.provider.id,
        providerUserId: offer.providerUserId,
        providerName: offer.provider.name,
      }
    }
  }
  if (!target) throw new DbError("Choisissez une prestation publiée ou l'une de vos réservations.")

  const threadId = clientProviderThreadId(actor.userId, target.providerUserId)
  return dbCreateMessage({
    threadId,
    fromRole: "client",
    fromName: actor.displayName || actor.email || "Client Smart Booking",
    toRole: "provider",
    toName: target.providerName,
    content,
    senderUserId: actor.userId,
    recipientUserId: target.providerUserId,
    bookingId: bookingId || undefined,
    serviceId: serviceId || undefined,
  })
}
