"use client"

import Link from "next/link"
import { Star, Clock, MapPin, Heart, Check, Plus } from "lucide-react"
import { Service } from "@/lib/types"
import { formatPrice, formatPriceFC, cn } from "@/lib/utils"
import { categoryName } from "@/lib/data"
import { useState } from "react"
import { useCart } from "@/lib/cart-context"

export function ServiceCard({ service, featured }: { service: Service; featured?: boolean }) {
  const [liked, setLiked] = useState(false)
  const { isInCart, addItem } = useCart()
  const inCart = isInCart(service.id)
  const isBookable = service.bookable !== false

  const handleAddToCart = () => {
    addItem(service)
  }

  return (
    <article
      className={cn(
        "group relative flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-zinc-200 bg-white transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-zinc-200/50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:shadow-black/20",
        featured ? "md:flex-row" : ""
      )}
    >
      <div className={cn("relative min-w-0 overflow-hidden", featured ? "aspect-[4/3] w-full md:aspect-auto md:w-[52%]" : "aspect-[4/3] w-full")}>
        <Link
          href={`/services/${service.id}`}
          aria-label={`Voir la prestation ${service.name}`}
          className="absolute inset-0 z-0 block"
        >
          <img
            src={service.image}
            alt={service.name}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

          <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
            {isBookable && service.popular && (
              <div className="rounded-full bg-gradient-to-r from-amber-500 to-red-500 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                🔥 Populaire
              </div>
            )}
            {isBookable && service.instant && (
              <div className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur dark:bg-zinc-800/90">
                ⚡ Instantané
              </div>
            )}
          </div>

          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between">
            {isBookable && (
              <div className="flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium shadow-sm backdrop-blur dark:bg-zinc-800/90">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="font-semibold">{service.rating}</span>
                <span className="text-zinc-500">({service.reviews})</span>
              </div>
            )}
            <div className="hidden items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur md:flex">
              <MapPin className="h-3 w-3" /> {service.city}
            </div>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setLiked((value) => !value)}
          className="absolute right-3 top-3 z-10 flex h-11 w-11 touch-manipulation items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition-all hover:bg-white sm:h-8 sm:w-8 dark:bg-zinc-800/90 dark:hover:bg-zinc-800"
          aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
          aria-pressed={liked}
        >
          <Heart className={cn("h-4 w-4 transition-colors", liked ? "fill-red-500 text-red-500" : "text-zinc-600")} />
        </button>
      </div>

      <div className={cn("flex min-w-0 flex-1 flex-col p-4", featured ? "md:w-[48%] md:p-6" : "")}>
        <div className="mb-2 flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
              {categoryName(service.category)}
            </span>
            {isBookable && service.provider.verified && (
              <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="h-3 w-3 rounded-full bg-emerald-500 p-0.5 text-white" /> Vérifié
              </span>
            )}
          </div>

          {!isBookable ? (
            <span
              role="status"
              title="Aucun compte prestataire actif n'est associé à cette fiche. Vérifiez les informations avant toute réservation."
              className="inline-flex min-h-11 items-center rounded-full bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800 sm:min-h-0 sm:px-2.5 sm:py-1 dark:bg-amber-950/40 dark:text-amber-300"
            >
              Fiche à confirmer
            </span>
          ) : (
            <button
              type="button"
              onClick={handleAddToCart}
              className={cn(
                "flex min-h-11 touch-manipulation items-center gap-1 rounded-full px-3 py-2 text-[11px] font-semibold transition-all sm:min-h-0 sm:px-2.5 sm:py-1",
                inCart
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-zinc-100 text-zinc-700 hover:bg-amber-100 hover:text-amber-800 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-amber-900/40 dark:hover:text-amber-300"
              )}
              aria-label={inCart ? "Cette prestation est déjà dans votre devis" : "Ajouter cette prestation à votre devis"}
              aria-pressed={inCart}
              title={inCart ? "Déjà dans votre devis" : "Ajouter à votre panier / devis"}
            >
              {inCart ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" /> Au panier
                </>
              ) : (
                <>
                  <Plus className="h-3 w-3" /> Devis
                </>
              )}
            </button>
          )}
        </div>

        <h3 className="line-clamp-2 text-[15px] font-semibold leading-tight tracking-tight md:text-base">
          <Link href={`/services/${service.id}`} className="rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600">
            {service.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{service.description}</p>

        <div className="mt-3 flex min-w-0 items-start gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <img src={service.provider.avatar} alt={service.provider.name} className="h-5 w-5 shrink-0 rounded-full object-cover" />
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="min-w-0 font-medium text-zinc-700 dark:text-zinc-300">{service.provider.name}</span>
            <span aria-hidden="true" className="shrink-0">•</span>
            <span className="inline-flex min-w-0 items-start gap-1">
              <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
              <span>{service.location}</span>
            </span>
          </div>
        </div>

        <div className="mt-auto flex min-w-0 items-end justify-between gap-2 pt-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-1">
              <span className="text-lg font-bold tracking-tight">{formatPrice(service.price)}</span>
              <span className="text-xs font-medium text-zinc-500">{service.priceUnit}</span>
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
              ≈ {formatPriceFC(service.price)}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[11px] text-zinc-500">
              <Clock className="h-3 w-3 shrink-0" />
              {isBookable ? "Réservation sur demande" : "Prix et disponibilité à confirmer"}
            </div>
          </div>
          <Link
            href={`/services/${service.id}`}
            aria-label={`Voir la prestation ${service.name}`}
            className="flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full bg-zinc-900 text-white transition-colors group-hover:bg-black dark:bg-white dark:text-black sm:h-9 sm:w-9"
          >
            <span aria-hidden="true" className="text-lg leading-none">→</span>
          </Link>
        </div>
      </div>
    </article>
  )
}
