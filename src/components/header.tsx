"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { CalendarDays, Sparkles, Menu, X, Plus, Ticket, Briefcase, ShoppingBag, ShieldCheck, Smartphone, UserRound } from "lucide-react"
import { useState } from "react"
import { useBookings } from "@/lib/booking-context"
import { useCart } from "@/lib/cart-context"
import { useUserAuth } from "@/lib/user-auth-context"
import { Button } from "./ui/button"
import { cn } from "@/lib/utils"

export function Header() {
  const pathname = usePathname()
  const { bookings } = useBookings()
  const { itemCount } = useCart()
  const { user } = useUserAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  const activeBookings = bookings.filter((b) => b.status !== "cancelled").length

  const nav: Array<{
    href: string
    label: string
    icon: typeof Sparkles
    badge?: number
    matchPrefix?: boolean
  }> = [
    { href: "/", label: "Découvrir", icon: Sparkles },
    { href: "/cart", label: "Panier & Devis", icon: ShoppingBag, badge: itemCount || undefined },
    { href: "/events/new", label: "Créer une cérémonie", icon: Plus },
    { href: "/bookings", label: "Mes réservations", icon: Ticket, badge: activeBookings || undefined },
    { href: "/provider", label: "Espace prestataires", icon: Briefcase, matchPrefix: true },
    { href: "/#application-mobile", label: "Application mobile", icon: Smartphone },
    { href: "/compte", label: user ? "Mon compte" : "Connexion", icon: UserRound, matchPrefix: true },
    { href: "/admin", label: "Admin", icon: ShieldCheck, matchPrefix: true },
  ]

  const isActive = (item: (typeof nav)[number]) =>
    pathname === item.href || (!!item.matchPrefix && pathname.startsWith(item.href + "/"))

  return (
    <header className="sticky top-0 z-50 w-full border-b border-zinc-100 bg-[#faf8f3]/95 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-20 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6 lg:gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2b4232] text-white shadow-md">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <span className="block text-[15px] font-bold tracking-tight">
                Smart Booking <span className="text-[#87966e]">RDC</span>
              </span>
              <span className="hidden text-[10px] font-medium text-zinc-500 sm:block">
                Tous les services de votre cérémonie 🇨🇩
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {nav.filter((item) => ["/", "/bookings", "/provider", "/#application-mobile"].includes(item.href)).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive(item)
                    ? "bg-[#e9eee2] text-[#304632] dark:bg-white dark:text-black"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
                {item.badge ? (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-bold text-white">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/compte" className="hidden h-9 items-center gap-1.5 rounded-full border border-zinc-200 px-3 text-xs font-semibold hover:border-amber-400 dark:border-zinc-800 dark:hover:border-amber-500 sm:flex">
            <UserRound className="h-4 w-4" />
            <span>{user ? "Mon compte" : "Connexion"}</span>
          </Link>

          {/* Bouton Panier Rapide */}
          <Link href="/cart" className="relative flex h-9 items-center gap-1.5 rounded-full border border-zinc-200 px-3 text-xs font-semibold hover:border-amber-400 dark:border-zinc-800 dark:hover:border-amber-500">
            <ShoppingBag className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span className="hidden sm:inline">Devis</span>
            {itemCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-amber-500 to-red-500 px-1 text-[11px] font-bold text-white">
                {itemCount}
              </span>
            )}
          </Link>

          <Link href="/events/new" className="hidden xl:block">
            <Button size="sm" className="gap-2 bg-[#2b4232] hover:bg-[#3d5b43]">
              <CalendarDays className="h-4 w-4" />
              Organiser ma cérémonie
            </Button>
          </Link>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 lg:hidden dark:border-zinc-800"
            aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-zinc-100 bg-white px-4 py-4 dark:border-zinc-800 dark:bg-zinc-950 lg:hidden">
          <nav className="flex flex-col gap-2">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium",
                  isActive(item)
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-black"
                    : "bg-zinc-50 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                )}
              >
                <span className="flex items-center gap-2">
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge ? (
                  <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white">{item.badge}</span>
                ) : null}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}
