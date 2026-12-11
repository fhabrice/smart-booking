import { useCallback, useEffect, useState } from "react"
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { Stack, useRouter } from "expo-router"
import { SymbolView } from "expo-symbols"
import { useMobileAuth } from "@/lib/auth-context"
import { cancelMobileBooking, getMyBookings, getServiceImageUrl, isWebsiteConfigured, type MobileBooking } from "@/lib/api"
import { openWebsitePath } from "@/lib/navigation"
import { categoryIcon, formatUsd } from "@/lib/format"
import { palette, radii } from "@/constants/theme"

function statusLabel(status: MobileBooking["status"]) {
  if (status === "confirmed") return "Confirmée"
  if (status === "completed") return "Terminée"
  if (status === "cancelled") return "Annulée"
  return "En attente"
}

function formatBookingDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T12:00:00`)
  if (!Number.isFinite(date.getTime())) return value
  return new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(date)
}

export default function BookingsScreen() {
  const router = useRouter()
  const { session, user, loading: authLoading, error: authError, isConfigured, refresh: refreshAuth } = useMobileAuth()
  const [bookings, setBookings] = useState<MobileBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmingCancellation, setConfirmingCancellation] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState<string | null>(null)

  const accessToken = session?.access_token
  const loadBookings = useCallback(async (asRefresh = false) => {
    if (authLoading) return
    if (!accessToken || !user) {
      setBookings([])
      setError(null)
      setLoading(false)
      setRefreshing(false)
      return
    }

    if (asRefresh) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const items = await getMyBookings(accessToken)
      setBookings(items)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Les réservations ne peuvent pas être chargées.")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [accessToken, authLoading, user])

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => { if (active) void loadBookings() }, 0)
    return () => { active = false; clearTimeout(timer) }
  }, [loadBookings])

  const cancelBooking = async (bookingId: string) => {
    if (!session?.access_token) return
    setCancelling(bookingId)
    setError(null)
    try {
      const updated = await cancelMobileBooking(session.access_token, bookingId)
      setBookings((current) => current.map((booking) => booking.id === updated.id ? updated : booking))
      setConfirmingCancellation(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "L’annulation n’a pas abouti.")
    } finally {
      setCancelling(null)
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <Stack.Screen options={{ title: "Mes réservations", headerShown: false }} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadBookings(true)} tintColor={palette.forest} colors={[palette.forest]} />}
      >
        <View style={styles.topLine}>
          <View style={styles.topIcon}>
            <SymbolView name={{ ios: "calendar", android: "calendar_month", web: "calendar_month" }} tintColor={palette.forest} size={22} />
          </View>
          <Text style={styles.topCaption}>VOTRE ORGANISATION</Text>
        </View>
        <Text style={styles.title}>Mes réservations</Text>
        <Text style={styles.subtitle}>Retrouvez vos demandes, leur statut et les détails de vos événements.</Text>

        {authLoading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator color={palette.forest} />
            <Text style={styles.stateTitle}>Vérification de votre compte…</Text>
          </View>
        ) : !session || !user ? (
          <View style={styles.stateCard}>
            <View style={styles.stateIcon}><Text style={styles.stateIconText}>♙</Text></View>
            <Text style={styles.stateTitle}>{session ? "Profil à vérifier" : isConfigured ? "Connectez-vous pour continuer" : "Authentification à configurer"}</Text>
            <Text style={styles.stateBody}>{authError ?? (isConfigured ? "La connexion est nécessaire pour consulter vos demandes de réservation." : "La configuration Supabase publique manque dans cette compilation mobile.")}</Text>
            {session ? (
              <Pressable onPress={() => void refreshAuth()} style={styles.primaryButton}>
                <Text style={styles.primaryButtonText}>Réessayer la vérification</Text>
              </Pressable>
            ) : isConfigured ? (
              <>
                <Pressable onPress={() => router.push("/auth/sign-in")} style={styles.primaryButton}>
                  <Text style={styles.primaryButtonText}>Se connecter</Text>
                </Pressable>
                <Pressable onPress={() => router.push("/auth/sign-up")} style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>Créer un compte client</Text>
                </Pressable>
              </>
            ) : null}
          </View>
        ) : user.role === "provider" ? (
          <View style={styles.roleCard}>
            <Text style={styles.roleEyebrow}>ESPACE PRESTATAIRE</Text>
            <Text style={styles.roleTitle}>{user.provider?.name ?? user.displayName ?? "Votre activité"}</Text>
            <Text style={styles.roleBody}>Les demandes liées à votre activité sont visibles ci-dessous. Pour confirmer ou gérer une demande, ouvrez votre espace prestataire sécurisé.</Text>
            {isWebsiteConfigured ? (
              <Pressable onPress={() => void openWebsitePath("/provider/bookings")} style={styles.primaryButton}>
                <Text style={styles.primaryButtonText}>Gérer sur le site</Text>
                <Text style={styles.buttonArrow}>↗</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {user && !authLoading ? (
          <>
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            {loading ? (
              <View style={styles.stateCard}>
                <ActivityIndicator color={palette.forest} />
                <Text style={styles.stateTitle}>Chargement des réservations…</Text>
              </View>
            ) : bookings.length > 0 ? (
              <View style={styles.bookingList}>
                {bookings.map((booking) => {
                  const imageUrl = getServiceImageUrl(booking.serviceImage)
                  const isConfirming = confirmingCancellation === booking.id
                  return (
                    <View key={booking.id} style={styles.bookingCard}>
                      <View style={styles.bookingTop}>
                        <View style={styles.bookingImage}>
                          {imageUrl ? <Image source={{ uri: imageUrl }} resizeMode="cover" style={styles.bookingImageContent} /> : <Text style={styles.bookingImageFallback}>{categoryIcon(booking.serviceCategory)}</Text>}
                        </View>
                        <View style={styles.bookingCopy}>
                          <View style={[styles.statusPill, booking.status === "confirmed" && styles.statusConfirmed, booking.status === "cancelled" && styles.statusCancelled, booking.status === "completed" && styles.statusCompleted]}>
                            <Text style={[styles.statusText, booking.status === "confirmed" && styles.statusTextConfirmed, booking.status === "cancelled" && styles.statusTextCancelled, booking.status === "completed" && styles.statusTextCompleted]}>{statusLabel(booking.status)}</Text>
                          </View>
                          <Text numberOfLines={2} style={styles.bookingName}>{booking.serviceName}</Text>
                          <Text numberOfLines={1} style={styles.bookingProvider}>Avec {booking.providerName}</Text>
                        </View>
                      </View>

                      <View style={styles.bookingDetails}>
                        <View style={styles.detailRow}><Text style={styles.detailIcon}>◷</Text><Text style={styles.detailText}>{formatBookingDate(booking.date)} · {booking.time}</Text></View>
                        <View style={styles.detailRow}><Text style={styles.detailIcon}>⌖</Text><Text style={styles.detailText}>{booking.city || "RDC"}{booking.location ? ` · ${booking.location}` : ""}</Text></View>
                        <View style={styles.amountRow}>
                          <Text style={styles.amountLabel}>Prix total</Text>
                          <Text style={styles.amountValue}>{formatUsd(booking.price)}</Text>
                        </View>
                        <View style={styles.amountRow}>
                          <Text style={styles.amountLabel}>Acompte {booking.paymentVerified ? "vérifié" : "demandé"} · {booking.paymentMethod}</Text>
                          <Text style={styles.amountValue}>{formatUsd(booking.paymentVerified ? booking.deposit : booking.depositDue)}</Text>
                        </View>
                      </View>

                      {!booking.paymentVerified && booking.status !== "cancelled" && booking.status !== "completed" ? (
                        <Text style={styles.pendingNote}>Aucun paiement n’a été encaissé ou vérifié par l’application.</Text>
                      ) : null}
                      {user.role === "customer" && booking.status === "pending" ? (
                        isConfirming ? (
                          <View style={styles.cancelConfirm}>
                            <Text style={styles.cancelPrompt}>Annuler cette demande ?</Text>
                            <View style={styles.cancelActions}>
                              <Pressable disabled={cancelling === booking.id} onPress={() => void cancelBooking(booking.id)} style={[styles.confirmCancelButton, cancelling === booking.id && styles.disabledButton]}>
                                {cancelling === booking.id ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.confirmCancelText}>Confirmer</Text>}
                              </Pressable>
                              <Pressable disabled={cancelling === booking.id} onPress={() => setConfirmingCancellation(null)} style={styles.keepButton}>
                                <Text style={styles.keepText}>Garder</Text>
                              </Pressable>
                            </View>
                          </View>
                        ) : (
                          <Pressable onPress={() => { setConfirmingCancellation(booking.id); setError(null) }} style={styles.cancelButton}>
                            <Text style={styles.cancelButtonText}>Annuler la demande</Text>
                          </Pressable>
                        )
                      ) : null}
                    </View>
                  )
                })}
              </View>
            ) : !error ? (
              <View style={styles.emptyCard}>
                <View style={styles.stateIcon}><Text style={styles.stateIconText}>▦</Text></View>
                <Text style={styles.stateTitle}>Aucune réservation pour le moment</Text>
                <Text style={styles.stateBody}>{user.role === "provider" ? "Aucune demande n’est associée à votre activité." : "Vos demandes de réservation apparaîtront ici après leur envoi."}</Text>
                {user.role === "customer" ? (
                  <Pressable onPress={() => router.navigate("/(tabs)")} style={styles.primaryButton}>
                    <Text style={styles.primaryButtonText}>Découvrir les prestations</Text>
                    <Text style={styles.buttonArrow}>→</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </>
        ) : null}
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
  stateCard: { alignItems: "center", justifyContent: "center", marginTop: 23, borderRadius: radii.large, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, padding: 24 },
  stateIcon: { width: 47, height: 47, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: palette.surfaceMuted },
  stateIconText: { color: palette.forest, fontSize: 23 },
  stateTitle: { marginTop: 13, color: palette.ink, fontSize: 15, fontWeight: "800", textAlign: "center" },
  stateBody: { maxWidth: 300, marginTop: 7, color: palette.muted, fontSize: 11, lineHeight: 18, textAlign: "center" },
  primaryButton: { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 15, borderRadius: radii.pill, backgroundColor: palette.forest, paddingHorizontal: 16 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  buttonArrow: { color: palette.gold, fontSize: 17, fontWeight: "800" },
  secondaryButton: { minHeight: 43, alignItems: "center", justifyContent: "center", marginTop: 9, borderRadius: radii.pill, borderWidth: 1, borderColor: palette.border, paddingHorizontal: 15 },
  secondaryButtonText: { color: palette.forest, fontSize: 11, fontWeight: "800" },
  roleCard: { marginTop: 23, borderRadius: radii.large, backgroundColor: palette.forest, padding: 18 },
  roleEyebrow: { color: palette.gold, fontSize: 9, fontWeight: "800", letterSpacing: 1.2 },
  roleTitle: { marginTop: 7, color: "#FFFFFF", fontFamily: "Georgia", fontSize: 22, fontWeight: "700" },
  roleBody: { marginTop: 7, color: "rgba(255,255,255,0.72)", fontSize: 11, lineHeight: 18 },
  error: { marginTop: 13, borderRadius: radii.small, backgroundColor: palette.errorSoft, padding: 11, color: palette.error, fontSize: 11, lineHeight: 16 },
  bookingList: { gap: 12, marginTop: 18 },
  bookingCard: { overflow: "hidden", borderRadius: radii.large, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, padding: 13 },
  bookingTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  bookingImage: { width: 76, height: 76, alignItems: "center", justifyContent: "center", overflow: "hidden", borderRadius: radii.medium, backgroundColor: palette.surfaceMuted },
  bookingImageContent: { width: "100%", height: "100%" },
  bookingImageFallback: { fontSize: 30 },
  bookingCopy: { flex: 1, alignItems: "flex-start" },
  statusPill: { borderRadius: radii.pill, backgroundColor: palette.goldSoft, paddingHorizontal: 9, paddingVertical: 5 },
  statusConfirmed: { backgroundColor: "#E8F2E9" },
  statusCancelled: { backgroundColor: "#F0EFEC" },
  statusCompleted: { backgroundColor: "#E8EEF5" },
  statusText: { color: "#846323", fontSize: 8, fontWeight: "800" },
  statusTextConfirmed: { color: palette.success },
  statusTextCancelled: { color: palette.muted },
  statusTextCompleted: { color: "#506A89" },
  bookingName: { marginTop: 7, color: palette.ink, fontSize: 13, fontWeight: "800", lineHeight: 18 },
  bookingProvider: { marginTop: 3, color: palette.muted, fontSize: 10 },
  bookingDetails: { marginTop: 13, borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 9 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  detailIcon: { width: 14, color: palette.sage, fontSize: 13, textAlign: "center" },
  detailText: { flex: 1, color: palette.muted, fontSize: 10 },
  amountRow: { flexDirection: "row", justifyContent: "space-between", gap: 10, paddingTop: 7 },
  amountLabel: { flex: 1, color: palette.muted, fontSize: 9 },
  amountValue: { color: palette.ink, fontSize: 10, fontWeight: "800" },
  pendingNote: { marginTop: 11, borderRadius: radii.small, backgroundColor: palette.goldSoft, padding: 9, color: palette.forest, fontSize: 9, lineHeight: 14 },
  cancelButton: { alignSelf: "flex-start", marginTop: 11, borderRadius: radii.pill, borderWidth: 1, borderColor: palette.border, paddingHorizontal: 13, paddingVertical: 9 },
  cancelButtonText: { color: palette.muted, fontSize: 10, fontWeight: "700" },
  cancelConfirm: { marginTop: 11, borderRadius: radii.medium, backgroundColor: palette.errorSoft, padding: 11 },
  cancelPrompt: { color: palette.error, fontSize: 10, fontWeight: "800" },
  cancelActions: { flexDirection: "row", gap: 8, marginTop: 9 },
  confirmCancelButton: { minWidth: 92, minHeight: 37, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: palette.error, paddingHorizontal: 12 },
  confirmCancelText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800" },
  keepButton: { minWidth: 76, minHeight: 37, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: palette.surface, paddingHorizontal: 12 },
  keepText: { color: palette.ink, fontSize: 10, fontWeight: "800" },
  disabledButton: { opacity: 0.55 },
  emptyCard: { alignItems: "center", marginTop: 18, borderRadius: radii.large, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, padding: 25 },
  pressed: { opacity: 0.82 },
})
