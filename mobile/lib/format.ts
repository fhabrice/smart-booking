export function formatUsd(amount: number) {
  if (!Number.isFinite(amount)) return "Prix à confirmer"

  return `US$ ${new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 0,
  }).format(amount)}`
}

export function categoryLabel(category: string) {
  const labels: Record<string, string> = {
    salles: "Salles & espaces",
    traiteur: "Traiteur & boissons",
    decoration: "Décoration & fleurs",
    sono: "Sono, DJ & lumières",
    photo: "Photo & vidéo",
    beaute: "Beauté & mode",
    transport: "Transport & cortège",
    animation: "Animation & musique",
    gateau: "Gâteaux & douceurs",
  }

  return labels[category] ?? category
}

export function categoryIcon(category: string) {
  const icons: Record<string, string> = {
    salles: "🏛️",
    traiteur: "🍲",
    decoration: "🎀",
    sono: "🔊",
    photo: "📸",
    beaute: "💄",
    transport: "🚗",
    animation: "🎤",
    gateau: "🎂",
  }

  return icons[category] ?? "✨"
}
