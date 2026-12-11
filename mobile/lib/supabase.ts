import { createClient } from "@supabase/supabase-js"
import * as ExpoLinking from "expo-linking"
import * as SecureStore from "expo-secure-store"
import { Platform } from "react-native"

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? ""
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ""

export const isMobileAuthConfigured = Boolean(supabaseUrl && publishableKey)

export function getAuthRedirectUrl() {
  return Platform.OS === "web"
    ? ExpoLinking.createURL("auth/callback")
    : ExpoLinking.createURL("auth/callback", { scheme: "smartbooking" })
}

const sessionStorage = {
  getItem: async (key: string) => {
    if (Platform.OS === "web") {
      return typeof localStorage === "undefined" ? null : localStorage.getItem(key)
    }
    return SecureStore.getItemAsync(key)
  },
  setItem: async (key: string, value: string) => {
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") localStorage.setItem(key, value)
      return
    }
    await SecureStore.setItemAsync(key, value)
  },
  removeItem: async (key: string) => {
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") localStorage.removeItem(key)
      return
    }
    await SecureStore.deleteItemAsync(key)
  },
}

export const mobileSupabase = isMobileAuthConfigured
  ? createClient(supabaseUrl, publishableKey, {
      auth: {
        storage: sessionStorage,
        flowType: "pkce",
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null
