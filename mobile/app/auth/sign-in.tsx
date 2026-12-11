import { useState } from "react"
import { Link, Stack, useLocalSearchParams, useRouter } from "expo-router"
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useMobileAuth } from "@/lib/auth-context"
import { isWebsiteConfigured } from "@/lib/api"
import { openWebsitePath } from "@/lib/navigation"
import { palette, radii } from "@/constants/theme"

export default function SignInScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ serviceId?: string | string[] }>()
  const serviceId = Array.isArray(params.serviceId) ? params.serviceId[0] : params.serviceId
  const { signIn, isConfigured } = useMobileAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const continueAfterSignIn = (role: "customer" | "provider") => {
    if (role === "provider") {
      router.replace("/(tabs)/profile")
    } else if (serviceId) {
      router.replace({ pathname: "/bookings/new", params: { serviceId } })
    } else {
      router.replace("/(tabs)/bookings")
    }
  }

  const onSubmit = async () => {
    setError(null)
    setSubmitting(true)
    try {
      const account = await signIn(email, password)
      continueAfterSignIn(account.role)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Connexion impossible.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <Stack.Screen options={{ title: "Connexion", headerShown: true }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>✦</Text></View>
        <Text style={styles.eyebrow}>SMART BOOKING RDC</Text>
        <Text style={styles.title}>Bon retour.</Text>
        <Text style={styles.subtitle}>Connectez-vous pour consulter vos réservations et poursuivre l’organisation de votre événement.</Text>

        {!isConfigured ? <Text style={styles.warning}>La configuration Supabase publique manque dans l’environnement Expo.</Text> : null}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}

        <Text style={styles.label}>Adresse e-mail</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          placeholder="vous@exemple.com"
          placeholderTextColor={palette.subtle}
          style={styles.input}
          accessibilityLabel="Adresse e-mail"
        />
        <View style={styles.passwordHeading}>
          <Text style={styles.label}>Mot de passe</Text>
          <Link href="/auth/forgot-password" style={styles.forgotLink}>Mot de passe oublié ?</Link>
        </View>
        <TextInput
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoComplete="current-password"
          secureTextEntry
          placeholder="Votre mot de passe"
          placeholderTextColor={palette.subtle}
          style={styles.input}
          accessibilityLabel="Mot de passe"
          onSubmitEditing={() => void onSubmit()}
        />

        <Pressable
          accessibilityRole="button"
          disabled={!isConfigured || submitting || !email.trim() || !password}
          onPress={() => void onSubmit()}
          style={({ pressed }) => [styles.primaryButton, (!isConfigured || submitting || !email.trim() || !password) && styles.disabledButton, pressed && styles.pressed]}
        >
          {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Se connecter</Text>}
        </Pressable>

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Vous n’avez pas encore de compte ?</Text>
          <Link href={serviceId ? { pathname: "/auth/sign-up", params: { serviceId } } : "/auth/sign-up"} style={styles.link}>Créer un compte</Link>
        </View>
        {isWebsiteConfigured ? (
          <Pressable onPress={() => void openWebsitePath("/compte")} style={styles.webLink}>
            <Text style={styles.webLinkText}>Ou continuer sur le site web</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: { flexGrow: 1, justifyContent: "center", padding: 24, paddingBottom: 32 },
  brandMark: { width: 54, height: 54, alignItems: "center", justifyContent: "center", borderRadius: 18, backgroundColor: palette.forest },
  brandMarkText: { color: palette.gold, fontSize: 32 },
  eyebrow: { marginTop: 20, color: palette.sage, fontSize: 9, fontWeight: "800", letterSpacing: 1.5 },
  title: { marginTop: 8, color: palette.ink, fontFamily: "Georgia", fontSize: 36, fontWeight: "700" },
  subtitle: { maxWidth: 360, marginTop: 8, color: palette.muted, fontSize: 14, lineHeight: 22 },
  warning: { marginTop: 18, borderRadius: radii.small, backgroundColor: palette.goldSoft, padding: 12, color: palette.forest, fontSize: 12, lineHeight: 18 },
  error: { marginTop: 15, borderRadius: radii.small, backgroundColor: palette.errorSoft, padding: 12, color: palette.error, fontSize: 12, lineHeight: 18 },
  passwordHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  label: { marginTop: 18, marginBottom: 7, color: palette.ink, fontSize: 12, fontWeight: "800" },
  forgotLink: { marginTop: 11, color: palette.forest, fontSize: 10, fontWeight: "700", textDecorationLine: "underline" },
  input: { minHeight: 52, borderRadius: radii.medium, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, paddingHorizontal: 15, color: palette.ink, fontSize: 14 },
  primaryButton: { minHeight: 52, alignItems: "center", justifyContent: "center", marginTop: 23, borderRadius: radii.pill, backgroundColor: palette.forest, paddingHorizontal: 18 },
  disabledButton: { opacity: 0.48 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  footerRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 5, marginTop: 21 },
  footerText: { color: palette.muted, fontSize: 12 },
  link: { color: palette.forest, fontSize: 12, fontWeight: "800" },
  webLink: { alignSelf: "center", marginTop: 18, padding: 8 },
  webLinkText: { color: palette.muted, fontSize: 12, textDecorationLine: "underline" },
  pressed: { opacity: 0.8 },
})
