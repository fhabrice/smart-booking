import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { SymbolView } from "expo-symbols"
import { useRouter } from "expo-router"
import { ServiceCard } from "@/components/ServiceCard"
import { getPublicServices, isApiConfigured, type MobileService } from "@/lib/api"
import { palette, radii } from "@/constants/theme"

const categories = [
  { id: "all", label: "Tout", icon: "✦" },
  { id: "salles", label: "Salles", icon: "🏛️" },
  { id: "traiteur", label: "Traiteur", icon: "🍲" },
  { id: "decoration", label: "Décoration", icon: "🎀" },
  { id: "sono", label: "Sono & DJ", icon: "🔊" },
  { id: "photo", label: "Photo", icon: "📸" },
  { id: "beaute", label: "Beauté", icon: "💄" },
  { id: "transport", label: "Transport", icon: "🚗" },
  { id: "animation", label: "Animation", icon: "🎤" },
  { id: "gateau", label: "Gâteaux", icon: "🎂" },
]

export default function DiscoverScreen() {
  const router = useRouter()
  const searchRef = useRef<TextInputInstance>(null)
  const [services, setServices] = useState<MobileService[]>([])
  const [query, setQuery] = useState("")
  const [activeCategory, setActiveCategory] = useState("all")
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadServices = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true)
    else setLoading(true)

    try {
      const data = await getPublicServices()
      setServices(data)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Le catalogue ne peut pas être chargé.")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => { if (active) void loadServices() }, 0)
    return () => { active = false; clearTimeout(timer) }
  }, [loadServices])

  const visibleServices = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("fr")
    return services
      .filter((service) => {
        const matchesCategory = activeCategory === "all" || service.category === activeCategory
        const searchValues = [service.name, service.description, service.city, service.provider?.name ?? ""]
        const matchesQuery = !normalizedQuery || searchValues.some((value) => value.toLocaleLowerCase("fr").includes(normalizedQuery))
        return matchesCategory && matchesQuery
      })
      .sort((a, b) => Number(Boolean(b.popular)) - Number(Boolean(a.popular)) || Number(b.rating || 0) - Number(a.rating || 0))
  }, [activeCategory, query, services])

  const openService = useCallback((serviceId: string) => {
    router.push({ pathname: "/services/[id]", params: { id: serviceId } })
  }, [router])

  const listHeader = (
    <View>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}><Text style={styles.brandMarkText}>✦</Text></View>
          <View>
            <Text style={styles.brandName}>Smart Booking <Text style={styles.brandAccent}>RDC</Text></Text>
            <Text style={styles.brandCaption}>Les beaux moments commencent ici</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ouvrir mon compte"
          onPress={() => router.navigate("/(tabs)/profile")}
          style={({ pressed }) => [styles.accountButton, pressed && styles.pressed]}
        >
          <SymbolView
            name={{ ios: "person.crop.circle", android: "account_circle", web: "account_circle" }}
            tintColor={palette.forest}
            size={22}
          />
        </Pressable>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroSparkle}><Text style={styles.heroSparkleText}>✦</Text></View>
        <View style={styles.heroEyebrow}>
          <Text style={styles.heroFlag}>🇨🇩</Text>
          <Text style={styles.heroEyebrowText}>POUR VOS CÉRÉMONIES EN RDC</Text>
        </View>
        <Text style={styles.heroTitle}>Un beau moment.{"\n"}<Text style={styles.heroTitleAccent}>Tout commence ici.</Text></Text>
        <Text style={styles.heroBody}>Trouvez les prestataires qui donneront vie à votre prochaine célébration.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => searchRef.current?.focus()}
          style={({ pressed }) => [styles.heroAction, pressed && styles.pressed]}
        >
          <Text style={styles.heroActionText}>Explorer les prestations</Text>
          <Text style={styles.heroActionArrow}>↓</Text>
        </Pressable>
      </View>

      <View style={styles.searchBox}>
        <Text style={styles.searchGlyph}>⌕</Text>
        <TextInput
          ref={searchRef}
          value={query}
          onChangeText={setQuery}
          placeholder="Service, prestataire ou ville"
          placeholderTextColor={palette.subtle}
          returnKeyType="search"
          accessibilityLabel="Rechercher un service, un prestataire ou une ville"
          style={styles.searchInput}
        />
        {query.length > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Effacer la recherche" onPress={() => setQuery("")} hitSlop={10}>
            <Text style={styles.clearSearch}>×</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.categoryHeadingRow}>
        <View>
          <Text style={styles.eyebrow}>CHOISISSEZ VOTRE STYLE</Text>
          <Text style={styles.categoryHeading}>Que recherchez-vous ?</Text>
        </View>
        <Text style={styles.categorySparkle}>✦</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryList}>
        {categories.map((category) => {
          const selected = activeCategory === category.id
          return (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setActiveCategory(category.id)}
              style={({ pressed }) => [styles.categoryChip, selected && styles.categoryChipActive, pressed && styles.pressed]}
            >
              <Text style={styles.categoryIcon}>{category.icon}</Text>
              <Text style={[styles.categoryLabel, selected && styles.categoryLabelActive]}>{category.label}</Text>
            </Pressable>
          )
        })}
      </ScrollView>

      <View style={styles.resultsHeading}>
        <View style={styles.resultsTitleWrap}>
          <Text style={styles.eyebrow}>LE CATALOGUE</Text>
          <Text style={styles.resultsTitle}>À découvrir</Text>
        </View>
        {isApiConfigured && !loading && !error ? (
          <Text style={styles.resultsCount}>{visibleServices.length} service{visibleServices.length === 1 ? "" : "s"}</Text>
        ) : null}
      </View>
    </View>
  )

  const listEmpty = loading ? (
    <View style={styles.stateCard}>
      <ActivityIndicator color={palette.forest} />
      <Text style={styles.stateTitle}>Le catalogue arrive…</Text>
      <Text style={styles.stateBody}>Nous recherchons les prestations disponibles.</Text>
    </View>
  ) : error ? (
    <View style={styles.stateCard}>
      <View style={styles.stateIcon}><Text style={styles.stateIconText}>{isApiConfigured ? "⌁" : "✦"}</Text></View>
      <Text style={styles.stateTitle}>{isApiConfigured ? "Catalogue momentanément indisponible" : "Le catalogue mobile se prépare"}</Text>
      <Text style={styles.stateBody}>{error}</Text>
      {isApiConfigured ? (
        <Pressable onPress={() => void loadServices()} style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
          <Text style={styles.retryButtonText}>Réessayer</Text>
        </Pressable>
      ) : null}
    </View>
  ) : (
    <View style={styles.stateCard}>
      <View style={styles.stateIcon}><Text style={styles.stateIconText}>⌕</Text></View>
      <Text style={styles.stateTitle}>Aucun service trouvé</Text>
      <Text style={styles.stateBody}>Essayez une autre recherche ou choisissez une autre catégorie.</Text>
      <Pressable onPress={() => { setQuery(""); setActiveCategory("all") }} style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
        <Text style={styles.retryButtonText}>Effacer les filtres</Text>
      </Pressable>
    </View>
  )

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <FlatList
        data={visibleServices}
        keyExtractor={(service) => service.id}
        numColumns={2}
        renderItem={({ item }) => (
          <View style={styles.cardCell}>
            <ServiceCard service={item} onPress={() => openService(item.id)} />
          </View>
        )}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        columnWrapperStyle={styles.cardRow}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadServices(true)}
            tintColor={palette.forest}
            colors={[palette.forest]}
          />
        }
        ListFooterComponent={visibleServices.length > 0 ? <Text style={styles.catalogueNote}>Prestations issues du catalogue Smart Booking RDC.</Text> : undefined}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.background,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 24,
  },
  topBar: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 17,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandMark: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: palette.forest,
  },
  brandMarkText: {
    color: palette.gold,
    fontSize: 25,
  },
  brandName: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  brandAccent: {
    color: palette.sage,
  },
  brandCaption: {
    marginTop: 2,
    color: palette.muted,
    fontSize: 10,
  },
  accountButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  hero: {
    position: "relative",
    overflow: "hidden",
    borderRadius: radii.large,
    backgroundColor: palette.forest,
    padding: 21,
  },
  heroSparkle: {
    position: "absolute",
    top: -18,
    right: 15,
    opacity: 0.12,
  },
  heroSparkleText: {
    color: palette.gold,
    fontSize: 155,
  },
  heroEyebrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  heroFlag: {
    fontSize: 14,
  },
  heroEyebrowText: {
    color: palette.gold,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  heroTitle: {
    maxWidth: 300,
    marginTop: 16,
    color: "#FFFFFF",
    fontFamily: "Georgia",
    fontSize: 30,
    fontWeight: "700",
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  heroTitleAccent: {
    color: "#EBD9B4",
    fontStyle: "italic",
  },
  heroBody: {
    maxWidth: 290,
    marginTop: 10,
    color: "rgba(255,255,255,0.76)",
    fontSize: 13,
    lineHeight: 20,
  },
  heroAction: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginTop: 18,
    borderRadius: radii.pill,
    backgroundColor: palette.gold,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  heroActionText: {
    color: palette.forest,
    fontSize: 12,
    fontWeight: "800",
  },
  heroActionArrow: {
    color: palette.forest,
    fontSize: 15,
    fontWeight: "800",
  },
  searchBox: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 16,
    borderRadius: radii.medium,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    paddingHorizontal: 14,
  },
  searchGlyph: {
    color: palette.sage,
    fontSize: 27,
    lineHeight: 30,
  },
  searchInput: {
    flex: 1,
    minHeight: 50,
    color: palette.ink,
    fontSize: 13,
  },
  clearSearch: {
    color: palette.muted,
    fontSize: 23,
    fontWeight: "400",
    paddingHorizontal: 3,
  },
  categoryHeadingRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 24,
  },
  eyebrow: {
    color: palette.sage,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.35,
  },
  categoryHeading: {
    marginTop: 4,
    color: palette.ink,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  categorySparkle: {
    marginBottom: 2,
    color: palette.gold,
    fontSize: 22,
  },
  categoryList: {
    gap: 8,
    paddingTop: 13,
    paddingBottom: 4,
    paddingRight: 18,
  },
  categoryChip: {
    minHeight: 39,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    paddingHorizontal: 12,
  },
  categoryChipActive: {
    borderColor: palette.forest,
    backgroundColor: palette.forest,
  },
  categoryIcon: {
    fontSize: 13,
  },
  categoryLabel: {
    color: palette.ink,
    fontSize: 11,
    fontWeight: "700",
  },
  categoryLabelActive: {
    color: "#FFFFFF",
  },
  resultsHeading: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 22,
    marginBottom: 13,
  },
  resultsTitleWrap: {
    gap: 4,
  },
  resultsTitle: {
    color: palette.ink,
    fontFamily: "Georgia",
    fontSize: 24,
    fontWeight: "700",
  },
  resultsCount: {
    paddingBottom: 3,
    color: palette.muted,
    fontSize: 11,
  },
  cardRow: {
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  },
  cardCell: {
    flex: 1,
    maxWidth: "48.3%",
  },
  stateCard: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.large,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    paddingHorizontal: 22,
    paddingVertical: 30,
  },
  stateIcon: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: palette.surfaceMuted,
  },
  stateIconText: {
    color: palette.forest,
    fontSize: 24,
  },
  stateTitle: {
    marginTop: 12,
    color: palette.ink,
    fontSize: 15,
    fontWeight: "800",
    textAlign: "center",
  },
  stateBody: {
    maxWidth: 300,
    marginTop: 6,
    color: palette.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 15,
    borderRadius: radii.pill,
    backgroundColor: palette.forest,
    paddingHorizontal: 17,
    paddingVertical: 10,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  catalogueNote: {
    marginTop: 9,
    color: palette.subtle,
    fontSize: 10,
    textAlign: "center",
  },
  pressed: {
    opacity: 0.8,
  },
})
