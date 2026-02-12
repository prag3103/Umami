import {
  CormorantGaramond_300Light,
  CormorantGaramond_400Regular,
  CormorantGaramond_500Medium,
  CormorantGaramond_600SemiBold,
  CormorantGaramond_700Bold,
} from "@expo-google-fonts/cormorant-garamond";
import {
  Tinos_400Regular,
  Tinos_400Regular_Italic,
  Tinos_700Bold,
  Tinos_700Bold_Italic,
} from "@expo-google-fonts/tinos";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
// Fixed: Import useColorScheme from the correct library
import { useColorScheme } from "react-native";
import "react-native-reanimated";

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Now this variable will be recognized because of the import above
  const colorScheme = useColorScheme();

  const [loaded] = useFonts({
    // Tinos fonts (content)
    Tinos_400Regular,
    Tinos_700Bold,
    Tinos_400Regular_Italic,
    Tinos_700Bold_Italic,

    // Cormorant Garamond fonts (headings)
    CormorantGaramond_300Light,
    CormorantGaramond_400Regular,
    CormorantGaramond_500Medium,
    CormorantGaramond_600SemiBold,
    CormorantGaramond_700Bold,
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Ensure this matches your file structure: app/recipe/[id].tsx */}
        <Stack.Screen
          name="recipe/[id]"
          options={{ title: "Recipe Details" }}
        />
        <Stack.Screen name="+not-found" />
      </Stack>
    </ThemeProvider>
  );
}
