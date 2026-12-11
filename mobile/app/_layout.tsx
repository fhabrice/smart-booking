import "react-native-reanimated"
import { Stack } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { MobileAuthProvider } from "@/lib/auth-context"
import { palette } from "@/constants/theme"

export default function RootLayout() {
  return (
    <MobileAuthProvider>
      <>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: palette.background },
            headerTintColor: palette.forest,
            headerTitleStyle: { color: palette.ink, fontWeight: "700" },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: palette.background },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="services/[id]"
            options={{ title: "Prestation", headerBackTitle: "Retour" }}
          />
          <Stack.Screen name="bookings/new" options={{ title: "Nouvelle réservation" }} />
          <Stack.Screen name="auth/sign-in" options={{ title: "Connexion" }} />
          <Stack.Screen name="auth/sign-up" options={{ title: "Créer un compte" }} />
          <Stack.Screen name="auth/forgot-password" options={{ title: "Mot de passe oublié" }} />
          <Stack.Screen name="auth/reset-password" options={{ title: "Nouveau mot de passe" }} />
          <Stack.Screen name="auth/callback" options={{ title: "Vérification" }} />
          <Stack.Screen name="+not-found" options={{ title: "Page introuvable" }} />
        </Stack>
      </>
    </MobileAuthProvider>
  )
}
