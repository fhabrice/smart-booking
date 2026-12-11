import Link from "next/link"
import { Download, Smartphone } from "lucide-react"

const stores = [
  { platform: "Android", store: "Google Play" },
  { platform: "iOS", store: "App Store" },
]

export function AppDownloadCta() {
  return (
    <section
      id="application-mobile"
      aria-labelledby="app-download-title"
      className="scroll-mt-28 overflow-hidden rounded-[30px] bg-[#263c2e] p-7 text-white sm:p-10 lg:p-12"
    >
      <div className="flex flex-col items-center gap-8 text-center sm:flex-row sm:text-left lg:gap-12">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[28px] border border-white/15 bg-white/10 text-[#e3bd79] shadow-inner sm:h-28 sm:w-28">
          <Smartphone aria-hidden="true" className="h-12 w-12 sm:h-14 sm:w-14" strokeWidth={1.5} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e3bd79]">
            Application mobile en préparation
          </p>
          <h2 id="app-download-title" className="font-editorial mt-4 text-3xl leading-tight sm:text-4xl">
            Smart Booking, bientôt dans votre poche.
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-white/70 sm:mx-0">
            Les versions Android et iOS arrivent bientôt. Les liens de téléchargement seront activés dès la publication des applications.
          </p>

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row sm:justify-start">
            {stores.map(({ platform, store }) => (
              <button
                key={platform}
                type="button"
                disabled
                aria-label={`Application ${platform} bientôt disponible sur ${store}`}
                className="inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-left opacity-90"
              >
                <Download aria-hidden="true" className="h-5 w-5 shrink-0 text-[#e3bd79]" />
                <span>
                  <span className="block text-[10px] uppercase tracking-wider text-white/60">{platform}</span>
                  <span className="block text-sm font-semibold">Bientôt sur {store}</span>
                </span>
              </button>
            ))}
          </div>

          <p className="mt-5 text-xs text-white/60">
            En attendant, utilisez la <Link href="/" className="font-semibold text-[#e3bd79] underline underline-offset-4 hover:text-white">version web</Link>.
          </p>
        </div>
      </div>
    </section>
  )
}
