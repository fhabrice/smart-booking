import Image from "next/image"
import Link from "next/link"
import { ArrowRight, CalendarDays, Heart, MapPin, Search, Sparkles, Star, UserRound } from "lucide-react"

function httpsDownloadUrl(value: string | undefined) {
  if (!value?.trim()) return null

  try {
    const url = new URL(value.trim())
    return url.protocol === "https:" ? url.toString() : null
  } catch {
    return null
  }
}

const stores = [
  {
    id: "android",
    name: "Google Play",
    platform: "Android",
    href: httpsDownloadUrl(process.env.NEXT_PUBLIC_ANDROID_DOWNLOAD_URL),
  },
  {
    id: "ios",
    name: "App Store",
    platform: "iPhone et iPad",
    href: httpsDownloadUrl(process.env.NEXT_PUBLIC_IOS_DOWNLOAD_URL),
  },
]

function AppStoreMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="h-8 w-8 shrink-0 fill-none stroke-current" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5">
      <path d="M18.8 5.2 9.2 22M22.8 22 13.2 5.2M7.1 15.8h17.8" />
    </svg>
  )
}

function GooglePlayMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="h-8 w-8 shrink-0">
      <defs>
        <linearGradient id="smart-booking-play-mark" x1="5" y1="4" x2="27" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#42C8F5" />
          <stop offset="0.36" stopColor="#47C776" />
          <stop offset="0.69" stopColor="#F6D34A" />
          <stop offset="1" stopColor="#F16C5B" />
        </linearGradient>
      </defs>
      <path d="M6.7 3.7c-.7-.4-1.6.1-1.6.9v22.8c0 .8.9 1.3 1.6.9L27 17c.8-.5.8-1.5 0-2L6.7 3.7Z" fill="url(#smart-booking-play-mark)" />
    </svg>
  )
}

function StoreBadge({ store }: { store: (typeof stores)[number] }) {
  const content = (
    <>
      {store.id === "android" ? <GooglePlayMark /> : <AppStoreMark />}
      <span className="min-w-0">
        <span className="block text-[9px] font-medium uppercase tracking-[0.13em] text-white/65">
          {store.href ? `Télécharger pour ${store.platform}` : "Bientôt disponible"}
        </span>
        <span className="mt-0.5 block whitespace-nowrap text-base font-semibold leading-tight text-white">{store.name}</span>
      </span>
      {store.href ? <ArrowRight aria-hidden="true" className="ml-auto h-4 w-4 shrink-0 text-[#e3bd79]" /> : null}
    </>
  )
  const className = "inline-flex min-h-[62px] min-w-[188px] items-center gap-3 rounded-2xl border border-white/15 bg-[#111813] px-4 py-2.5 text-left shadow-lg shadow-black/10 transition"

  if (!store.href) {
    return (
      <button
        type="button"
        disabled
        aria-label={`${store.name}, bientôt disponible`}
        title="Le lien sera activé après la publication de l’application."
        className={`${className} cursor-not-allowed opacity-75`}
      >
        {content}
      </button>
    )
  }

  return (
    <a
      href={store.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Télécharger Smart Booking RDC sur ${store.name}`}
      className={`${className} hover:-translate-y-0.5 hover:border-[#e3bd79]/60 hover:bg-[#18221b] focus-visible:outline-white`}
    >
      {content}
    </a>
  )
}

function PhonePreview() {
  return (
    <div role="img" aria-label="Aperçu de l’application Smart Booking RDC sur un téléphone" className="relative mx-auto h-[455px] w-full max-w-[350px]">
      <div className="absolute left-1/2 top-12 h-72 w-72 -translate-x-1/2 rounded-full bg-[#e3bd79]/15 blur-3xl" />
      <div className="phone-float absolute left-1/2 top-2 w-[238px] -translate-x-1/2 rotate-[3deg] rounded-[40px] border-[7px] border-[#101511] bg-[#101511] p-[5px] shadow-[0_35px_80px_rgba(0,0,0,0.48)]">
        <div className="relative h-[420px] overflow-hidden rounded-[30px] bg-[#faf8f3] text-[#29382c]">
          <div className="absolute left-1/2 top-2 z-20 h-[17px] w-[70px] -translate-x-1/2 rounded-full bg-[#101511]" />
          <div className="flex items-center justify-between px-4 pt-3 text-[9px] font-bold text-[#29382c]">
            <span>9:41</span>
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <span className="flex h-3 items-end gap-[2px]">
                <i className="h-1 w-[2px] rounded-full bg-[#29382c]" />
                <i className="h-1.5 w-[2px] rounded-full bg-[#29382c]" />
                <i className="h-2 w-[2px] rounded-full bg-[#29382c]" />
                <i className="h-2.5 w-[2px] rounded-full bg-[#29382c]" />
              </span>
              <span className="h-2.5 w-4 rounded-[3px] border border-[#29382c] p-[1px]"><span className="block h-full w-2.5 rounded-[1px] bg-[#29382c]" /></span>
            </span>
          </div>

          <div className="px-3.5 pb-12 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-[#87966e]">Bonjour, Goma</p>
                <h3 className="mt-1 text-[17px] font-bold leading-[1.1] tracking-tight">Un beau moment.<br /><span className="font-editorial italic font-normal text-[#87966e]">Tout commence ici.</span></h3>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e6e2d8] bg-white text-[#526547]">
                <UserRound aria-hidden="true" className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-3 flex h-8 items-center gap-2 rounded-xl border border-[#ebe7dd] bg-white px-2.5 text-[9px] text-[#92958a]">
              <Search aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Service, prestataire ou ville</span>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <p className="text-[8px] font-bold uppercase tracking-[0.13em] text-[#667158]">Choisissez votre style</p>
              <span className="text-[8px] font-semibold text-[#87966e]">Tout voir</span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {[
                ["🏛️", "Salles"],
                ["🍽️", "Traiteur"],
                ["💐", "Déco"],
                ["📸", "Photo"],
              ].map(([icon, label]) => (
                <div key={label} className="flex flex-col items-center gap-1 rounded-xl bg-white px-1 py-2 shadow-sm shadow-[#29382c]/5">
                  <span className="text-base leading-none">{icon}</span>
                  <span className="text-[7px] font-medium text-[#62675d]">{label}</span>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between">
              <p className="text-[8px] font-bold uppercase tracking-[0.13em] text-[#667158]">À découvrir</p>
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-[#c49c5b]" />
            </div>
            <div className="relative mt-2 h-[112px] overflow-hidden rounded-2xl bg-[#d4d1c4]">
              <Image src="/images/hall-1.jpg" alt="" fill sizes="220px" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#17241b]/80 via-transparent to-transparent" />
              <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white/20 px-2 py-1 text-[7px] font-semibold text-white backdrop-blur-sm">ÉVÉNEMENTS EN RDC</span>
              <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1 text-[8px] font-semibold text-white"><MapPin aria-hidden="true" className="h-3 w-3" /> Goma</span>
            </div>

            <div className="mt-2 flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold">Jardin des Oliviers</p>
                <p className="mt-0.5 text-[8px] text-[#777970]">Salle & jardin · Goma</p>
              </div>
              <span className="flex items-center gap-1 text-[8px] font-semibold text-[#9a763c]"><Star aria-hidden="true" className="h-3 w-3 fill-current" /> 4,9</span>
            </div>
            <p className="mt-1 text-[8px] font-semibold text-[#526547]">À partir de 450 $</p>
          </div>

          <div className="absolute inset-x-0 bottom-0 grid grid-cols-4 border-t border-[#e9e5dc] bg-white/95 px-1 py-2 backdrop-blur">
            {[
              ["Accueil", Sparkles],
              ["Favoris", Heart],
              ["Agenda", CalendarDays],
              ["Compte", UserRound],
            ].map(([label, Icon]) => {
              const NavIcon = Icon as typeof Sparkles
              return (
                <div key={label as string} className="flex flex-col items-center gap-1 text-[#89907f]">
                  <NavIcon aria-hidden="true" className="h-3.5 w-3.5" />
                  <span className="text-[7px] font-medium">{label as string}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="absolute bottom-8 right-0 hidden items-center gap-2 rounded-2xl border border-white/15 bg-[#1c2b20]/90 px-3 py-2.5 text-xs font-medium text-white shadow-xl shadow-black/15 backdrop-blur sm:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e3bd79]/15 text-[#e3bd79]"><Star aria-hidden="true" className="h-3.5 w-3.5 fill-current" /></span>
        Pensé pour vos événements en RDC
      </div>
    </div>
  )
}

export function AppDownloadCta() {
  return (
    <section
      id="application-mobile"
      aria-labelledby="app-download-title"
      className="relative isolate scroll-mt-28 overflow-hidden rounded-[32px] bg-[#263c2e] text-white shadow-[0_28px_80px_rgba(38,60,46,0.16)]"
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_48%,rgba(227,189,121,0.14),transparent_34%),linear-gradient(120deg,rgba(255,255,255,0.025),transparent_55%)]" />
      <div className="grid items-center gap-8 px-6 py-9 sm:px-10 sm:py-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-4 lg:px-14 lg:py-10">
        <div className="relative z-10 max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#e3bd79]">
            <SmartphoneMark /> Une nouvelle façon d’organiser
          </p>
          <h2 id="app-download-title" className="font-editorial mt-5 max-w-xl text-4xl leading-[1.05] tracking-[-0.025em] sm:text-5xl lg:text-[56px]">
            Votre événement,<br /><span className="italic text-[#e3bd79]">à portée de main.</span>
          </h2>
          <p className="mt-5 max-w-lg text-sm leading-7 text-white/72 sm:text-base">
            Découvrez les prestataires, préparez vos réservations et gardez vos idées avec vous, où que vous soyez.
          </p>

          <div className="mt-7 flex flex-wrap gap-3" aria-label="Options de téléchargement mobile">
            {stores.map((store) => <StoreBadge key={store.id} store={store} />)}
          </div>
          <p className="mt-4 max-w-lg text-xs leading-5 text-white/55">
            Les liens s’activent dès qu’une version Android ou iOS téléchargeable est publiée. En attendant, découvrez la <Link href="/" className="font-semibold text-[#f0d49e] underline decoration-white/35 underline-offset-4 transition hover:text-white">version web</Link>.
          </p>
        </div>

        <div className="relative lg:-my-4">
          <PhonePreview />
        </div>
      </div>
    </section>
  )
}

function SmartphoneMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-none stroke-current" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
      <rect x="4.5" y="1.5" width="7" height="13" rx="1.5" />
      <path d="M7 3.5h2M7.5 12.5h1" />
    </svg>
  )
}
