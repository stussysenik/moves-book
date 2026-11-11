import { BebasNeue_400Regular } from "@expo-google-fonts/bebas-neue";
import { useTheme } from "@movesbook/design";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../src/providers/AppProvider";

function Shell() {
  const { colors, mode } = useTheme();
  return (
    <>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: "fade",
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="search" options={{ animation: "fade" }} />
        <Stack.Screen name="move/[id]" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="move/new" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="log/[kind]" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="stance" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="reports" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="settings" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="profile" options={{ animation: "slide_from_right" }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loaded, fontError] = useFonts({ BebasNeue_400Regular });
  // A font failure must never blank the product; the wordmark falls back.
  if (!loaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <Shell />
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
