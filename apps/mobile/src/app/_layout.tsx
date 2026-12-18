import { useEffect } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts, Montserrat_700Bold, Montserrat_800ExtraBold } from "@expo-google-fonts/montserrat";
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import { AuthProvider, useAuth } from "@/lib/auth";
import { C } from "@/lib/theme";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function Root() {
  const { ready } = useAuth();
  const [fonts] = useFonts({ Montserrat_700Bold, Montserrat_800ExtraBold, Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  useEffect(() => {
    if (ready && fonts) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready, fonts]);
  if (!ready || !fonts) return null;
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.sand } }} />
    </>
  );
}

export default function Layout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
