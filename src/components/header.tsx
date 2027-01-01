"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { CalendarDays, Sparkles, Menu, X, Plus, Ticket, Briefcase, ShoppingBag, ShieldCheck, Smartphone, UserRound } from "lucide-react"
import { useBookings } from "@/lib/booking-context"
import { useCart } from "@/lib/cart-context"
import { useUserAuth } from "@/lib/user-auth-context"
import { ButtonLink } from "./ui/button"
import { cn } from "@/lib/utils"

export function Header() {
  const pathname = usePathname()
  const { bookings } = useBookings()
  const { itemCount } = useCart()
  const { user } = useUserAuth()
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
          <Link href="/" aria-label="FESTIKIVU — accueil" className="flex min-h-11 items-center">
            <div className="flex flex-col items-start leading-tight">
              <Image
                src="/brand/festikivu-logo.png"
                alt="FESTIKIVU"
                width={1817}
                height={757}
                priority
                sizes="150px"
                className="h-[44px] w-auto rounded-md bg-white object-contain shadow-sm sm:h-[56px]"
              />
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
          <Link
            href="/cart"
            aria-label={`Ouvrir le panier et le devis${itemCount > 0 ? `, ${itemCount} prestation${itemCount > 1 ? "s" : ""}` : ""}`}
            className="relative flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-zinc-200 px-2 text-xs font-semibold hover:border-amber-400 dark:border-zinc-800 dark:hover:border-amber-500 sm:h-9 sm:min-w-0 sm:justify-start sm:px-3"
          >
            <ShoppingBag className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span className="hidden sm:inline">Devis</span>
            {itemCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-amber-500 to-red-500 px-1 text-[11px] font-bold text-white">
                {itemCount}
              </span>
            )}
          </Link>

          <ButtonLink href="/events/new" size="sm" className="hidden gap-2 bg-[#2b4232] hover:bg-[#3d5b43] xl:inline-flex">
            <CalendarDays className="h-4 w-4" />
            Organiser ma cérémonie
          </ButtonLink>

          <details className="group relative lg:hidden">
            <summary
              aria-controls="mobile-navigation"
              aria-label="Menu principal"
              className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full border border-zinc-200 dark:border-zinc-800 [&::-webkit-details-marker]:hidden"
            >
              <Menu className="h-4 w-4 group-open:hidden" aria-hidden="true" />
              <X className="hidden h-4 w-4 group-open:block" aria-hidden="true" />
            </summary>
            <nav
              id="mobile-navigation"
              aria-label="Navigation mobile"
              className="mobile-menu-panel fixed inset-x-0 top-16 z-50 overflow-y-auto overscroll-contain border-t border-zinc-100 bg-white px-4 py-4 shadow-lg dark:border-zinc-800 dark:bg-zinc-950 sm:top-20"
            >
              <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:px-2 lg:px-8">
                {nav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}
                    className={cn(
                      "flex min-h-12 touch-manipulation items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium",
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
              </div>
            </nav>
          </details>
        </div>
      </div>
    </header>
  )
}
