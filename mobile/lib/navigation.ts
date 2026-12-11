import { Linking } from "react-native"
import { getWebsiteUrl } from "@/lib/api"

export async function openWebsitePath(path: string) {
  const url = getWebsiteUrl(path)
  if (!url) return false

  try {
    await Linking.openURL(url)
    return true
  } catch {
    return false
  }
}
