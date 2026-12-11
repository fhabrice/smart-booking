import { useCallback, useEffect, useRef, useState } from "react"
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native"
import { Stack, useRouter } from "expo-router"
import * as Linking from "expo-linking"
import { useMobileAuth } from "@/lib/auth-context"
import { mobileSupabase } from "@/lib/supabase"
import { palette, radii } from "@/constants/theme"

function paramsFor(url: string) {
  const parsed = new URL(url)
  const values = new URLSearchParams(parsed.search)
  const fragment = new URLSearchParams(parsed.hash.replace(/^#/, ""))
  fragment.forEach((value, key) => values.set(key, value))
  return values
}

export default function AuthCallbackScreen() {
  const router = useRouter()
  const { refresh } = useMobileAuth()
  const [message, setMessage] = useState("Vérification du lien sécurisé…")
  const [error, setError] = useState<string | null>(null)
  const processedUrls = useRef(new Set<string>())

  const handleUrl = useCallback(async (url: string | null) => {
    if (!url || processedUrls.current.has(url)) return
    processedUrls.current.add(url)
    setError(null)
    setMessage("Vérification du lien sécurisé…")

    if (!mobileSupabase) {
      setError("L’authentification mobile n’est pas configurée sur cet appareil.")
      return
    }

    try {
      const params = paramsFor(url)
      const authError = params.get("error_description") ?? params.get("error")
      if (authError) {
        setError("Ce lien est invalide ou a expiré. Demandez un nouveau lien puis réessayez.")
        return
      }

      const type = params.get("type") ?? ""
      const code = params.get("code")
      const tokenHash = params.get("token_hash")
      const accessToken = params.get("access_token")
      const refreshToken = params.get("refresh_token")

      if (code) {
        const { error: exchangeError } = await mobileSupabase.auth.exchangeCodeForSession(code)
        if (exchangeError) throw exchangeError
      } else if (tokenHash && type) {
        const { error: verifyError } = await mobileSupabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as "signup" | "invite" | "recovery" | "email",
        })
        if (verifyError) throw verifyError
      } else if (accessToken && refreshToken) {
        const { error: sessionError } = await mobileSupabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        if (sessionError) throw sessionError
      } else {
        throw new Error("Lien de confirmation incomplet.")
      }

      if (type === "recovery") {
        await refresh()
        setMessage("Lien vérifié. Choisissez un nouveau mot de passe.")
        router.replace("/auth/reset-password")
        return
      }

      setMessage("Confirmation terminée. Vérification de votre compte…")
      const user = await refresh()
      if (!user) {
        setError("Votre adresse est confirmée, mais le profil Smart Booking n’a pas pu être vérifié par l’API. Réessayez depuis l’application.")
        return
      }
      router.replace(user.role === "provider" ? "/(tabs)/profile" : "/(tabs)/bookings")
    } catch {
      setError("Ce lien est invalide ou a expiré. Demandez un nouveau lien puis réessayez.")
    }
  }, [refresh, router])

  useEffect(() => {
    let active = true
    const subscription = Linking.addEventListener("url", ({ url }) => {
      if (active) void handleUrl(url)
    })
    void Linking.getInitialURL().then((url) => {
      if (active) void handleUrl(url)
    }).catch(() => {
      if (active) setError("Le lien de confirmation n’a pas pu être lu.")
    })

    return () => {
      active = false
      subscription.remove()
    }
  }, [handleUrl])

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: "Vérification", headerShown: true }} />
      {error ? (
        <>
          <View style={styles.icon}><Text style={styles.iconText}>!</Text></View>
          <Text style={styles.title}>Lien non valide</Text>
          <Text accessibilityRole="alert" style={styles.body}>{error}</Text>
          <Pressable onPress={() => router.replace("/auth/sign-in")} style={styles.button}>
            <Text style={styles.buttonText}>Retour à la connexion</Text>
          </Pressable>
        </>
      ) : (
        <>
          <ActivityIndicator color={palette.forest} size="large" />
          <Text style={styles.title}>Confirmation en cours</Text>
          <Text style={styles.body}>{message}</Text>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: palette.background, padding: 28 },
  icon: { width: 50, height: 50, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: palette.errorSoft },
  iconText: { color: palette.error, fontSize: 24, fontWeight: "800" },
  title: { marginTop: 16, color: palette.ink, fontFamily: "Georgia", fontSize: 23, fontWeight: "700", textAlign: "center" },
  body: { maxWidth: 330, marginTop: 8, color: palette.muted, fontSize: 12, lineHeight: 19, textAlign: "center" },
  button: { minHeight: 47, alignItems: "center", justifyContent: "center", marginTop: 19, borderRadius: radii.pill, backgroundColor: palette.forest, paddingHorizontal: 18 },
  buttonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
})
