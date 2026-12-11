import { useCallback, useEffect, useMemo, useState } from "react"
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { Stack, useLocalSearchParams, useRouter } from "expo-router"
import { useMobileAuth } from "@/lib/auth-context"
import { createMobileBooking, getPublicService, getServiceImageUrl, isWebsiteConfigured, type MobileBooking, type MobileService } from "@/lib/api"
import { openWebsitePath } from "@/lib/navigation"
import { BOOKING_HORIZON_MONTHS, BOOKING_TIMES, addMonthsClamped, calendarMonthDays, isWithinBookingWindow, localDateKey, monthIsInWindow, sameLocalDay, startOfLocalDay } from "@/lib/booking-dates"
import { categoryIcon, formatUsd } from "@/lib/format"
import { palette, radii } from "@/constants/theme"

const WEEKDAYS = ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"]
const PAYMENT_METHODS = ["M-Pesa", "Orange Money", "Airtel Money"] as const

function formatMonth(date: Date) {
  const value = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(date)
  return value.charAt(0).toLocaleUpperCase("fr-FR") + value.slice(1)
}

function formatReadableDate(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date)
}

function bookingReference(id: string) {
  return `SB-${id.toUpperCase()}`
}

export default function NewBookingScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ serviceId?: string | string[] }>()
  const serviceId = Array.isArray(params.serviceId) ? params.serviceId[0] ?? "" : params.serviceId ?? ""
  const { session, user, loading: authLoading, error: authError, isConfigured, refresh } = useMobileAuth()
  const [service, setService] = useState<MobileService | null>(null)
  const [serviceLoading, setServiceLoading] = useState(true)
  const [serviceError, setServiceError] = useState<string | null>(null)
  const [firstBookableDate] = useState(() => startOfLocalDay(new Date()))
  const [selectedDate, setSelectedDate] = useState(() => startOfLocalDay(new Date()))
  const [viewMonth, setViewMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })
  const lastBookableDate = useMemo(() => addMonthsClamped(firstBookableDate, BOOKING_HORIZON_MONTHS), [firstBookableDate])
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [customerNameOverride, setCustomerNameOverride] = useState<string | null>(null)
  const [customerPhoneOverride, setCustomerPhoneOverride] = useState<string | null>(null)
  const customerName = customerNameOverride ?? user?.displayName ?? ""
  const customerPhone = customerPhoneOverride ?? user?.phone ?? ""
  const [paymentMethod, setPaymentMethod] = useState<(typeof PAYMENT_METHODS)[number]>("M-Pesa")
  const [submitting, setSubmitting] = useState(false)
  const [bookingError, setBookingError] = useState<string | null>(null)
  const [createdBooking, setCreatedBooking] = useState<MobileBooking | null>(null)
  const [imageFailed, setImageFailed] = useState(false)

  const loadService = useCallback(async () => {
    if (!serviceId) {
      setServiceError("Choisissez une prestation avant de commencer votre réservation.")
      setService(null)
      setServiceLoading(false)
      return
    }
    setServiceLoading(true)
    try {
      const result = await getPublicService(serviceId)
      setService(result)
      setServiceError(null)
      setImageFailed(false)
    } catch (cause) {
      setService(null)
      setServiceError(cause instanceof Error ? cause.message : "La prestation ne peut pas être chargée.")
    } finally {
      setServiceLoading(false)
    }
  }, [serviceId])

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => { if (active) void loadService() }, 0)
    return () => { active = false; clearTimeout(timer) }
  }, [loadService])

  const calendarDays = useMemo(() => calendarMonthDays(viewMonth), [viewMonth])
  const serviceImage = getServiceImageUrl(service?.image)
  const depositDue = service ? Math.round(service.price * 0.5) : 0
  const canBook = Boolean(
    isConfigured && session?.access_token && user?.role === "customer" && service && selectedTime
      && customerName.trim().length >= 2 && customerPhone.trim().length >= 8 && !submitting,
  )

  const changeMonth = (amount: number) => {
    const next = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + amount, 1)
    if (monthIsInWindow(next, firstBookableDate, lastBookableDate)) setViewMonth(next)
  }

  const submitBooking = async () => {
    if (!session?.access_token || user?.role !== "customer" || !service || !selectedTime) return
    if (!isWithinBookingWindow(selectedDate, firstBookableDate, lastBookableDate)) {
      setBookingError("Choisissez une date comprise entre aujourd’hui et les 24 prochains mois.")
      return
    }
    const name = customerName.trim().slice(0, 120)
    const phone = customerPhone.trim().slice(0, 40)
    if (name.length < 2 || phone.length < 8) {
      setBookingError("Saisissez votre nom complet et un numéro de téléphone valide.")
      return
    }

    setSubmitting(true)
    setBookingError(null)
    try {
      const booking = await createMobileBooking(session.access_token, {
        serviceId: service.id,
        customerName: name,
        customerPhone: phone,
        date: localDateKey(selectedDate),
        time: selectedTime,
        paymentMethod,
      })
      setCreatedBooking(booking)
    } catch (cause) {
      setBookingError(cause instanceof Error ? cause.message : "La demande de réservation n’a pas pu être envoyée.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <Stack.Screen options={{ title: "Nouvelle réservation", headerBackTitle: "Retour" }} />
      {authLoading || serviceLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={palette.forest} size="large" />
          <Text style={styles.stateTitle}>{authLoading ? "Vérification de votre compte…" : "Chargement de la prestation…"}</Text>
        </View>
      ) : !session || !user ? (
        <View style={styles.centerState}>
          <View style={styles.stateIcon}><Text style={styles.stateIconText}>♙</Text></View>
          <Text style={styles.stateTitle}>{!isConfigured ? "Authentification à configurer" : "Connectez-vous pour réserver"}</Text>
          <Text style={styles.stateBody}>{authError ?? "Une demande de réservation nécessite un compte client vérifié."}</Text>
          {!session && isConfigured ? (
            <Pressable onPress={() => router.push({ pathname: "/auth/sign-in", params: { serviceId } })} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Se connecter</Text>
            </Pressable>
          ) : null}
          {session ? (
            <Pressable onPress={() => void refresh()} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Réessayer la vérification</Text>
            </Pressable>
          ) : null}
        </View>
      ) : user.role !== "customer" ? (
        <View style={styles.centerState}>
          <View style={styles.stateIcon}><Text style={styles.stateIconText}>✦</Text></View>
          <Text style={styles.stateTitle}>Réservation client uniquement</Text>
          <Text style={styles.stateBody}>Ce compte est associé à l’espace prestataire. Connectez-vous avec un compte client pour envoyer une demande de réservation.</Text>
          {isWebsiteConfigured ? (
            <Pressable onPress={() => void openWebsitePath("/provider/dashboard")} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Ouvrir mon espace prestataire</Text>
            </Pressable>
          ) : null}
        </View>
      ) : serviceError || !service ? (
        <View style={styles.centerState}>
          <View style={styles.stateIcon}><Text style={styles.stateIconText}>⌁</Text></View>
          <Text style={styles.stateTitle}>Prestation indisponible</Text>
          <Text style={styles.stateBody}>{serviceError ?? "Cette prestation ne peut pas être réservée actuellement."}</Text>
          <Pressable onPress={() => void loadService()} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Réessayer</Text>
          </Pressable>
        </View>
      ) : createdBooking ? (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.successCard}>
            <View style={styles.successIcon}><Text style={styles.successCheck}>✓</Text></View>
            <Text style={styles.successEyebrow}>DEMANDE ENVOYÉE</Text>
            <Text style={styles.successTitle}>Votre demande est en attente.</Text>
            <Text style={styles.successBody}>La réservation a bien été enregistrée pour {createdBooking.serviceName}. Le prestataire et l’administration doivent confirmer la demande.</Text>
            <View style={styles.referenceBox}>
              <Text style={styles.referenceLabel}>RÉFÉRENCE</Text>
              <Text selectable style={styles.referenceValue}>{bookingReference(createdBooking.id)}</Text>
            </View>
            <View style={styles.depositRow}>
              <Text style={styles.depositLabel}>Acompte demandé (50 %)</Text>
              <Text style={styles.depositValue}>{formatUsd(createdBooking.depositDue)}</Text>
            </View>
            <Text style={styles.warningText}>Aucun paiement n’a été encaissé ou vérifié dans l’application. N’envoyez pas d’argent à des coordonnées qui ne sont pas validées sur la plateforme.</Text>
            <Pressable onPress={() => router.replace("/(tabs)/bookings")} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Voir mes réservations</Text>
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.intro}>
            <Text style={styles.eyebrow}>DEMANDE DE RÉSERVATION</Text>
            <Text style={styles.title}>Choisissez votre date.</Text>
            <Text style={styles.subtitle}>Envoyez une demande au prestataire. La réservation reste en attente de confirmation.</Text>
          </View>

          <View style={styles.serviceCard}>
            <View style={styles.serviceThumb}>
              {serviceImage && !imageFailed ? (
                <Image source={{ uri: serviceImage }} resizeMode="cover" style={styles.serviceImage} onError={() => setImageFailed(true)} accessibilityLabel={service.name} />
              ) : <Text style={styles.serviceFallback}>{categoryIcon(service.category)}</Text>}
            </View>
            <View style={styles.serviceCopy}>
              <Text numberOfLines={2} style={styles.serviceName}>{service.name}</Text>
              <Text numberOfLines={1} style={styles.serviceProvider}>{service.provider?.name ?? "Prestataire Smart Booking"} · {service.city || "RDC"}</Text>
              <Text style={styles.servicePrice}>{formatUsd(service.price)} <Text style={styles.servicePriceUnit}>/ {service.priceUnit || "prestation"}</Text></Text>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.sectionIcon}><Text style={styles.sectionIconText}>▦</Text></View>
              <View style={styles.sectionCopy}>
                <Text style={styles.sectionTitle}>Date souhaitée</Text>
                <Text style={styles.sectionHint}>Réservation ouverte sur 24 mois</Text>
              </View>
            </View>
            <View style={styles.calendarHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Mois précédent"
                disabled={!monthIsInWindow(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1), firstBookableDate, lastBookableDate)}
                onPress={() => changeMonth(-1)}
                style={styles.monthArrow}
              ><Text style={styles.monthArrowText}>‹</Text></Pressable>
              <Text style={styles.monthTitle}>{formatMonth(viewMonth)}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Mois suivant"
                disabled={!monthIsInWindow(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1), firstBookableDate, lastBookableDate)}
                onPress={() => changeMonth(1)}
                style={styles.monthArrow}
              ><Text style={styles.monthArrowText}>›</Text></Pressable>
            </View>
            <View style={styles.calendarGrid}>
              {WEEKDAYS.map((weekday) => <Text key={weekday} style={styles.weekday}>{weekday}</Text>)}
              {calendarDays.map((day, index) => {
                if (!day) return <View key={`blank-${index}`} style={styles.dayCell} />
                const disabled = !isWithinBookingWindow(day, firstBookableDate, lastBookableDate)
                const selected = sameLocalDay(day, selectedDate)
                return (
                  <Pressable
                    key={localDateKey(day)}
                    accessibilityRole="button"
                    accessibilityLabel={formatReadableDate(day)}
                    accessibilityState={{ selected, disabled }}
                    disabled={disabled}
                    onPress={() => { setSelectedDate(day); setBookingError(null) }}
                    style={[styles.dayCell, selected && styles.dayCellSelected, disabled && styles.dayCellDisabled]}
                  >
                    <Text style={[styles.dayText, selected && styles.dayTextSelected, disabled && styles.dayTextDisabled]}>{day.getDate()}</Text>
                  </Pressable>
                )
              })}
            </View>
            <View style={styles.selectedDateBox}>
              <Text style={styles.selectedDateIcon}>✓</Text>
              <Text style={styles.selectedDateText}>{formatReadableDate(selectedDate)}</Text>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.sectionIcon}><Text style={styles.sectionIconText}>◷</Text></View>
              <View style={styles.sectionCopy}>
                <Text style={styles.sectionTitle}>Heure souhaitée</Text>
                <Text style={styles.sectionHint}>L’horaire sera confirmé par le prestataire</Text>
              </View>
            </View>
            <View style={styles.timeGrid}>
              {BOOKING_TIMES.map((time) => {
                const selected = selectedTime === time
                return (
                  <Pressable
                    key={time}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => { setSelectedTime(time); setBookingError(null) }}
                    style={[styles.timeChip, selected && styles.timeChipSelected]}
                  >
                    <Text style={[styles.timeText, selected && styles.timeTextSelected]}>{time}</Text>
                  </Pressable>
                )
              })}
            </View>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.sectionIcon}><Text style={styles.sectionIconText}>♙</Text></View>
              <View style={styles.sectionCopy}>
                <Text style={styles.sectionTitle}>Vos coordonnées</Text>
                <Text style={styles.sectionHint}>Pour que le prestataire puisse vous joindre</Text>
              </View>
            </View>
            <Text style={styles.label}>Nom complet</Text>
            <TextInput value={customerName} onChangeText={setCustomerNameOverride} autoComplete="name" maxLength={120} placeholder="Votre nom" placeholderTextColor={palette.subtle} style={styles.input} accessibilityLabel="Nom complet" />
            <Text style={styles.label}>Numéro de téléphone</Text>
            <TextInput value={customerPhone} onChangeText={setCustomerPhoneOverride} autoComplete="tel" keyboardType="phone-pad" maxLength={40} placeholder="+243 8xx xxx xxx" placeholderTextColor={palette.subtle} style={styles.input} accessibilityLabel="Numéro de téléphone" />
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.sectionIcon}><Text style={styles.sectionIconText}>◈</Text></View>
              <View style={styles.sectionCopy}>
                <Text style={styles.sectionTitle}>Moyen de paiement préféré</Text>
                <Text style={styles.sectionHint}>Indicatif uniquement — non encaissé</Text>
              </View>
            </View>
            <View style={styles.paymentList}>
              {PAYMENT_METHODS.map((method) => {
                const selected = paymentMethod === method
                return (
                  <Pressable key={method} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setPaymentMethod(method)} style={[styles.paymentOption, selected && styles.paymentOptionSelected]}>
                    <View style={[styles.radio, selected && styles.radioSelected]}>{selected ? <View style={styles.radioDot} /> : null}</View>
                    <Text style={[styles.paymentText, selected && styles.paymentTextSelected]}>{method}</Text>
                  </Pressable>
                )
              })}
            </View>
          </View>

          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Prestation</Text><Text numberOfLines={1} style={styles.summaryValue}>{service.name}</Text></View>
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Date et heure</Text><Text style={styles.summaryValue}>{localDateKey(selectedDate)} · {selectedTime ?? "À choisir"}</Text></View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Prix de la prestation</Text><Text style={styles.summaryValue}>{formatUsd(service.price)}</Text></View>
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Acompte demandé (50 %)</Text><Text style={styles.depositValue}>{formatUsd(depositDue)}</Text></View>
            <Text style={styles.summaryFootnote}>La demande ne déclenche aucun paiement automatique. L’acompte n’est considéré payé qu’après vérification par l’administration.</Text>
          </View>

          {bookingError ? <Text accessibilityRole="alert" style={styles.error}>{bookingError}</Text> : null}
          <Pressable
            accessibilityRole="button"
            disabled={!canBook}
            onPress={() => void submitBooking()}
            style={({ pressed }) => [styles.submitButton, !canBook && styles.submitButtonDisabled, pressed && canBook && styles.pressed]}
          >
            {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitButtonText}>Envoyer ma demande · {formatUsd(depositDue)}</Text>}
          </Pressable>
          <Text style={styles.legalNote}>En envoyant cette demande, vous acceptez que le prestataire utilise vos coordonnées pour donner suite à votre réservation.</Text>
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 36 },
  intro: { marginBottom: 16 },
  eyebrow: { color: palette.sage, fontSize: 9, fontWeight: "800", letterSpacing: 1.35 },
  title: { marginTop: 6, color: palette.ink, fontFamily: "Georgia", fontSize: 29, fontWeight: "700" },
  subtitle: { marginTop: 7, color: palette.muted, fontSize: 12, lineHeight: 19 },
  serviceCard: { minHeight: 94, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radii.large, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, padding: 12 },
  serviceThumb: { width: 72, height: 70, alignItems: "center", justifyContent: "center", overflow: "hidden", borderRadius: radii.medium, backgroundColor: palette.surfaceMuted },
  serviceImage: { width: "100%", height: "100%" },
  serviceFallback: { fontSize: 30 },
  serviceCopy: { flex: 1 },
  serviceName: { color: palette.ink, fontSize: 13, fontWeight: "800", lineHeight: 18 },
  serviceProvider: { marginTop: 3, color: palette.muted, fontSize: 10 },
  servicePrice: { marginTop: 7, color: palette.forest, fontSize: 13, fontWeight: "800" },
  servicePriceUnit: { color: palette.muted, fontSize: 10, fontWeight: "500" },
  sectionCard: { marginTop: 13, borderRadius: radii.large, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, padding: 15 },
  sectionHeadingRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  sectionIcon: { width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: 13, backgroundColor: palette.goldSoft },
  sectionIconText: { color: palette.forest, fontSize: 20, fontWeight: "700" },
  sectionCopy: { flex: 1 },
  sectionTitle: { color: palette.ink, fontSize: 13, fontWeight: "800" },
  sectionHint: { marginTop: 3, color: palette.muted, fontSize: 10, lineHeight: 15 },
  calendarHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 15, marginBottom: 8 },
  monthArrow: { width: 37, height: 37, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: palette.surfaceMuted },
  monthArrowText: { color: palette.forest, fontSize: 26, lineHeight: 29 },
  monthTitle: { color: palette.ink, fontSize: 13, fontWeight: "800", textTransform: "capitalize" },
  calendarGrid: { flexDirection: "row", flexWrap: "wrap" },
  weekday: { width: "14.2857%", paddingVertical: 7, color: palette.subtle, fontSize: 9, fontWeight: "700", textAlign: "center" },
  dayCell: { width: "14.2857%", aspectRatio: 1, alignItems: "center", justifyContent: "center", borderRadius: radii.pill },
  dayCellSelected: { backgroundColor: palette.forest },
  dayCellDisabled: { opacity: 0.32 },
  dayText: { color: palette.ink, fontSize: 11, fontWeight: "600" },
  dayTextSelected: { color: "#FFFFFF", fontWeight: "800" },
  dayTextDisabled: { color: palette.subtle },
  selectedDateBox: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 9, borderRadius: radii.medium, backgroundColor: palette.surfaceMuted, paddingHorizontal: 12, paddingVertical: 10 },
  selectedDateIcon: { color: palette.success, fontSize: 14, fontWeight: "800" },
  selectedDateText: { flex: 1, color: palette.ink, fontSize: 11, fontWeight: "700", textTransform: "capitalize" },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 7, marginTop: 14 },
  timeChip: { width: "22.5%", minHeight: 37, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, paddingHorizontal: 4 },
  timeChipSelected: { borderColor: palette.forest, backgroundColor: palette.forest },
  timeText: { color: palette.ink, fontSize: 10, fontWeight: "700" },
  timeTextSelected: { color: "#FFFFFF" },
  label: { marginTop: 14, marginBottom: 6, color: palette.ink, fontSize: 11, fontWeight: "800" },
  input: { minHeight: 48, borderRadius: radii.medium, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.background, paddingHorizontal: 13, color: palette.ink, fontSize: 13 },
  paymentList: { gap: 7, marginTop: 13 },
  paymentOption: { minHeight: 46, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radii.medium, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, paddingHorizontal: 12 },
  paymentOptionSelected: { borderColor: palette.forest, backgroundColor: "#F7F8F3" },
  radio: { width: 18, height: 18, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, borderWidth: 1.5, borderColor: palette.subtle },
  radioSelected: { borderColor: palette.forest },
  radioDot: { width: 9, height: 9, borderRadius: radii.pill, backgroundColor: palette.forest },
  paymentText: { color: palette.ink, fontSize: 12, fontWeight: "600" },
  paymentTextSelected: { fontWeight: "800" },
  summaryCard: { marginTop: 13, borderRadius: radii.large, backgroundColor: palette.forest, padding: 16 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 6 },
  summaryLabel: { flex: 1, color: "rgba(255,255,255,0.68)", fontSize: 10 },
  summaryValue: { maxWidth: "56%", color: "#FFFFFF", fontSize: 10, fontWeight: "700", textAlign: "right" },
  summaryDivider: { height: 1, marginVertical: 5, backgroundColor: "rgba(255,255,255,0.14)" },
  depositValue: { color: palette.gold, fontSize: 11, fontWeight: "800" },
  summaryFootnote: { marginTop: 7, color: "rgba(255,255,255,0.64)", fontSize: 9, lineHeight: 14 },
  error: { marginTop: 13, borderRadius: radii.small, backgroundColor: palette.errorSoft, padding: 12, color: palette.error, fontSize: 11, lineHeight: 17 },
  submitButton: { minHeight: 52, alignItems: "center", justifyContent: "center", marginTop: 16, borderRadius: radii.pill, backgroundColor: palette.forest, paddingHorizontal: 16 },
  submitButtonDisabled: { opacity: 0.45 },
  submitButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  legalNote: { marginTop: 9, color: palette.subtle, fontSize: 9, lineHeight: 14, textAlign: "center" },
  centerState: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  stateIcon: { width: 50, height: 50, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: palette.surfaceMuted },
  stateIconText: { color: palette.forest, fontSize: 23 },
  stateTitle: { marginTop: 14, color: palette.ink, fontSize: 17, fontWeight: "800", textAlign: "center" },
  stateBody: { maxWidth: 320, marginTop: 7, color: palette.muted, fontSize: 12, lineHeight: 19, textAlign: "center" },
  primaryButton: { minHeight: 46, alignItems: "center", justifyContent: "center", marginTop: 16, borderRadius: radii.pill, backgroundColor: palette.forest, paddingHorizontal: 19 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  successCard: { marginTop: 40, borderRadius: radii.large, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, padding: 22 },
  successIcon: { width: 52, height: 52, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: palette.forest },
  successCheck: { color: palette.gold, fontSize: 27, fontWeight: "800" },
  successEyebrow: { marginTop: 17, color: palette.sage, fontSize: 9, fontWeight: "800", letterSpacing: 1.3 },
  successTitle: { marginTop: 7, color: palette.ink, fontFamily: "Georgia", fontSize: 25, fontWeight: "700", lineHeight: 31 },
  successBody: { marginTop: 8, color: palette.muted, fontSize: 12, lineHeight: 20 },
  referenceBox: { marginTop: 18, borderRadius: radii.medium, backgroundColor: palette.surfaceMuted, padding: 13 },
  referenceLabel: { color: palette.sage, fontSize: 8, fontWeight: "800", letterSpacing: 1.2 },
  referenceValue: { marginTop: 4, color: palette.forest, fontSize: 15, fontWeight: "800", letterSpacing: 1 },
  depositRow: { flexDirection: "row", justifyContent: "space-between", gap: 10, marginTop: 14 },
  depositLabel: { color: palette.muted, fontSize: 11 },
  warningText: { marginTop: 12, borderRadius: radii.small, backgroundColor: palette.goldSoft, padding: 11, color: palette.forest, fontSize: 10, lineHeight: 16 },
  pressed: { opacity: 0.82 },
})
