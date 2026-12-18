import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { homeFor, useAuth } from "@/lib/auth";
import { tokens } from "@/lib/api";
import { C, F } from "@/lib/theme";

export default function Unlock() {
  const { unlock, user, signOut } = useAuth();
  const [msg, setMsg] = useState("");
  const tryUnlock = async () => {
    setMsg("");
    if (await unlock()) router.replace("/");
    else setMsg("Not recognised. Try again or use your password.");
  };
  useEffect(() => { tryUnlock(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (user) router.replace(homeFor(user.role)); }, [user]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.forest, padding: 24 }}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16 }}>
        <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 26, color: C.white }}>Welcome back</Text>
        <Text style={{ fontFamily: F.body, color: C.onDark, fontSize: 15 }}>Unlock to see your account.</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Unlock with fingerprint or face" onPress={tryUnlock}
          style={{ marginTop: 18, width: 104, height: 104, borderRadius: 52, borderWidth: 2, borderColor: C.teal, alignItems: "center", justifyContent: "center" }}>
          <Icon name="finger" size={50} color={C.teal} stroke={1.6} />
        </Pressable>
        <Text style={{ fontFamily: F.semi, color: C.white }}>{msg || "Touch the sensor"}</Text>
      </View>
      <View style={{ gap: 12 }}>
        <Button title="Use password instead" kind="ghostLight" onPress={async () => { await tokens.clear(); router.replace("/sign-in"); }} />
        <Text accessibilityRole="link" onPress={async () => { await signOut(); router.replace("/welcome"); }} style={{ textAlign: "center", fontFamily: F.bold, color: C.white, textDecorationLine: "underline" }}>Switch account</Text>
      </View>
    </SafeAreaView>
  );
}
