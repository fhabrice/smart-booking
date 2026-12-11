import { useState } from "react"
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { Stack, useRouter } from "expo-router"
import { useMobileAuth } from "@/lib/auth-context"
import { palette, radii } from "@/constants/theme"

export default function ResetPasswordScreen() {
  const router = useRouter()
  const { session, loading, isConfigured, updatePassword, refresh } = useMobileAuth()
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setError(null)
    if (password.length < 8 || password.length > 256) {
      setError("Le nouveau mot de passe doit contenir au moins 8 caractères.")
      return
    }
    if (password !== confirmation) {
      setError("Les deux mots de passe ne correspondent pas.")
      return
    }

    setSubmitting(true)
    try {
      await updatePassword(password)
      const account = await refresh()
      router.replace(account?.role === "provider" ? "/(tabs)/profile" : "/(tabs)/bookings")
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Le mot de passe n’a pas pu être modifié.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <Stack.Screen options={{ title: "Nouveau mot de passe", headerShown: true }} />
      {loading ? (
        <View style={styles.centerState}><ActivityIndicator color={palette.forest} /><Text style={styles.centerText}>Vérification de votre session…</Text></View>
      ) : !session ? (
        <View style={styles.centerState}>
          <View style={styles.icon}><Text style={styles.iconText}>!</Text></View>
          <Text style={styles.title}>Lien expiré ou invalide</Text>
          <Text style={styles.body}>Demandez un nouveau lien de réinitialisation puis ouvrez-le sur cet appareil.</Text>
          <Pressable onPress={() => router.replace("/auth/forgot-password")} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Demander un nouveau lien</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.icon}><Text style={styles.iconText}>✦</Text></View>
          <Text style={styles.eyebrow}>SÉCURITÉ DU COMPTE</Text>
          <Text style={styles.title}>Choisissez un nouveau mot de passe.</Text>
          <Text style={styles.body}>Le mot de passe doit contenir entre 8 et 256 caractères.</Text>
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <Text style={styles.label}>Nouveau mot de passe</Text>
          <TextInput value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete="new-password" secureTextEntry placeholder="8 caractères minimum" placeholderTextColor={palette.subtle} style={styles.input} accessibilityLabel="Nouveau mot de passe" />
          <Text style={styles.label}>Confirmer le mot de passe</Text>
          <TextInput value={confirmation} onChangeText={setConfirmation} autoCapitalize="none" autoComplete="new-password" secureTextEntry placeholder="Répétez le mot de passe" placeholderTextColor={palette.subtle} style={styles.input} accessibilityLabel="Confirmer le mot de passe" onSubmitEditing={() => void submit()} />
          <Pressable accessibilityRole="button" disabled={!isConfigured || submitting || password.length < 8 || confirmation.length < 8} onPress={() => void submit()} style={({ pressed }) => [styles.primaryButton, (!isConfigured || submitting || password.length < 8 || confirmation.length < 8) && styles.disabled, pressed && styles.pressed]}>
            {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Enregistrer le nouveau mot de passe</Text>}
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: { flexGrow: 1, justifyContent: "center", padding: 24, paddingBottom: 32 },
  icon: { width: 50, height: 50, alignItems: "center", justifyContent: "center", borderRadius: 16, backgroundColor: palette.forest },
  iconText: { color: palette.gold, fontSize: 25, fontWeight: "800" },
  eyebrow: { marginTop: 18, color: palette.sage, fontSize: 9, fontWeight: "800", letterSpacing: 1.3 },
  title: { marginTop: 8, color: palette.ink, fontFamily: "Georgia", fontSize: 29, fontWeight: "700", lineHeight: 36 },
  body: { marginTop: 8, color: palette.muted, fontSize: 13, lineHeight: 20 },
  error: { marginTop: 15, borderRadius: radii.small, backgroundColor: palette.errorSoft, padding: 12, color: palette.error, fontSize: 11, lineHeight: 17 },
  label: { marginTop: 17, marginBottom: 7, color: palette.ink, fontSize: 12, fontWeight: "800" },
  input: { minHeight: 51, borderRadius: radii.medium, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, paddingHorizontal: 14, color: palette.ink, fontSize: 13 },
  primaryButton: { minHeight: 50, alignItems: "center", justifyContent: "center", marginTop: 22, borderRadius: radii.pill, backgroundColor: palette.forest, paddingHorizontal: 17 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800", textAlign: "center" },
  disabled: { opacity: 0.48 },
  pressed: { opacity: 0.8 },
  centerState: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  centerText: { marginTop: 12, color: palette.muted, fontSize: 12 },
})
