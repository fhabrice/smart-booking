"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useProviderSpace } from "@/lib/provider-context"
import { categories, cities, paymentMethods } from "@/lib/data"
import {
  MapPin,
  Briefcase,
  CalendarCheck,
  ShieldCheck,
  Wallet,
  Check,
  UserPlus,
  LogIn,
  AlertCircle,
  Phone,
  Mail,
  Building,
  User,
  Smartphone,
} from "lucide-react"
import { Button } from "@/components/ui/button"

export default function ProviderLoginPage() {
  const router = useRouter()
  const { session, mounted, registerProvider } = useProviderSpace()

  const [activeTab, setActiveTab] = useState<"register" | "login">("register")

  // Formulaire d'inscription
  const [name, setName] = useState("")
  const [contactPerson, setContactPerson] = useState("")
  const [phone, setPhone] = useState("+243 ")
  const [whatsapp, setWhatsapp] = useState("+243 ")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [city, setCity] = useState("Kinshasa")
  const [location, setLocation] = useState("")
  const [category, setCategory] = useState("salles")
  const [experience, setExperience] = useState("3 ans d'expérience")
  const [rccm, setRccm] = useState("")
  const [bio, setBio] = useState("")
  const [payoutMethod, setPayoutMethod] = useState("M-Pesa")
  const [payoutNumber, setPayoutNumber] = useState("")
  const [regError, setRegError] = useState("")
  const [regNotice, setRegNotice] = useState("")
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (mounted && session) router.replace("/provider/dashboard")
  }, [mounted, session, router])

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setRegError("Veuillez indiquer le nom commercial ou de votre entreprise.")
    if (!contactPerson.trim()) return setRegError("Veuillez indiquer le nom du responsable.")
    if (phone.trim().length < 8) return setRegError("Veuillez saisir un numéro de téléphone valide.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setRegError("Veuillez saisir une adresse e-mail valide.")
    if (password.length < 8) return setRegError("Le mot de passe doit contenir au moins 8 caractères.")
    if (payoutNumber.trim().length < 6) return setRegError("Veuillez saisir un numéro Mobile Money valide pour les retraits.")

    setRegError("")
    setRegNotice("")
    setSubmitting(true)
    try {
      const result = await registerProvider({
        name: name.trim(),
        contactPerson: contactPerson.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim() || phone.trim(),
        email: email.trim().toLowerCase(),
        password,
        city,
        location: location.trim() || "Centre-ville",
        category,
        experience: experience.trim() || "3 ans d'expérience",
        bio: bio.trim() || `Prestataire professionnel ${category} basé à ${city}.`,
        rccm: rccm.trim(),
        status: "pending",
        verified: false,
        payoutMethod,
        payoutNumber: payoutNumber.trim(),
      })
      setPassword("")
      if (result.needsConfirmation) {
        setRegNotice("Si l'inscription est acceptée, consultez votre messagerie pour confirmer votre adresse. Vous pourrez ensuite vous connecter avec ce compte.")
        return
      }
      if (!result.account) {
        setRegNotice("Votre demande a été reçue. Consultez votre messagerie pour les prochaines étapes.")
        return
      }
      router.push("/provider/dashboard")
    } catch (err) {
      setRegError(err instanceof Error ? err.message : "Erreur lors de l'inscription. Réessayez.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#fcfcf9] dark:bg-zinc-950">
      {/* Hero */}
      <div className="bg-amber-100 px-5 py-3 text-center text-sm text-amber-950">Comptes sécurisés par e-mail et mot de passe. Toute inscription prestataire est soumise à validation.</div>
      <div className="relative overflow-hidden bg-zinc-900 py-12 text-white dark:bg-zinc-800 sm:py-16">
        <div className="absolute inset-0 -z-0 opacity-20">
          <img src="/images/band-1.jpg" alt="" className="h-full w-full object-cover" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold backdrop-blur">
              <Briefcase className="h-3.5 w-3.5" /> Espace Partenaires & Prestataires RDC
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Développez votre activité avec{" "}
              <span className="bg-gradient-to-r from-amber-300 to-red-300 bg-clip-text text-transparent">
                Smart Booking
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">
              Inscrivez votre établissement, soumettez vos prestations à modération, gérez vos réservations et renseignez vos coordonnées de retrait Mobile Money.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-3 text-left sm:grid-cols-3">
              {[
                {
                  icon: CalendarCheck,
                  title: "Des réservations 7j/7",
                  desc: "Votre vitrine visible par les familles et organisateurs de mariages, dots et réceptions.",
                },
                {
                  icon: Wallet,
                  title: "Suivi des paiements",
                  desc: "Indiquez vos coordonnées Mobile Money pour les retraits. Les réservations restent en attente tant que le paiement n'est pas vérifié."
                },
                {
                  icon: ShieldCheck,
                  title: "Validation & Confiance",
                  desc: "Validation par nos modérateurs pour certifier le sérieux de chaque professionnel.",
                },
              ].map((benefit) => (
                <div key={benefit.title} className="rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-red-500">
                    <benefit.icon className="h-4 w-4" />
                  </div>
                  <div className="mt-3 text-sm font-semibold">{benefit.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-white/60">{benefit.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interface Inscription / Connexion */}
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Onglets */}
        <div className="mx-auto mb-8 grid w-full max-w-xl grid-cols-2 gap-1 rounded-2xl border border-zinc-200 bg-white p-1 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:rounded-full">
          <button
            type="button"
            aria-pressed={activeTab === "register"}
            onClick={() => setActiveTab("register")}
            className={`flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition-all sm:gap-2 sm:rounded-full sm:px-4 sm:py-2.5 sm:text-sm ${
              activeTab === "register"
                ? "bg-zinc-900 text-white shadow-md dark:bg-white dark:text-black"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            <UserPlus className="h-4 w-4 shrink-0" />
            <span className="sm:hidden">Inscription</span>
            <span className="hidden sm:inline">1. S&apos;inscrire comme prestataire</span>
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "login"}
            onClick={() => setActiveTab("login")}
            className={`flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition-all sm:gap-2 sm:rounded-full sm:px-4 sm:py-2.5 sm:text-sm ${
              activeTab === "login"
                ? "bg-zinc-900 text-white shadow-md dark:bg-white dark:text-black"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            <LogIn className="h-4 w-4 shrink-0" />
            <span className="sm:hidden">Connexion</span>
            <span className="hidden sm:inline">2. Se connecter</span>
          </button>
        </div>

        {/* TAB 1 : INSCRIPTION PRESTATAIRE */}
        {activeTab === "register" && (
          <div className="rounded-[32px] border border-zinc-200 bg-white p-6 sm:p-10 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-center max-w-lg mx-auto mb-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                📝 Inscription Gratuite
              </div>
              <h2 className="mt-3 text-2xl font-bold tracking-tight">Créer mon compte prestataire</h2>
              <p className="mt-1 text-xs text-zinc-500">
                Remplissez ce formulaire pour créer votre espace professionnel. Vous pourrez dès à présent créer vos prestations, faire vos affiches et communiquer avec l&apos;administrateur.
              </p>
            </div>

            {regError && (
              <div className="mb-6 flex items-center gap-2 rounded-2xl bg-red-50 p-4 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{regError}</span>
              </div>
            )}
            {regNotice && <p role="status" className="mb-6 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">{regNotice}</p>}

            <form onSubmit={(e) => void handleRegister(e)} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Nom de l&apos;entreprise / Établissement *
                  </label>
                  <div className="relative">
                    <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex : Safari Palace, Déco Prestige Goma…"
                      className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-xs font-medium focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Nom complet du responsable *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="Ex : Trésor Mutombo"
                      className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-xs font-medium focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Téléphone d&apos;appel *
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+243 8xx xxx xxx"
                      type="tel"
                      className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-xs font-medium focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Numéro WhatsApp Pro
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                    <input
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="+243 8xx xxx xxx"
                      type="tel"
                      className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-xs font-medium focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Adresse e-mail du compte *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="contact@monentreprise.cd"
                      type="email"
                      autoComplete="email"
                      required
                      className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-xs font-medium focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Mot de passe (8 caractères minimum) *
                  </label>
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type="password"
                    minLength={8}
                    autoComplete="new-password"
                    required
                    className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs font-medium focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Ville principale *
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs font-medium focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                  >
                    {cities.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name} ({c.province})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Commune / Quartier *
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Ex : Gombe, Himbi, Golf…"
                      className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-xs font-medium focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Activité principale *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs font-medium focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                  >
                    {categories.filter((c) => c.id !== "all").map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Années d&apos;expérience
                  </label>
                  <input
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    placeholder="Ex : 5 ans d'expérience"
                    className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-2.5 px-4 text-xs font-medium focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    N° RCCM ou Id. Nationale (Optionnel)
                  </label>
                  <input
                    value={rccm}
                    onChange={(e) => setRccm(e.target.value)}
                    placeholder="Ex : CD/KIN/RCCM/22-B-0987"
                    className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-2.5 px-4 text-xs font-medium focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                  />
                </div>
              </div>

              {/* Coordonnées de retrait Mobile Money */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300 text-xs">
                  <Wallet className="h-4 w-4" /> Coordonnées Mobile Money pour les retraits *
                </div>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                  Ces coordonnées servent uniquement aux demandes de retrait et restent privées. Aucun paiement client n&apos;est encaissé ou vérifié automatiquement par la plateforme.
                </p>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Mode de paiement *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {paymentMethods.map((pm) => (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setPayoutMethod(pm.name)}
                          className={`rounded-xl border px-2 py-2.5 text-center text-[11px] font-bold transition-all ${
                            payoutMethod === pm.name
                              ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                              : "border-zinc-200 bg-white hover:border-emerald-300 dark:border-zinc-700 dark:bg-zinc-800"
                          }`}
                        >
                          {pm.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Numéro Mobile Money *
                    </label>
                    <div className="relative">
                      <Smartphone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
                      <input
                        value={payoutNumber}
                        onChange={(e) => setPayoutNumber(e.target.value)}
                        placeholder={
                          paymentMethods.find((p) => p.name === payoutMethod)?.hint ?? "+243 8xx xxx xxx"
                        }
                        type="tel"
                        className="w-full rounded-2xl border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-xs font-medium focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Présentation de votre activité & services
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  placeholder="Décrivez vos points forts, capacité d'accueil, matériel, formules de mariage ou de cérémonie…"
                  className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 p-3 text-xs font-medium focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                />
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 text-xs dark:border-amber-900/40 dark:bg-amber-950/20">
                <div className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
                  <ShieldCheck className="h-4 w-4" /> Processus de vérification administrative :
                </div>
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                  Votre dossier sera transmis aux administrateurs Smart Booking RDC pour validation de conformité. Vos nouvelles prestations publiées passeront également par l&apos;approbation admin avant mise en vitrine.
                </p>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={submitting}
                className="w-full gap-2 bg-gradient-to-r from-amber-500 to-red-500 hover:from-amber-600 hover:to-red-600 font-bold disabled:opacity-60"
              >
                <Check className="h-4 w-4 shrink-0" />
                {submitting ? (
                  "Inscription en cours…"
                ) : (
                  <>
                    <span className="sm:hidden">Valider mon inscription</span>
                    <span className="hidden sm:inline">Valider mon inscription &amp; accéder à mon espace</span>
                  </>
                )}
              </Button>
            </form>
          </div>
        )}

        {/* La sélection par nom ne constitue pas une authentification. */}
        {activeTab === "login" && (
          <div className="mx-auto max-w-lg space-y-4 text-center">
            <h2 className="text-2xl font-bold">Connexion sécurisée</h2>
            <p className="text-sm text-zinc-600">Connectez-vous avec l&apos;adresse e-mail et le mot de passe de votre compte prestataire.</p>
            <Link href="/compte" className="inline-block rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white">Accéder à mon compte</Link>
          </div>
        )}
      </div>
    </div>
  )
}
