import { useCallback, useEffect, useState } from "react"
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { Stack, useLocalSearchParams, useRouter } from "expo-router"
import { getPublicService, getServiceImageUrl, getWebsiteUrl, isApiConfigured, type MobileService } from "@/lib/api"
import { useMobileAuth } from "@/lib/auth-context"
import { openWebsitePath } from "@/lib/navigation"
import { categoryIcon, categoryLabel, formatUsd } from "@/lib/format"
import { palette, radii } from "@/constants/theme"

export default function ServiceDetailsScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>()
  const serviceId = Array.isArray(params.id) ? params.id[0] : params.id ?? ""
  const router = useRouter()
  const { user, loading: authLoading, isConfigured: authConfigured } = useMobileAuth()
  const [service, setService] = useState<MobileService | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [imageFailed, setImageFailed] = useState(false)

  const loadService = useCallback(async () => {
    if (!serviceId) {
      setError("Cette prestation est introuvable.")
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const result = await getPublicService(serviceId)
      setService(result)
      setError(null)
      setImageFailed(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "La prestation ne peut pas être chargée.")
      setService(null)
    } finally {
      setLoading(false)
    }
  }, [serviceId])

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => { if (active) void loadService() }, 0)
    return () => { active = false; clearTimeout(timer) }
  }, [loadService])

  const serviceImage = getServiceImageUrl(service?.image)
  const websitePath = serviceId ? `/services/${encodeURIComponent(serviceId)}` : "/"
  const canContinueOnWebsite = Boolean(getWebsiteUrl(websitePath))

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <Stack.Screen options={{ title: service?.name ?? "Prestation", headerBackTitle: "Retour" }} />
      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={palette.forest} size="large" />
          <Text style={styles.stateTitle}>Chargement de la prestation…</Text>
        </View>
      ) : !service ? (
        <View style={styles.centerState}>
          <View style={styles.stateIcon}><Text style={styles.stateIconText}>{isApiConfigured ? "⌁" : "✦"}</Text></View>
          <Text style={styles.stateTitle}>{isApiConfigured ? "Prestation indisponible" : "Catalogue mobile à configurer"}</Text>
          <Text style={styles.stateBody}>{error ?? "Cette prestation ne peut pas être affichée pour le moment."}</Text>
          {isApiConfigured ? (
            <Pressable onPress={() => void loadService()} style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
              <Text style={styles.retryButtonText}>Réessayer</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <View style={styles.imageFrame}>
            {serviceImage && !imageFailed ? (
              <Image
                source={{ uri: serviceImage }}
                resizeMode="cover"
                style={styles.image}
                onError={() => setImageFailed(true)}
                accessibilityLabel={service.name}
              />
            ) : (
              <View style={styles.imageFallback}>
                <Text style={styles.fallbackIcon}>{categoryIcon(service.category)}</Text>
                <Text style={styles.fallbackLabel}>SMART BOOKING RDC</Text>
              </View>
            )}
            <View style={styles.imageBadge}>
              <Text style={styles.imageBadgeText}>{categoryLabel(service.category)}</Text>
            </View>
          </View>

          <View style={styles.titleRow}>
            <View style={styles.titleCopy}>
              <Text style={styles.title}>{service.name}</Text>
              <Text style={styles.location}>⌖  {service.city || "RDC"}{service.location ? ` · ${service.location}` : ""}</Text>
            </View>
            <View style={styles.ratingBadge}><Text style={styles.ratingText}>★ {Number(service.rating || 0).toFixed(1)}</Text></View>
          </View>

          <View style={styles.providerCard}>
            <View style={styles.providerAvatar}><Text style={styles.providerAvatarText}>{service.provider?.name?.trim()?.[0]?.toUpperCase() ?? "S"}</Text></View>
            <View style={styles.providerCopy}>
              <Text style={styles.providerLabel}>PROPOSÉ PAR</Text>
              <Text style={styles.providerName}>{service.provider?.name ?? "Prestataire Smart Booking"}</Text>
            </View>
            {service.provider?.verified ? <Text style={styles.verifiedBadge}>✓ Vérifié</Text> : null}
          </View>

          <View style={styles.priceCard}>
            <View>
              <Text style={styles.priceLabel}>À PARTIR DE</Text>
              <View style={styles.priceRow}>
                <Text style={styles.price}>{formatUsd(service.price)}</Text>
                <Text style={styles.priceUnit}>/ {service.priceUnit || "prestation"}</Text>
              </View>
            </View>
            {service.reviews > 0 ? <Text style={styles.reviews}>{service.reviews} avis</Text> : <Text style={styles.reviews}>Nouveau</Text>}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>À propos de cette prestation</Text>
            <Text style={styles.description}>{service.longDescription || service.description || "Contactez le prestataire pour en savoir plus sur cette prestation."}</Text>
          </View>

          {service.features?.length ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Ce qui est inclus</Text>
              <View style={styles.featureList}>
                {service.features.map((feature) => (
                  <View key={feature} style={styles.featureRow}>
                    <Text style={styles.featureCheck}>✓</Text>
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.handoffCard}>
            <Text style={styles.handoffEyebrow}>POURSUIVRE VOTRE RÉSERVATION</Text>
            <Text style={styles.handoffTitle}>Envoyez une demande au prestataire.</Text>
            <Text style={styles.handoffBody}>Choisissez une date et une heure souhaitées. La réservation reste en attente jusqu’à confirmation; aucun paiement n’est encaissé automatiquement.</Text>
            {authLoading ? (
              <View style={styles.authLoadingRow}><ActivityIndicator color={palette.gold} /><Text style={styles.authLoadingText}>Vérification de votre compte…</Text></View>
            ) : user?.role === "customer" ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/bookings/new", params: { serviceId } })}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.primaryButtonText}>Choisir une date et réserver</Text>
                <Text style={styles.buttonArrow}>→</Text>
              </Pressable>
            ) : user?.role === "provider" ? (
              <View style={styles.roleNotice}><Text style={styles.roleNoticeText}>Les demandes de réservation sont réservées aux comptes clients.</Text></View>
            ) : (
              <>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: "/auth/sign-in", params: { serviceId } })}
                  style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
                >
                  <Text style={styles.primaryButtonText}>Se connecter pour réserver</Text>
                  <Text style={styles.buttonArrow}>→</Text>
                </Pressable>
                {!authConfigured ? <Text style={styles.authWarning}>L’authentification Supabase n’est pas configurée pour cette compilation.</Text> : null}
                <Pressable onPress={() => router.push({ pathname: "/auth/sign-up", params: { serviceId } })} style={styles.secondaryLink}>
                  <Text style={styles.secondaryLinkText}>Créer un compte client</Text>
                </Pressable>
              </>
            )}
            {canContinueOnWebsite ? (
              <Pressable onPress={() => void openWebsitePath(websitePath)} style={styles.webLink}>
                <Text style={styles.webLinkText}>Continuer sur le site web ↗</Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 28 },
  imageFrame: { height: 238, overflow: "hidden", borderRadius: radii.large, backgroundColor: palette.surfaceMuted },
  image: { width: "100%", height: "100%" },
  imageFallback: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#E9EBDD" },
  fallbackIcon: { fontSize: 55 },
  fallbackLabel: { color: palette.forest, fontSize: 9, fontWeight: "800", letterSpacing: 1.3 },
  imageBadge: { position: "absolute", left: 12, bottom: 12, borderRadius: radii.pill, backgroundColor: "rgba(38,60,46,0.92)", paddingHorizontal: 12, paddingVertical: 7 },
  imageBadgeText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginTop: 18 },
  titleCopy: { flex: 1 },
  title: { color: palette.ink, fontFamily: "Georgia", fontSize: 27, fontWeight: "700", lineHeight: 34 },
  location: { marginTop: 7, color: palette.muted, fontSize: 12 },
  ratingBadge: { marginTop: 4, borderRadius: radii.pill, backgroundColor: palette.goldSoft, paddingHorizontal: 10, paddingVertical: 7 },
  ratingText: { color: palette.forest, fontSize: 11, fontWeight: "800" },
  providerCard: { minHeight: 70, flexDirection: "row", alignItems: "center", gap: 11, marginTop: 18, borderRadius: radii.medium, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, paddingHorizontal: 13 },
  providerAvatar: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: palette.surfaceMuted },
  providerAvatarText: { color: palette.forest, fontSize: 16, fontWeight: "800" },
  providerCopy: { flex: 1 },
  providerLabel: { color: palette.sage, fontSize: 8, fontWeight: "800", letterSpacing: 1.2 },
  providerName: { marginTop: 3, color: palette.ink, fontSize: 13, fontWeight: "700" },
  verifiedBadge: { color: palette.success, fontSize: 10, fontWeight: "800" },
  priceCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12, borderRadius: radii.medium, backgroundColor: palette.surfaceMuted, padding: 15 },
  priceLabel: { color: palette.sage, fontSize: 8, fontWeight: "800", letterSpacing: 1.2 },
  priceRow: { flexDirection: "row", alignItems: "baseline", marginTop: 4 },
  price: { color: palette.forest, fontSize: 22, fontWeight: "800" },
  priceUnit: { marginLeft: 5, color: palette.muted, fontSize: 11 },
  reviews: { color: palette.muted, fontSize: 11 },
  section: { marginTop: 22 },
  sectionTitle: { color: palette.ink, fontSize: 16, fontWeight: "800" },
  description: { marginTop: 9, color: palette.muted, fontSize: 13, lineHeight: 22 },
  featureList: { marginTop: 8 },
  featureRow: { flexDirection: "row", alignItems: "flex-start", gap: 9, paddingVertical: 7 },
  featureCheck: { color: palette.sage, fontSize: 15, fontWeight: "800" },
  featureText: { flex: 1, color: palette.muted, fontSize: 13, lineHeight: 20 },
  handoffCard: { marginTop: 24, borderRadius: radii.large, backgroundColor: palette.forest, padding: 19 },
  handoffEyebrow: { color: palette.gold, fontSize: 9, fontWeight: "800", letterSpacing: 1.3 },
  handoffTitle: { marginTop: 8, color: "#FFFFFF", fontFamily: "Georgia", fontSize: 22, fontWeight: "700" },
  handoffBody: { marginTop: 7, color: "rgba(255,255,255,0.7)", fontSize: 12, lineHeight: 19 },
  primaryButton: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 15, borderRadius: radii.pill, backgroundColor: palette.gold, paddingHorizontal: 16 },
  disabledButton: { backgroundColor: "#9AA397" },
  primaryButtonText: { color: palette.forest, fontSize: 12, fontWeight: "800" },
  buttonArrow: { color: palette.forest, fontSize: 17, fontWeight: "800" },
  authLoadingRow: { flexDirection: "row", alignItems: "center", gap: 9, marginTop: 16 },
  authLoadingText: { color: "rgba(255,255,255,0.72)", fontSize: 11 },
  roleNotice: { marginTop: 15, borderRadius: radii.medium, backgroundColor: "rgba(255,255,255,0.1)", padding: 12 },
  roleNoticeText: { color: "rgba(255,255,255,0.82)", fontSize: 11, lineHeight: 17 },
  authWarning: { marginTop: 10, color: "#F1DDB9", fontSize: 10, lineHeight: 15 },
  secondaryLink: { alignSelf: "center", marginTop: 9, padding: 8 },
  secondaryLinkText: { color: "rgba(255,255,255,0.8)", fontSize: 11, fontWeight: "700", textDecorationLine: "underline" },
  webLink: { alignSelf: "center", marginTop: 12, padding: 7 },
  webLinkText: { color: "rgba(255,255,255,0.66)", fontSize: 10, textDecorationLine: "underline" },
  centerState: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  stateIcon: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: palette.surfaceMuted },
  stateIconText: { color: palette.forest, fontSize: 25 },
  stateTitle: { marginTop: 14, color: palette.ink, fontSize: 16, fontWeight: "800", textAlign: "center" },
  stateBody: { maxWidth: 320, marginTop: 7, color: palette.muted, fontSize: 12, lineHeight: 19, textAlign: "center" },
  retryButton: { marginTop: 16, borderRadius: radii.pill, backgroundColor: palette.forest, paddingHorizontal: 19, paddingVertical: 11 },
  retryButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  pressed: { opacity: 0.8 },
})
