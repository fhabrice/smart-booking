import { useState } from "react"
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { Link, Stack, useRouter } from "expo-router"
import { useMobileAuth } from "@/lib/auth-context"
import { palette, radii } from "@/constants/theme"

export default function ForgotPasswordScreen() {
  const router = useRouter()
  const { requestPasswordReset, isConfigured } = useMobileAuth()
  const [email, setEmail] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const submit = async () => {
    setError(null)
    setSubmitting(true)
    try {
      await requestPasswordReset(email)
      setSent(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "La demande n’a pas pu être envoyée.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <Stack.Screen options={{ title: "Mot de passe oublié", headerShown: true }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.icon}><Text style={styles.iconText}>✉</Text></View>
        <Text style={styles.eyebrow}>RÉCUPÉRATION DU COMPTE</Text>
        <Text style={styles.title}>{sent ? "Vérifiez votre boîte e-mail." : "Réinitialiser le mot de passe."}</Text>
        <Text style={styles.body}>
          {sent
            ? "Si un compte existe pour cette adresse, un lien sécurisé de réinitialisation a été envoyé. Ouvrez-le sur cet appareil."
            : "Saisissez l’adresse e-mail associée à votre compte. Nous vous enverrons un lien sécurisé si le compte peut être récupéré."}
        </Text>
        {!sent ? (
          <>
            {!isConfigured ? <Text style={styles.warning}>L’authentification Supabase n’est pas configurée dans cette compilation.</Text> : null}
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            <Text style={styles.label}>Adresse e-mail</Text>
            <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="vous@exemple.com" placeholderTextColor={palette.subtle} style={styles.input} accessibilityLabel="Adresse e-mail" onSubmitEditing={() => void submit()} />
            <Pressable accessibilityRole="button" disabled={!isConfigured || submitting || !email.trim()} onPress={() => void submit()} style={({ pressed }) => [styles.primaryButton, (!isConfigured || submitting || !email.trim()) && styles.disabled, pressed && styles.pressed]}>
              {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Envoyer le lien</Text>}
            </Pressable>
          </>
        ) : (
          <Pressable onPress={() => router.replace("/auth/sign-in")} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Retour à la connexion</Text>
          </Pressable>
        )}
        {!sent ? <Link href="/auth/sign-in" style={styles.link}>Retour à la connexion</Link> : null}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: { flexGrow: 1, justifyContent: "center", padding: 24, paddingBottom: 32 },
  icon: { width: 52, height: 52, alignItems: "center", justifyContent: "center", borderRadius: 17, backgroundColor: palette.forest },
  iconText: { color: palette.gold, fontSize: 25 },
  eyebrow: { marginTop: 19, color: palette.sage, fontSize: 9, fontWeight: "800", letterSpacing: 1.3 },
  title: { marginTop: 8, color: palette.ink, fontFamily: "Georgia", fontSize: 29, fontWeight: "700", lineHeight: 36 },
  body: { marginTop: 8, color: palette.muted, fontSize: 13, lineHeight: 21 },
  warning: { marginTop: 18, borderRadius: radii.small, backgroundColor: palette.goldSoft, padding: 11, color: palette.forest, fontSize: 10, lineHeight: 16 },
  error: { marginTop: 14, borderRadius: radii.small, backgroundColor: palette.errorSoft, padding: 11, color: palette.error, fontSize: 10, lineHeight: 16 },
  label: { marginTop: 18, marginBottom: 7, color: palette.ink, fontSize: 12, fontWeight: "800" },
  input: { minHeight: 51, borderRadius: radii.medium, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, paddingHorizontal: 14, color: palette.ink, fontSize: 13 },
  primaryButton: { minHeight: 50, alignItems: "center", justifyContent: "center", marginTop: 21, borderRadius: radii.pill, backgroundColor: palette.forest, paddingHorizontal: 17 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800", textAlign: "center" },
  disabled: { opacity: 0.48 },
  link: { alignSelf: "center", marginTop: 16, padding: 8, color: palette.forest, fontSize: 11, fontWeight: "800", textDecorationLine: "underline" },
  pressed: { opacity: 0.8 },
})
