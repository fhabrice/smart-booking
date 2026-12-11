import { useState } from "react"
import { Image, Pressable, StyleSheet, Text, View } from "react-native"
import { getServiceImageUrl, type MobileService } from "@/lib/api"
import { categoryIcon, categoryLabel, formatUsd } from "@/lib/format"
import { palette, radii } from "@/constants/theme"

type ServiceCardProps = {
  service: MobileService
  onPress: () => void
}

export function ServiceCard({ service, onPress }: ServiceCardProps) {
  const imageUrl = getServiceImageUrl(service.image)
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null)
  const imageFailed = imageUrl !== null && failedImageUrl === imageUrl

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Voir ${service.name}, ${formatUsd(service.price)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.imageFrame}>
        {imageUrl && !imageFailed ? (
          <Image
            source={{ uri: imageUrl }}
            resizeMode="cover"
            style={styles.image}
            onError={() => { if (imageUrl) setFailedImageUrl(imageUrl) }}
            accessibilityLabel={service.name}
          />
        ) : (
          <View style={styles.imageFallback}>
            <Text style={styles.fallbackIcon}>{categoryIcon(service.category)}</Text>
            <Text style={styles.fallbackLabel}>SMART BOOKING RDC</Text>
          </View>
        )}
        {service.popular ? (
          <View style={styles.popularBadge}>
            <Text style={styles.popularText}>À découvrir</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.content}>
        <View style={styles.metaRow}>
          <Text style={styles.category} numberOfLines={1}>{categoryLabel(service.category)}</Text>
          <Text style={styles.rating}>★ {Number(service.rating || 0).toFixed(1)}</Text>
        </View>
        <Text style={styles.name} numberOfLines={2}>{service.name}</Text>
        <Text style={styles.provider} numberOfLines={1}>{service.provider?.name ?? "Prestataire Smart Booking"}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatUsd(service.price)}</Text>
          <Text style={styles.priceUnit} numberOfLines={1}>/{service.priceUnit || "prestation"}</Text>
        </View>
        <Text style={styles.location} numberOfLines={1}>⌖  {service.city || "RDC"}{service.location ? ` · ${service.location}` : ""}</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    overflow: "hidden",
    borderRadius: radii.medium,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
  imageFrame: {
    height: 128,
    overflow: "hidden",
    backgroundColor: palette.surfaceMuted,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: "#E9EBDD",
  },
  fallbackIcon: {
    fontSize: 35,
  },
  fallbackLabel: {
    color: palette.forest,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  popularBadge: {
    position: "absolute",
    left: 9,
    top: 9,
    borderRadius: radii.pill,
    backgroundColor: palette.gold,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  popularText: {
    color: palette.forest,
    fontSize: 9,
    fontWeight: "800",
  },
  content: {
    padding: 11,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 5,
  },
  category: {
    flex: 1,
    color: palette.sage,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.45,
    textTransform: "uppercase",
  },
  rating: {
    color: palette.ink,
    fontSize: 10,
    fontWeight: "700",
  },
  name: {
    minHeight: 40,
    marginTop: 7,
    color: palette.ink,
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 19,
  },
  provider: {
    marginTop: 3,
    color: palette.muted,
    fontSize: 11,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 10,
  },
  price: {
    color: palette.forest,
    fontSize: 15,
    fontWeight: "800",
  },
  priceUnit: {
    flexShrink: 1,
    marginLeft: 4,
    color: palette.muted,
    fontSize: 10,
  },
  location: {
    marginTop: 7,
    color: palette.muted,
    fontSize: 10,
  },
})
