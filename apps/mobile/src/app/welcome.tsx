import { Image, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, T } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { C, F } from "@/lib/theme";

export default function Welcome() {
  return (
    <View style={{ flex: 1, backgroundColor: C.forest }}>
      <View style={{ height: "46%" }}>
        <Image source={require("../../assets/tours/sunset.jpg")} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "60%", backgroundColor: "rgba(13,46,34,0.75)" }} />
        <View style={{ position: "absolute", left: 24, right: 24, bottom: 16, gap: 12 }}>
          <Image source={require("../../assets/logo-h.png")} style={{ width: 160, height: 30 }} resizeMode="contain" accessibilityLabel="Markjob" />
          <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 30, lineHeight: 35, color: C.white }}>Invest in land and homes you can track</Text>
        </View>
      </View>
      <SafeAreaView edges={["bottom"]} style={{ flex: 1, padding: 24, gap: 12 }}>
        <Button title="Create an investor account" onPress={() => router.push("/sign-up")} />
        <Button title="Sign in" kind="outline" onPress={() => router.push("/sign-in")} />
        <Pressable accessibilityRole="button" onPress={() => router.push("/tours")} style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.white, borderRadius: 16, padding: 12, marginTop: 4 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.teal, alignItems: "center", justifyContent: "center" }}><Icon name="play" size={18} color={C.forest} /></View>
          <View style={{ flex: 1 }}><T.strong>Explore the 3D tours first</T.strong><T.label>No account needed</T.label></View>
          <Icon name="chevron" size={18} color={C.muted} />
        </Pressable>
        <View style={{ marginTop: "auto", gap: 8, alignItems: "center" }}>
          <Text style={{ fontFamily: F.body, color: C.onDark, fontSize: 14 }}>Want to sell for Markjob?{" "}
            <Text accessibilityRole="link" onPress={() => router.push("/marketers")} style={{ fontFamily: F.bold, color: C.white, textDecorationLine: "underline" }}>Become a marketer</Text>
          </Text>
          <Text accessibilityRole="link" onPress={() => router.push("/careers")} style={{ fontFamily: F.bold, color: C.white, fontSize: 14, textDecorationLine: "underline" }}>Careers</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}
