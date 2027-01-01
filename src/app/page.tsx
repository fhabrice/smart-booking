"use client"

import { useState, useMemo, type ReactNode } from "react"
import Image from "next/image"
import { motion, useReducedMotion, type Variants } from "framer-motion"
import { eventTypes } from "@/lib/data"
import { usePublicServices, useProviderSpace } from "@/lib/provider-context"
import { ServiceCard } from "@/components/service-card"
import { SearchBar } from "@/components/search-bar"
import { AppDownloadCta } from "@/components/app-download-cta"
import { ArrowDown, ArrowRight, Check, HeartHandshake, Search, Sparkles } from "lucide-react"
import Link from "next/link"

const heroContainerVariants: Variants = {
  hidden: {},
  visible: { transition: { delayChildren: 0.12, staggerChildren: 0.12 } },
}

const heroItemVariants: Variants = {
  hidden: { opacity: 1, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: "easeOut" } },
}

function Reveal({ children, className, delay = 0, id }: { children: ReactNode; className?: string; delay?: number; id?: string }) {
  const prefersReducedMotion = useReducedMotion() ?? false

  return (
    <motion.div
      id={id}
      className={className}
      initial={prefersReducedMotion ? false : { opacity: 1, y: 18 }}
      whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.6, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  )
}

export default function HomePage() {
  const prefersReducedMotion = useReducedMotion() ?? false
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("all")
  const [city, setCity] = useState("all")
  const catalog = usePublicServices()
  const { mounted, dataError } = useProviderSpace()

  const filtered = useMemo(() => catalog.filter((s) => {
    const q = query.trim().toLowerCase()
    return (!q || [s.name, s.description, s.city, s.provider.name].some((value) => value.toLowerCase().includes(q))) &&
      (category === "all" || s.category === category) && (city === "all" || s.city === city)
  }), [catalog, query, category, city])

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: catalog.length }
    for (const service of catalog) result[service.category] = (result[service.category] ?? 0) + 1
    return result
  }, [catalog])

  return (
    <div className="home-page bg-[#faf8f3] text-[#292a24]">
      <section className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-10 lg:pt-7">
        <div className="relative isolate overflow-hidden rounded-[28px] bg-[#29382c] text-white sm:rounded-[36px]">
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 -z-20"
            initial={prefersReducedMotion ? false : { scale: 1.04 }}
            animate={prefersReducedMotion ? undefined : { scale: 1 }}
            transition={{ duration: 1.6, ease: "easeOut" }}
          >
            <Image src="/images/celebration-editorial.jpg" alt="" fill priority sizes="(max-width: 768px) 100vw, 1440px" className="object-cover object-center" />
          </motion.div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#15281e]/95 via-[#1c3024]/75 to-[#1c3024]/20" />
          <motion.div
            className="max-w-3xl px-6 py-16 sm:px-12 sm:py-24 lg:px-20 lg:py-28"
            variants={heroContainerVariants}
            initial={prefersReducedMotion ? false : "hidden"}
            animate="visible"
          >
            <motion.div variants={heroItemVariants} className="mb-7 inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#e5d3a6]"><span className="h-px w-8 bg-[#d5be85]" /> Pour vos plus beaux moments</motion.div>
            <motion.h1 variants={heroItemVariants} className="font-editorial text-5xl leading-[1.06] tracking-[-0.035em] sm:text-6xl lg:text-[76px]">Les beaux moments <span className="italic text-[#e9d3a7]">commencent ici.</span></motion.h1>
            <motion.p variants={heroItemVariants} className="mt-6 max-w-lg text-base leading-7 text-white/80 sm:text-lg">Des prestataires pour chaque occasion, réunis au même endroit. Imaginez votre événement, nous vous aidons à l’organiser.</motion.p>
            <motion.div variants={heroItemVariants} className="mt-9 flex flex-wrap gap-3">
              <a href="#services" className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#e3bd79] px-6 py-3.5 text-sm font-bold text-[#213126] transition hover:bg-[#f0d49e]">Explorer les services <ArrowRight className="h-4 w-4" /></a>
              <Link href="/events/new" className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full border border-white/50 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10">Créer mon événement</Link>
            </motion.div>
            <motion.div variants={heroItemVariants} className="mt-12 flex items-center gap-3 text-xs font-medium text-white/75"><span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30"><ArrowDown className="h-4 w-4" /></span> Votre événement, à votre façon</motion.div>
          </motion.div>
          <motion.div
            className="absolute bottom-7 right-8 hidden items-center gap-3 rounded-full border border-white/25 bg-[#24352c]/60 px-4 py-2.5 text-xs backdrop-blur-md lg:flex"
            initial={prefersReducedMotion ? false : { opacity: 1, y: 8 }}
            animate={prefersReducedMotion ? undefined : { opacity: 1, y: [0, -4, 0] }}
            transition={{ opacity: { duration: 0.6, delay: 0.9 }, y: { duration: 5, delay: 0.9, repeat: Infinity, ease: "easeInOut" } }}
          >
            <Sparkles className="h-4 w-4 text-[#e6ca94]" /> Pensé pour vos événements en RDC
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <Reveal className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="section-kicker">Chaque occasion compte</p><h2 className="font-editorial mt-3 text-4xl tracking-tight sm:text-5xl">Qu’allez-vous célébrer ?</h2></div>
          <p className="max-w-sm text-sm leading-6 text-[#777970]">Une grande fête ou un moment en famille, commencez par choisir votre occasion.</p>
        </Reveal>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {eventTypes.map((type, i) => (
            <Reveal key={type.id} delay={i * 0.045}>
              <Link href={`/events/new?type=${type.id}`} className="group flex min-h-[158px] flex-col justify-between rounded-[22px] border border-[#e9e5db] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-[#d8c9a9] hover:shadow-lg hover:shadow-[#3b4330]/5">
                <div className="flex items-start justify-between"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f6f3ea] text-2xl">{type.icon}</span><span className="text-[10px] font-medium text-[#aaa99f]">0{i + 1}</span></div>
                <div><h3 className="text-sm font-bold">{type.label}</h3><span className="mt-1 inline-flex items-center gap-1 text-xs text-[#898b80] transition group-hover:text-[#70814e]">Commencer <ArrowRight className="h-3 w-3" /></span></div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="services" className="scroll-mt-24 border-y border-[#ece8de] bg-[#f3f1e9] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div><p className="section-kicker">Trouvez votre bonheur</p><h2 className="font-editorial mt-3 text-4xl tracking-tight sm:text-5xl">Tout pour votre événement.</h2></div>
            <p className="max-w-sm text-sm leading-6 text-[#777970]">Découvrez les services disponibles et composez un événement qui vous ressemble.</p>
          </Reveal>
          <Reveal className="mt-8" delay={0.08}>
            <SearchBar query={query} onSearch={setQuery} onCategoryChange={setCategory} onCityChange={setCity} activeCategory={category} activeCity={city} counts={counts} />
          </Reveal>
          <Reveal id="catalogue-results" className="scroll-mt-24 mt-10 flex flex-wrap items-end justify-between gap-3 border-b border-[#deddd2] pb-4" delay={0.06}>
            <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8a8d7b]">Le catalogue</p><h3 className="mt-2 text-xl font-semibold">{query ? `Résultats pour « ${query} »` : city !== "all" ? `Services à ${city}` : "Explorez les prestations"}</h3></div>
            <p className="text-sm text-[#777970]" aria-live="polite">{mounted && !dataError ? `${filtered.length} service${filtered.length !== 1 ? "s" : ""}` : ""}</p>
          </Reveal>
          <Reveal className="mt-6" delay={0.1}>
            {!mounted ? (
              <div className="rounded-3xl bg-white p-12 text-center text-sm text-zinc-500">Chargement des prestations…</div>
            ) : dataError ? (
              <div className="rounded-3xl border border-[#e4ddca] bg-white p-10 text-center"><Sparkles className="mx-auto h-6 w-6 text-[#9a8b65]" /><h3 className="mt-3 font-semibold">Catalogue momentanément indisponible</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">Les prestations ne peuvent pas être chargées pour le moment. Veuillez réessayer plus tard.</p></div>
            ) : filtered.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#d7d5c9] bg-white p-10 text-center"><Search className="mx-auto h-6 w-6 text-[#9a9d8f]" /><h3 className="mt-3 font-semibold">Aucun service trouvé</h3><p className="mt-2 text-sm text-zinc-500">Essayez une autre recherche, ville ou catégorie.</p><button onClick={() => { setQuery(""); setCategory("all"); setCity("all") }} className="mt-5 rounded-full border border-[#c5c9b8] px-5 py-2.5 text-sm font-semibold hover:bg-[#f3f5ed]">Effacer les filtres</button></div>
            ) : (
              <>
                {filtered.some((service) => service.bookable === false) && (
                  <div role="status" className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-950">
                    <p className="font-semibold">Catalogue en prévisualisation — fiches à confirmer.</p>
                    <p className="mt-1">Les fiches signalées « à confirmer » ne sont pas reliées à un compte prestataire actif. Vérifiez l’origine, le prix et la disponibilité avant toute commande; aucune réservation ni aucun paiement n’est possible depuis ces fiches.</p>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((service, index) => (
                    <Reveal key={service.id} delay={Math.min(index * 0.045, 0.27)}>
                      <ServiceCard service={service} />
                    </Reveal>
                  ))}
                </div>
              </>
            )}
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
          <Reveal>
            <p className="section-kicker">Simple, du début à la fin</p>
            <h2 className="font-editorial mt-3 text-4xl leading-tight sm:text-5xl">Moins d’organisation.<br /><span className="italic text-[#8a986f]">Plus de moments.</span></h2>
            <p className="mt-5 max-w-sm text-sm leading-7 text-[#777970]">Toutes les étapes essentielles pour préparer votre événement, en un seul endroit.</p>
          </Reveal>
          <div className="grid gap-5 sm:grid-cols-3">
            {[
              { n: "01", title: "Imaginez", text: "Créez votre événement et indiquez les détails importants." },
              { n: "02", title: "Découvrez", text: "Trouvez les prestations adaptées à vos envies et à votre ville." },
              { n: "03", title: "Organisez", text: "Ajoutez vos choix à votre devis et suivez vos réservations." },
            ].map((step, index) => (
              <Reveal key={step.n} delay={index * 0.1}>
                <div className="border-t border-[#cccfc0] pt-5"><span className="font-editorial text-3xl text-[#a5af92]">{step.n}</span><h3 className="mt-5 font-semibold">{step.title}</h3><p className="mt-2 text-sm leading-6 text-[#777970]">{step.text}</p></div>
              </Reveal>
            ))}
          </div>
        </div>
        <Reveal className="mt-16" delay={0.08}>
          <AppDownloadCta />
        </Reveal>
        <Reveal className="mt-20" delay={0.1}>
          <div className="flex flex-col justify-between gap-6 rounded-[30px] bg-[#263c2e] p-8 text-white sm:p-10 md:flex-row md:items-center">
            <div className="flex items-start gap-4"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#e7c991]"><HeartHandshake className="h-6 w-6" /></div><div><p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#d8c59f]">Vous êtes prestataire ?</p><h2 className="font-editorial mt-2 text-3xl">Faisons de belles choses ensemble.</h2><p className="mt-2 max-w-lg text-sm leading-6 text-white/70">Présentez vos services et rencontrez de nouveaux clients pour leurs événements.</p></div></div>
            <Link href="/provider" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#e3bd79] px-6 py-3.5 text-sm font-bold text-[#263c2e] hover:bg-[#f0d49e]">Espace prestataire <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </Reveal>
        <Reveal className="mt-7" delay={0.12}>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-2 text-xs text-[#85897a]"><span className="flex items-center gap-2"><Check className="h-4 w-4" /> Services pour toutes les occasions</span><span className="flex items-center gap-2"><Check className="h-4 w-4" /> Prix en USD et équivalent FC</span><span className="flex items-center gap-2"><Check className="h-4 w-4" /> Devis au même endroit</span></div>
        </Reveal>
      </section>
    </div>
  )
}
