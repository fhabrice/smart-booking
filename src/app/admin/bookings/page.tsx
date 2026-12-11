"use client"

import { useState } from "react"
import Link from "next/link"
import { CalendarCheck, Clock3, CreditCard, ExternalLink, ShieldCheck } from "lucide-react"
import { useBookings } from "@/lib/booking-context"
import { Booking } from "@/lib/types"
import { formatPrice } from "@/lib/utils"
import { Button } from "@/components/ui/button"

function bookingLabel(booking: Booking) {
  if (booking.status === "confirmed" && !booking.paymentVerified) return "Confirmation historique — paiement à vérifier"
  switch (booking.status) {
    case "pending": return "En attente de vérification"
    case "confirmed": return "Confirmée — acompte vérifié"
    case "completed": return "Terminée"
    case "cancelled": return "Annulée"
  }
}

export default function AdminBookingsPage() {
  const { bookings, updateBookingStatus } = useBookings()
  const [references, setReferences] = useState<Record<string, string>>({})
  const [error, setError] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)

  const pending = bookings.filter((booking) => !booking.paymentVerified && booking.status !== "cancelled" && booking.status !== "completed")
  const history = bookings.filter((booking) => !pending.some((item) => item.id === booking.id))

  async function verifyPayment(booking: Booking) {
    const paymentReference = references[booking.id]?.trim() ?? ""
    if (paymentReference.length < 3) {
      setError((previous) => ({ ...previous, [booking.id]: "Saisissez la référence réelle du paiement vérifié." }))
      return
    }
    if (!window.confirm(`Confirmer que l'acompte de ${formatPrice(booking.depositDue || booking.price * 0.5)} a bien été reçu et vérifié hors plateforme ?`)) return

    setBusyId(booking.id)
    setError((previous) => ({ ...previous, [booking.id]: "" }))
    try {
      await updateBookingStatus(booking.id, "confirmed", { paymentReference, paymentVerified: true })
    } catch (err) {
      setError((previous) => ({ ...previous, [booking.id]: err instanceof Error ? err.message : "Vérification impossible." }))
    } finally {
      setBusyId(null)
    }
  }

  async function cancelBooking(booking: Booking) {
    if (!window.confirm("Annuler cette demande de réservation ?")) return
    setBusyId(booking.id)
    setError((previous) => ({ ...previous, [booking.id]: "" }))
    try {
      await updateBookingStatus(booking.id, "cancelled")
    } catch (err) {
      setError((previous) => ({ ...previous, [booking.id]: err instanceof Error ? err.message : "Annulation impossible." }))
    } finally {
      setBusyId(null)
    }
  }

  function renderBooking(booking: Booking) {
    const due = booking.depositDue || Math.round(booking.price * 0.5)
    return (
      <article key={booking.id} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="font-semibold">{booking.serviceName}</div>
            <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{booking.customerName} · {booking.customerPhone}</div>
            <div className="mt-1 text-xs text-zinc-500">Prestataire : {booking.providerName} · {booking.date} à {booking.time} · {booking.city}</div>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${!booking.paymentVerified && booking.status !== "cancelled" && booking.status !== "completed" ? "bg-amber-100 text-amber-900" : booking.status === "confirmed" ? "bg-emerald-100 text-emerald-900" : booking.status === "cancelled" ? "bg-zinc-100 text-zinc-600" : "bg-blue-100 text-blue-900"}`}>
            {bookingLabel(booking)}
          </span>
        </div>

        <div className="mt-4 grid gap-3 rounded-xl bg-zinc-50 p-4 text-sm dark:bg-zinc-800/60 sm:grid-cols-3">
          <div><span className="block text-xs text-zinc-500">Montant total</span><strong>{formatPrice(booking.price)}</strong></div>
          <div><span className="block text-xs text-zinc-500">Acompte demandé</span><strong>{formatPrice(due)} · {booking.paymentMethod}</strong></div>
          <div><span className="block text-xs text-zinc-500">Acompte reçu et vérifié</span><strong>{booking.paymentVerified ? formatPrice(booking.deposit) : "Non vérifié"}</strong></div>
        </div>

        {!booking.paymentVerified && booking.status !== "cancelled" && booking.status !== "completed" && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-start gap-2 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <p>Ne confirmez qu&apos;après avoir vérifié la réception effective du paiement auprès de l&apos;opérateur ou du prestataire. La sélection du moyen de paiement par le client ne constitue pas une preuve.</p>
            </div>
            <label className="mt-3 block text-xs font-medium">Référence réelle de la transaction
              <input
                value={references[booking.id] ?? ""}
                onChange={(event) => setReferences((previous) => ({ ...previous, [booking.id]: event.target.value }))}
                maxLength={120}
                placeholder="Ex. référence fournie par l'opérateur"
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
            {error[booking.id] && <p role="alert" className="mt-2 text-xs text-red-700">{error[booking.id]}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button disabled={busyId === booking.id} onClick={() => void verifyPayment(booking)} className="gap-2 bg-emerald-700 text-xs hover:bg-emerald-800">
                <CreditCard className="h-4 w-4" /> {busyId === booking.id ? "Vérification…" : "Paiement reçu et vérifié"}
              </Button>
              <Button disabled={busyId === booking.id} variant="outline" onClick={() => void cancelBooking(booking)} className="text-xs">Annuler la demande</Button>
            </div>
          </div>
        )}
        {booking.status !== "pending" && booking.paymentReference && (
          <p className="mt-3 text-xs text-zinc-500">Référence paiement vérifiée : <span className="font-mono">{booking.paymentReference}</span></p>
        )}
      </article>
    )
  }

  return (
    <div className="space-y-8">
      <header>
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
          <CalendarCheck className="h-3.5 w-3.5" /> Contrôle des réservations
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Réservations & vérification des acomptes</h1>
        <p className="mt-2 max-w-3xl text-sm text-zinc-500">Les demandes restent en attente jusqu&apos;à vérification humaine du paiement. La plateforme n&apos;encaisse pas et ne vérifie pas les transactions Mobile Money automatiquement.</p>
      </header>

      <section className="space-y-4">
        <div className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-amber-600" /><h2 className="font-semibold">À traiter ({pending.length})</h2></div>
        {pending.length ? pending.map(renderBooking) : (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900">Aucune demande en attente.</div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-semibold">Historique ({history.length})</h2>
        {history.length ? history.map(renderBooking) : <p className="text-sm text-zinc-500">Aucune réservation traitée.</p>}
      </section>

      <Link href="/" className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-900"><ExternalLink className="h-4 w-4" /> Retour à la vitrine</Link>
    </div>
  )
}
