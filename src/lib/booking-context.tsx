"use client"

import React, { createContext, useCallback, useContext, useEffect, useState } from "react"
import { Booking, CeremonyEvent, Service } from "./types"
import { api } from "./api"
import { useUserAuth } from "./user-auth-context"
import { useAdmin } from "./admin-context"

/**
 * Réservations & cérémonies — Smart Booking RDC 🇨🇩
 * ---------------------------------------------------------------------------
 * Toutes les réservations et cérémonies vivent en base et sont chargées selon
 * la session Auth vérifiée côté serveur. Les identifiants envoyés par le
 * navigateur ne constituent jamais une preuve de propriété.
 */

type NewBooking = Omit<Booking, "id" | "createdAt" | "status"> & { status?: Booking["status"] }

type BookingContextType = {
  bookings: Booking[]
  events: CeremonyEvent[]
  mounted: boolean
  dataError: string | null
  addBooking: (booking: NewBooking) => Promise<Booking>
  cancelBooking: (id: string) => Promise<void>
  updateBookingStatus: (id: string, status: Booking["status"], verification?: { paymentReference: string; paymentVerified: true }) => Promise<void>
  isSlotBooked: (date: string, time: string, serviceId: string) => boolean
  addEvent: (event: Omit<CeremonyEvent, "id" | "createdAt"> & { id?: string }) => Promise<CeremonyEvent>
  getEvent: (id: string) => CeremonyEvent | undefined
  getEventBookings: (eventId: string) => Booking[]
  eventBudgetUsed: (eventId: string) => number
  reload: () => Promise<void>
}

const BookingContext = createContext<BookingContextType | undefined>(undefined)

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useUserAuth()
  const { isAdmin } = useAdmin()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [events, setEvents] = useState<CeremonyEvent[]>([])
  const [mounted, setMounted] = useState(false)
  const [dataError, setDataError] = useState<string | null>(null)

  const loadBookings = useCallback(async () => {
    if (isAdmin) {
      setBookings(await api.get<Booking[]>("/api/bookings?scope=all"))
      return
    }
    if (!user) {
      setBookings([])
      return
    }
    const list = await api.get<Booking[]>("/api/bookings")
    setBookings(list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  }, [isAdmin, user])

  const loadEvents = useCallback(async () => {
    if (user?.role !== "customer") {
      setEvents([])
      return
    }
    setEvents(await api.get<CeremonyEvent[]>("/api/events"))
  }, [user?.role])

  const reload = useCallback(async () => {
    await Promise.all([loadBookings(), loadEvents()])
  }, [loadBookings, loadEvents])

  useEffect(() => {
    if (authLoading) return
    let cancelled = false
    ;(async () => {
      setDataError(null)
      try {
        await Promise.all([loadBookings(), loadEvents()])
      } catch (err) {
        if (!cancelled) setDataError(err instanceof Error ? err.message : "Erreur de chargement des réservations.")
      } finally {
        if (!cancelled) setMounted(true)
      }
    })()
    return () => { cancelled = true }
  }, [authLoading, loadBookings, loadEvents])

  const addBooking = useCallback(async (data: NewBooking): Promise<Booking> => {
    const booking = await api.post<Booking>("/api/bookings", {
      ...data,
      status: data.status ?? "pending",
    })
    setBookings((prev) => [booking, ...prev])
    return booking
  }, [])

  const updateBookingStatus = useCallback(async (
    id: string,
    status: Booking["status"],
    verification?: { paymentReference: string; paymentVerified: true }
  ) => {
    const updated = await api.patch<Booking>(`/api/bookings/${id}`, { status, ...verification })
    setBookings((prev) => prev.map((booking) => (booking.id === id ? updated : booking)))
  }, [])

  const cancelBooking = useCallback(
    async (id: string) => {
      await updateBookingStatus(id, "cancelled")
    },
    [updateBookingStatus]
  )

  const isSlotBooked = useCallback(
    (date: string, time: string, serviceId: string) => {
      return bookings.some(
        (b) => b.date === date && b.time === time && b.serviceId === serviceId && b.status !== "cancelled"
      )
    },
    [bookings]
  )

  const addEvent = useCallback(
    async (data: Omit<CeremonyEvent, "id" | "createdAt"> & { id?: string }): Promise<CeremonyEvent> => {
      const event = await api.post<CeremonyEvent>("/api/events", data)
      setEvents((prev) => [event, ...prev])
      return event
    },
    []
  )

  const getEvent = useCallback((id: string) => events.find((e) => e.id === id), [events])

  const getEventBookings = useCallback(
    (eventId: string) => bookings.filter((b) => b.eventId === eventId && b.status !== "cancelled"),
    [bookings]
  )

  const eventBudgetUsed = useCallback(
    (eventId: string) => getEventBookings(eventId).reduce((sum, b) => sum + b.price, 0),
    [getEventBookings]
  )

  return (
    <BookingContext.Provider
      value={{
        bookings,
        events,
        mounted,
        dataError,
        addBooking,
        cancelBooking,
        updateBookingStatus,
        isSlotBooked,
        addEvent,
        getEvent,
        getEventBookings,
        eventBudgetUsed,
        reload,
      }}
    >
      {children}
    </BookingContext.Provider>
  )
}

export function useBookings() {
  const ctx = useContext(BookingContext)
  if (!ctx) throw new Error("useBookings must be used within BookingProvider")
  return ctx
}

/** Total USD des réservations d'une cérémonie + estimation FC */
export function serviceTotalForEvent(bookings: Booking[], eventId: string) {
  return bookings
    .filter((b) => b.eventId === eventId && b.status !== "cancelled")
    .reduce((sum, b) => sum + b.price, 0)
}

export type { Service }
