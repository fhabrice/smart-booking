"use client"

import { useEffect, useState } from "react"
import { Download, X } from "lucide-react"

type InstallChoice = {
  outcome: "accepted" | "dismissed"
  platform: string
}

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<InstallChoice>
}

type NavigatorWithStandalone = Navigator & { standalone?: boolean }

export function PwaInstallButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState(false)
  const [help, setHelp] = useState("")

  useEffect(() => {
    const displayMode = window.matchMedia("(display-mode: standalone)")
    const updateInstalledState = () => {
      const iosStandalone = (navigator as NavigatorWithStandalone).standalone === true
      setIsInstalled(displayMode.matches || iosStandalone)
    }
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const onAppInstalled = () => {
      setIsInstalled(true)
      setInstallPrompt(null)
      setHelp("FESTIKIVU est installée sur votre appareil.")
    }

    updateInstalledState()
    const supportsModernMediaQueryEvents = typeof displayMode.addEventListener === "function"
    if (supportsModernMediaQueryEvents) displayMode.addEventListener("change", updateInstalledState)
    else displayMode.addListener(updateInstalledState)
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt)
    window.addEventListener("appinstalled", onAppInstalled)

    return () => {
      if (supportsModernMediaQueryEvents) displayMode.removeEventListener("change", updateInstalledState)
      else displayMode.removeListener(updateInstalledState)
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt)
      window.removeEventListener("appinstalled", onAppInstalled)
    }
  }, [])

  const showManualInstructions = () => {
    const userAgent = navigator.userAgent.toLowerCase()
    const isIos = /iphone|ipad|ipod/.test(userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)

    setHelp(isIos
      ? "Dans Safari, touchez Partager puis « Sur l’écran d’accueil » pour installer FESTIKIVU."
      : "Dans le menu de votre navigateur, choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil »."
    )
  }

  const install = async () => {
    if (!installPrompt) {
      showManualInstructions()
      return
    }

    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      setInstallPrompt(null)
      if (choice.outcome === "accepted") {
        setHelp("Installation lancée. Vous pourrez ouvrir FESTIKIVU depuis l’icône ajoutée à votre écran d’accueil.")
      } else {
        showManualInstructions()
      }
    } catch {
      setInstallPrompt(null)
      showManualInstructions()
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => void install()}
        disabled={isInstalled}
        aria-label={isInstalled ? "FESTIKIVU est déjà installée" : "Installer FESTIKIVU sur cet appareil"}
        className="inline-flex min-h-[62px] min-w-[188px] items-center gap-3 rounded-2xl border border-[#e3bd79]/80 bg-[#e3bd79] px-4 py-2.5 text-left text-[#263c2e] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[#f0d49e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-80"
      >
        <Download aria-hidden="true" className="h-7 w-7 shrink-0" />
        <span className="min-w-0">
          <span className="block text-[9px] font-semibold uppercase tracking-[0.12em] opacity-75">
            Version web
          </span>
          <span className="mt-0.5 block whitespace-nowrap text-base font-bold leading-tight">
            {isInstalled ? "Déjà installée" : "Installer FESTIKIVU"}
          </span>
        </span>
      </button>

      {help ? (
        <div role="status" aria-live="polite" className="flex max-w-sm items-start gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs leading-5 text-white/85">
          <p className="flex-1">{help}</p>
          <button type="button" onClick={() => setHelp("")} aria-label="Fermer les instructions" className="rounded p-0.5 text-white/70 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  )
}
