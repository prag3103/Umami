import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { useColorScheme } from "react-native";
import { Colors } from "../../constants/Colors";

// Loading fonts
import {
  Caveat_400Regular,
  Caveat_700Bold,
  useFonts,
} from "@expo-google-fonts/caveat";

export default function TabLayout() {
  const colorScheme = useColorScheme() ?? "light";
  const theme = Colors[colorScheme as "light" | "dark"];

  // Loading the fonts
  const [fontsLoaded] = useFonts({
    Caveat: Caveat_400Regular,
    "Caveat-Bold": Caveat_700Bold,
    // Ensure these file paths are 100% correct in your local folder
    FigmaHand: require("../../assets/fonts/Instrument_Serif,Just_Another_Hand,Ultra/Just_Another_Hand/JustAnotherHand-Regular.ttf"),
    BungeeOutline: require("../../assets/fonts/Bungee_Outline,Instrument_Serif,Just_Another_Hand,Ultra/Bungee_Outline/BungeeOutline-Regular.ttf"),
  });

  // Prevent app crash by waiting for fonts
  if (!fontsLoaded) {
    return null;
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.tint,
        tabBarInactiveTintColor: theme.text,
        tabBarStyle: {
          backgroundColor: theme.background,
          borderTopWidth: 0,
          elevation: 0,
          height: 60,
          paddingBottom: 10,
        },
        headerStyle: {
          backgroundColor: theme.background,
        },
        headerTintColor: theme.text,
        headerTitleStyle: {
          fontWeight: "bold",
          fontSize: 20,
        },
      }}
    >
      {/* 1. HOME TAB (Pantry Magic) */}
      <Tabs.Screen
        name="index"
        options={{
          title: "Pantry",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "home" : "home-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />

      {/* 2. GROCERY TAB (The Generator) */}
      <Tabs.Screen
        name="grocery" // This matches your grocery.tsx filename
        options={{
          title: "Grocery",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "cart" : "cart-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />

      {/* 3. LIBRARY TAB */}
      <Tabs.Screen
        name="library"
        options={{
          title: "Library",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "book" : "book-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
