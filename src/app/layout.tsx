import type { Metadata, Viewport } from "next";
import Image from "next/image";
import "./globals.css";
import { BookingProvider } from "@/lib/booking-context";
import { ProviderSpaceProvider } from "@/lib/provider-context";
import { CartProvider } from "@/lib/cart-context";
import { MessagesProvider } from "@/lib/messages-context";
import { AdminProvider } from "@/lib/admin-context";
import { UserAuthProvider } from "@/lib/user-auth-context";
import { Header } from "@/components/header";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { Smartphone } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  applicationName: "FESTIKIVU",
  title: "FESTIKIVU — Réservation de services de cérémonie",
  description:
    "Trouvez des prestataires de cérémonie en RDC, envoyez des demandes de réservation et suivez les acomptes vérifiés manuellement. Les paiements Mobile Money ne sont pas traités automatiquement par la plateforme.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FESTIKIVU",
  },
  icons: {
    apple: [{ url: "/icons/festikivu-apple-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#263C2E",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full w-full min-w-0 flex flex-col bg-[#fcfcf9] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans">
        <AdminProvider>
          <UserAuthProvider>
            <ProviderSpaceProvider>
              <BookingProvider>
                <CartProvider>
                  <MessagesProvider>
                    <Header />
                    <main className="flex-1">{children}</main>
                    <footer className="border-t border-zinc-100 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
                          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 md:justify-start">
                            <Image
                              src="/brand/festikivu-logo.png"
                              alt="FESTIKIVU"
                              width={1817}
                              height={757}
                              sizes="120px"
                              className="h-8 w-auto rounded bg-white object-contain"
                            />
                            <span className="text-xs text-zinc-500">© 2026 — Fait avec ❤️ en RDC 🇨🇩</span>
                          </div>
                          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                            <span className="flex items-center gap-1">
                              <Smartphone className="h-3 w-3" /> M-Pesa · Orange Money · Airtel Money
                            </span>
                            <Link href="/cart" className="hover:text-zinc-900 dark:hover:text-white">
                              Panier & Devis
                            </Link>
                            <Link href="/provider" className="hover:text-zinc-900 dark:hover:text-white">
                              Espace Prestataire
                            </Link>
                            <Link href="/compte" className="hover:text-zinc-900 dark:hover:text-white">
                              Mon compte
                            </Link>
                            <Link href="/admin" className="font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
                              🛡️ Modération Admin
                            </Link>
                          </div>
                        </div>
                        <p className="mt-4 text-center text-[11px] text-zinc-400 md:text-left">
                          Prix affichés en dollars américains (USD) avec équivalent en francs congolais (FC) — taux indicatif 1 USD ≈ 2 850 FC.
                        </p>
                      </div>
                    </footer>
                  </MessagesProvider>
                </CartProvider>
              </BookingProvider>
            </ProviderSpaceProvider>
          </UserAuthProvider>
        </AdminProvider>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
