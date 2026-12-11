import { useState } from "react"
import { Link, Stack, useLocalSearchParams, useRouter } from "expo-router"
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useMobileAuth } from "@/lib/auth-context"
import { palette, radii } from "@/constants/theme"

export default function SignUpScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ serviceId?: string | string[] }>()
  const serviceId = Array.isArray(params.serviceId) ? params.serviceId[0] : params.serviceId
  const { signUp, isConfigured } = useMobileAuth()
  const [displayName, setDisplayName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmationSent, setConfirmationSent] = useState(false)

  const onSubmit = async () => {
    setError(null)
    setSubmitting(true)
    try {
      const result = await signUp(displayName, email, password)
      if (result.needsConfirmation) {
        setConfirmationSent(true)
        return
      }
      if (serviceId) router.replace({ pathname: "/bookings/new", params: { serviceId } })
      else router.replace("/(tabs)/bookings")
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Inscription impossible.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <Stack.Screen options={{ title: "Créer un compte", headerShown: true }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>✦</Text></View>
        <Text style={styles.eyebrow}>VOTRE PROCHAIN BEAU MOMENT</Text>
        <Text style={styles.title}>Créer un compte client.</Text>
        <Text style={styles.subtitle}>Un compte client vous permet de garder vos événements et vos demandes de réservation au même endroit.</Text>

        {confirmationSent ? (
          <View style={styles.confirmationCard}>
            <Text style={styles.confirmationIcon}>✉</Text>
            <Text style={styles.confirmationTitle}>Vérifiez votre boîte e-mail.</Text>
            <Text style={styles.confirmationText}>Si l’adresse peut être inscrite, un lien de confirmation vous sera envoyé. Après confirmation, revenez dans l’application pour vous connecter.</Text>
            <Pressable onPress={() => router.replace(serviceId ? { pathname: "/auth/sign-in", params: { serviceId } } : "/auth/sign-in")} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Aller à la connexion</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {!isConfigured ? <Text style={styles.warning}>La configuration Supabase publique manque dans l’environnement Expo.</Text> : null}
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            <Text style={styles.label}>Nom complet</Text>
            <TextInput value={displayName} onChangeText={setDisplayName} autoComplete="name" placeholder="Votre nom" placeholderTextColor={palette.subtle} style={styles.input} accessibilityLabel="Nom complet" />
            <Text style={styles.label}>Adresse e-mail</Text>
            <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="vous@exemple.com" placeholderTextColor={palette.subtle} style={styles.input} accessibilityLabel="Adresse e-mail" />
            <Text style={styles.label}>Mot de passe</Text>
            <TextInput value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete="new-password" secureTextEntry placeholder="8 caractères minimum" placeholderTextColor={palette.subtle} style={styles.input} accessibilityLabel="Mot de passe" />
            <Text style={styles.passwordNote}>Le mot de passe doit contenir au moins 8 caractères.</Text>
            <Pressable
              accessibilityRole="button"
              disabled={!isConfigured || submitting || displayName.trim().length < 2 || !email.trim() || password.length < 8}
              onPress={() => void onSubmit()}
              style={({ pressed }) => [styles.primaryButton, (!isConfigured || submitting || displayName.trim().length < 2 || !email.trim() || password.length < 8) && styles.disabledButton, pressed && styles.pressed]}
            >
              {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Créer mon compte</Text>}
            </Pressable>
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Vous avez déjà un compte ?</Text>
              <Link href={serviceId ? { pathname: "/auth/sign-in", params: { serviceId } } : "/auth/sign-in"} style={styles.link}>Se connecter</Link>
            </View>
          </>
        )}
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
  title: { marginTop: 8, color: palette.ink, fontFamily: "Georgia", fontSize: 32, fontWeight: "700", lineHeight: 39 },
  subtitle: { maxWidth: 360, marginTop: 8, color: palette.muted, fontSize: 14, lineHeight: 22 },
  warning: { marginTop: 18, borderRadius: radii.small, backgroundColor: palette.goldSoft, padding: 12, color: palette.forest, fontSize: 12, lineHeight: 18 },
  error: { marginTop: 15, borderRadius: radii.small, backgroundColor: palette.errorSoft, padding: 12, color: palette.error, fontSize: 12, lineHeight: 18 },
  label: { marginTop: 16, marginBottom: 7, color: palette.ink, fontSize: 12, fontWeight: "800" },
  input: { minHeight: 52, borderRadius: radii.medium, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, paddingHorizontal: 15, color: palette.ink, fontSize: 14 },
  passwordNote: { marginTop: 6, color: palette.subtle, fontSize: 10 },
  primaryButton: { minHeight: 52, alignItems: "center", justifyContent: "center", marginTop: 22, borderRadius: radii.pill, backgroundColor: palette.forest, paddingHorizontal: 18 },
  disabledButton: { opacity: 0.48 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  footerRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 5, marginTop: 21 },
  footerText: { color: palette.muted, fontSize: 12 },
  link: { color: palette.forest, fontSize: 12, fontWeight: "800" },
  confirmationCard: { marginTop: 24, borderRadius: radii.large, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, padding: 20 },
  confirmationIcon: { color: palette.sage, fontSize: 30 },
  confirmationTitle: { marginTop: 10, color: palette.ink, fontSize: 17, fontWeight: "800" },
  confirmationText: { marginTop: 8, color: palette.muted, fontSize: 13, lineHeight: 21 },
  pressed: { opacity: 0.8 },
})
