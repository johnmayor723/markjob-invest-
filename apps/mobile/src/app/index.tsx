import { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { homeFor, useAuth } from "@/lib/auth";
import { store } from "@/lib/storage";
import { C, F } from "@/lib/theme";

/** Branded splash, then: unlock, the user's home, onboarding (first launch) or welcome. */
export default function Index() {
  const { user, locked } = useAuth();
  const [seen, setSeen] = useState<boolean | null>(null);
  const [hold, setHold] = useState(true);
  useEffect(() => {
    store.get("mj_onboarded").then((v) => setSeen(v === "1"));
    const t = setTimeout(() => setHold(false), 900);
    return () => clearTimeout(t);
  }, []);
  if (seen === null || hold) {
    return (
      <View style={{ flex: 1, backgroundColor: C.forest, alignItems: "center", justifyContent: "center", gap: 20 }}>
        <Image source={require("../../assets/logo-full.png")} style={{ width: 220, height: 142 }} resizeMode="contain" accessibilityLabel="Markjob Real Estate" />
        <Text style={{ fontFamily: F.body, color: C.onDark, fontSize: 16 }}>Land and homes you can watch grow</Text>
      </View>
    );
  }
  if (locked) return <Redirect href="/unlock" />;
  if (user) return <Redirect href={homeFor(user.role)} />;
  return <Redirect href={seen ? "/welcome" : "/onboarding"} />;
}
