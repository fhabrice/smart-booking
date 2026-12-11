import { useState } from "react"
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { Link, Stack, useRouter } from "expo-router"
import { SymbolView } from "expo-symbols"
import { useMobileAuth } from "@/lib/auth-context"
import { isWebsiteConfigured } from "@/lib/api"
import { openWebsitePath } from "@/lib/navigation"
import { palette, radii } from "@/constants/theme"

function providerStatusLabel(status: "pending" | "approved" | "suspended") {
  if (status === "approved") return "Compte approuvé"
  if (status === "suspended") return "Compte suspendu"
  return "En attente de validation"
}

export default function ProfileScreen() {
  const router = useRouter()
  const { session, user, loading, error, isConfigured, signOut, refresh } = useMobileAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState<string | null>(null)

  const logout = async () => {
    setSigningOut(true)
    setSignOutError(null)
    try {
      await signOut()
    } catch (cause) {
      setSignOutError(cause instanceof Error ? cause.message : "Déconnexion impossible. Réessayez.")
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <Stack.Screen options={{ title: "Mon compte", headerShown: false }} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topLine}>
          <View style={styles.topIcon}>
            <SymbolView name={{ ios: "person.crop.circle", android: "account_circle", web: "account_circle" }} tintColor={palette.forest} size={23} />
          </View>
          <Text style={styles.topCaption}>ESPACE PERSONNEL</Text>
        </View>

        <Text style={styles.title}>Votre compte</Text>
        <Text style={styles.subtitle}>Gérez votre connexion et retrouvez vos réservations Smart Booking.</Text>

        {loading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={palette.forest} />
            <Text style={styles.loadingText}>Vérification de votre session…</Text>
          </View>
        ) : user ? (
          <>
            <View style={styles.accountCard}>
              <View style={styles.accountAvatar}><Text style={styles.accountAvatarText}>{(user.displayName || user.email || "S").trim().charAt(0).toUpperCase()}</Text></View>
              <Text style={styles.accountEyebrow}>{user.role === "customer" ? "COMPTE CLIENT" : "COMPTE PRESTATAIRE"}</Text>
              <Text style={styles.accountName}>{user.displayName || user.email || "Compte Smart Booking"}</Text>
              {user.email ? <Text style={styles.accountEmail}>{user.email}</Text> : null}

              {user.role === "provider" && user.provider ? (
                <View style={styles.providerCard}>
                  <Text style={styles.providerName}>{user.provider.name}</Text>
                  <Text style={styles.providerStatus}>{providerStatusLabel(user.provider.status)}</Text>
                  {user.provider.status === "suspended" ? <Text style={styles.providerNote}>Pour toute question concernant votre compte, contactez l’équipe Smart Booking.</Text> : null}
                </View>
              ) : null}

              {user.role === "customer" ? (
                <Pressable onPress={() => router.push("/(tabs)/bookings")} style={styles.primaryButton}>
                  <Text style={styles.primaryButtonText}>Voir mes réservations</Text>
                  <Text style={styles.buttonArrow}>→</Text>
                </Pressable>
              ) : (
                <Pressable
                  disabled={!isWebsiteConfigured}
                  onPress={() => void openWebsitePath("/provider/dashboard")}
                  style={({ pressed }) => [styles.primaryButton, !isWebsiteConfigured && styles.disabledButton, pressed && isWebsiteConfigured && styles.pressed]}
                >
                  <Text style={styles.primaryButtonText}>{isWebsiteConfigured ? "Ouvrir l’espace prestataire" : "Adresse du site à configurer"}</Text>
                  {isWebsiteConfigured ? <Text style={styles.buttonArrow}>↗</Text> : null}
                </Pressable>
              )}
            </View>

            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            {signOutError ? <Text accessibilityRole="alert" style={styles.error}>{signOutError}</Text> : null}
            <Pressable accessibilityRole="button" disabled={signingOut} onPress={() => void logout()} style={({ pressed }) => [styles.signOutButton, signingOut && styles.disabledButton, pressed && styles.pressed]}>
              {signingOut ? <ActivityIndicator color={palette.forest} /> : <Text style={styles.signOutText}>Se déconnecter</Text>}
            </Pressable>
          </>
        ) : (
          <View style={styles.guestCard}>
            <View style={styles.guestIcon}><Text style={styles.guestIconText}>✦</Text></View>
            <Text style={styles.guestTitle}>{session ? "Profil à vérifier" : "Connectez-vous à votre compte"}</Text>
            <Text style={styles.guestBody}>{error ?? (isConfigured ? "Connectez-vous pour consulter vos demandes et finaliser vos réservations." : "L’authentification Supabase n’est pas configurée dans cette compilation.")}</Text>
            {!isConfigured ? <Text style={styles.configNote}>La connexion native requiert l’URL Supabase et une clé publishable configurées dans les variables Expo.</Text> : null}
            {session ? (
              <>
                <Pressable onPress={() => void refresh()} style={styles.primaryButton}>
                  <Text style={styles.primaryButtonText}>Réessayer la vérification</Text>
                </Pressable>
                <Pressable accessibilityRole="button" disabled={signingOut} onPress={() => void logout()} style={[styles.signOutButton, signingOut && styles.disabledButton]}>
                  {signingOut ? <ActivityIndicator color={palette.forest} /> : <Text style={styles.signOutText}>Se déconnecter</Text>}
                </Pressable>
                {signOutError ? <Text accessibilityRole="alert" style={styles.error}>{signOutError}</Text> : null}
              </>
            ) : (
              <>
                <Link href="/auth/sign-in" asChild>
                  <Pressable style={styles.primaryButton}>
                    <Text style={styles.primaryButtonText}>Se connecter</Text>
                    <Text style={styles.buttonArrow}>→</Text>
                  </Pressable>
                </Link>
                <Link href="/auth/sign-up" asChild>
                  <Pressable style={styles.secondaryButton}>
                    <Text style={styles.secondaryButtonText}>Créer un compte client</Text>
                  </Pressable>
                </Link>
              </>
            )}
            {isWebsiteConfigured ? (
              <Pressable onPress={() => void openWebsitePath("/compte")} style={styles.webLink}>
                <Text style={styles.webLinkText}>Ou ouvrir votre compte sur le site ↗</Text>
              </Pressable>
            ) : null}
            <Text style={styles.footnote}>Les inscriptions créées ici sont des comptes clients. Les prestataires se connectent avec le compte existant.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: { padding: 22, paddingBottom: 30 },
  topLine: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 11 },
  topIcon: { width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: palette.goldSoft },
  topCaption: { color: palette.sage, fontSize: 10, fontWeight: "800", letterSpacing: 1.3 },
  title: { marginTop: 21, color: palette.ink, fontFamily: "Georgia", fontSize: 34, fontWeight: "700", letterSpacing: -0.5 },
  subtitle: { maxWidth: 330, marginTop: 9, color: palette.muted, fontSize: 14, lineHeight: 22 },
  loadingCard: { minHeight: 110, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 23, borderRadius: radii.large, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  loadingText: { color: palette.muted, fontSize: 12 },
  accountCard: { alignItems: "center", marginTop: 23, borderRadius: radii.large, backgroundColor: palette.forest, padding: 22 },
  accountAvatar: { width: 66, height: 66, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: palette.gold },
  accountAvatarText: { color: palette.forest, fontFamily: "Georgia", fontSize: 27, fontWeight: "700" },
  accountEyebrow: { marginTop: 16, color: palette.gold, fontSize: 9, fontWeight: "800", letterSpacing: 1.3 },
  accountName: { marginTop: 7, color: "#FFFFFF", fontFamily: "Georgia", fontSize: 23, fontWeight: "700", textAlign: "center" },
  accountEmail: { marginTop: 5, color: "rgba(255,255,255,0.7)", fontSize: 11 },
  providerCard: { width: "100%", marginTop: 17, borderRadius: radii.medium, backgroundColor: "rgba(255,255,255,0.1)", padding: 13 },
  providerName: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  providerStatus: { marginTop: 4, color: palette.gold, fontSize: 10, fontWeight: "700" },
  providerNote: { marginTop: 7, color: "rgba(255,255,255,0.65)", fontSize: 10, lineHeight: 15 },
  primaryButton: { minHeight: 49, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 20, borderRadius: radii.pill, backgroundColor: palette.gold, paddingHorizontal: 18 },
  primaryButtonText: { color: palette.forest, fontSize: 12, fontWeight: "800" },
  buttonArrow: { color: palette.forest, fontSize: 17, fontWeight: "800" },
  disabledButton: { opacity: 0.5 },
  signOutButton: { minHeight: 49, alignItems: "center", justifyContent: "center", marginTop: 13, borderRadius: radii.pill, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  signOutText: { color: palette.ink, fontSize: 12, fontWeight: "800" },
  guestCard: { marginTop: 23, borderRadius: radii.large, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, padding: 20 },
  guestIcon: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 16, backgroundColor: palette.forest },
  guestIconText: { color: palette.gold, fontSize: 27 },
  guestTitle: { marginTop: 14, color: palette.ink, fontFamily: "Georgia", fontSize: 22, fontWeight: "700" },
  guestBody: { marginTop: 7, color: palette.muted, fontSize: 12, lineHeight: 19 },
  configNote: { marginTop: 9, color: palette.error, fontSize: 10, lineHeight: 16 },
  error: { marginTop: 13, borderRadius: radii.small, backgroundColor: palette.errorSoft, padding: 11, color: palette.error, fontSize: 11, lineHeight: 16 },
  secondaryButton: { minHeight: 45, alignItems: "center", justifyContent: "center", marginTop: 9, borderRadius: radii.pill, borderWidth: 1, borderColor: palette.border, paddingHorizontal: 15 },
  secondaryButtonText: { color: palette.forest, fontSize: 12, fontWeight: "800" },
  webLink: { alignSelf: "center", marginTop: 14, padding: 7 },
  webLinkText: { color: palette.muted, fontSize: 10, textDecorationLine: "underline" },
  footnote: { marginTop: 13, color: palette.subtle, fontSize: 9, lineHeight: 14, textAlign: "center" },
  pressed: { opacity: 0.82 },
})
