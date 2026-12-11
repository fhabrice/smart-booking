import { SymbolView } from "expo-symbols"
import { Tabs } from "expo-router"
import { palette } from "@/constants/theme"

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.forest,
        tabBarInactiveTintColor: "#85877D",
        tabBarStyle: {
          height: 74,
          paddingTop: 7,
          paddingBottom: 8,
          borderTopColor: palette.border,
          backgroundColor: palette.surface,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "700",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Découvrir",
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{ ios: "sparkles", android: "auto_awesome", web: "auto_awesome" }}
              tintColor={color}
              size={size ?? 21}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: "Réservations",
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{ ios: "calendar", android: "calendar_month", web: "calendar_month" }}
              tintColor={color}
              size={size ?? 21}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Mon compte",
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{ ios: "person.crop.circle", android: "account_circle", web: "account_circle" }}
              tintColor={color}
              size={size ?? 21}
            />
          ),
        }}
      />
    </Tabs>
  )
}
