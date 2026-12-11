/**
 * Calcul indicatif de répartition d'un acompte marqué comme vérifié par un
 * administrateur. Ce calcul ne traite aucun paiement et ne signifie pas que
 * la plateforme a encaissé les fonds.
 */

/** Taux de commission configuré pour le calcul de la part de plateforme. */
export const PLATFORM_COMMISSION_RATE = 0.04

export interface PaymentSplit {
  /** Part de commission plateforme en USD (arrondie au dollar le plus proche). */
  platformFeeUSD: number
  /** Part nette attribuée au prestataire en USD. */
  providerNetUSD: number
}

/**
 * Répartition indicative d'un paiement vérifié : commission arrondie au dollar,
 * puis solde attribué au prestataire. Aucun transfert n'est déclenché ici.
 */
export function splitPayment(amountUSD: number): PaymentSplit {
  const safe = Number.isFinite(amountUSD) && amountUSD > 0 ? amountUSD : 0
  const platformFeeUSD = Math.round(safe * PLATFORM_COMMISSION_RATE)
  return { platformFeeUSD, providerNetUSD: safe - platformFeeUSD }
}
