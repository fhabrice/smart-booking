import { Link, Stack } from "expo-router"
import { StyleSheet, Text, View } from "react-native"
import { palette, radii } from "@/constants/theme"

export default function NotFoundScreen() {
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: "Page introuvable" }} />
      <Text style={styles.icon}>✦</Text>
      <Text style={styles.title}>Cette page n’existe pas.</Text>
      <Text style={styles.body}>Revenez au catalogue pour découvrir les prestations disponibles.</Text>
      <Link href="/" style={styles.link}>Retour à l’accueil</Link>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    backgroundColor: palette.background,
  },
  icon: {
    color: palette.gold,
    fontSize: 44,
  },
  title: {
    marginTop: 16,
    color: palette.ink,
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
  },
  body: {
    maxWidth: 300,
    marginTop: 10,
    color: palette.muted,
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
  },
  link: {
    overflow: "hidden",
    marginTop: 22,
    borderRadius: radii.pill,
    backgroundColor: palette.forest,
    paddingHorizontal: 20,
    paddingVertical: 13,
    color: "#FFFFFF",
    fontWeight: "700",
  },
})
