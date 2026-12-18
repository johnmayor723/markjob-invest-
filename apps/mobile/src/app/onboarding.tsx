import { useRef, useState } from "react";
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, T } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { store } from "@/lib/storage";
import { C, F } from "@/lib/theme";

const PAGES = [
  { img: require("../../assets/tours/boulevard.jpg"), eyebrow: "Documented land and homes", title: "Own a piece of Heirs Garden", body: "Surveyed plots, flats, terraces and duplexes on the Lagos–Badagry Expressway, with your offer letter, contract and receipts in one place." },
  { img: require("../../assets/tours/duplex.jpg"), eyebrow: "Flexible payment", title: "Pay outright or over 6 to 12 months", body: "Choose a plan, pay by card or transfer, and see exactly what's paid and what's next. Your deed is released when you finish." },
  { img: require("../../assets/tours/gate.jpg"), eyebrow: "3D tours", title: "Walk through before you buy", body: "Fly over the estate, walk the streets and step inside the homes from your phone, then reserve the unit you like." },
];

export default function Onboarding() {
  const { width } = useWindowDimensions();
  const ref = useRef<ScrollViewInstance>(null);
  const [i, setI] = useState(0);
  const finish = async () => { await store.set("mj_onboarded", "1"); router.replace("/welcome"); };
  const go = (n: number) => { ref.current?.scrollTo({ x: n * width, animated: true }); setI(n); };
  return (
    <View style={{ flex: 1, backgroundColor: C.sand }}>
      <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}>
        {PAGES.map((p) => (
          <View key={p.title} style={{ width, flex: 1 }}>
            <Image source={p.img} style={{ width, height: "56%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
            <View style={{ padding: 24, gap: 10 }}>
              <T.eyebrow>{p.eyebrow}</T.eyebrow>
              <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 28, lineHeight: 33, color: C.forest }}>{p.title}</Text>
              <T.body style={{ color: C.muted, fontSize: 16, lineHeight: 24 }}>{p.body}</T.body>
            </View>
          </View>
        ))}
      </ScrollView>
      <SafeAreaView edges={["top"]} style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingTop: 6 }}>
          <Image source={require("../../assets/logo-h.png")} style={{ width: 140, height: 26 }} resizeMode="contain" accessibilityLabel="Markjob" />
          <Pressable accessibilityRole="button" onPress={finish} hitSlop={12} style={{ padding: 10 }}><Text style={{ fontFamily: F.bold, color: C.white, fontSize: 15 }}>Skip</Text></Pressable>
        </View>
      </SafeAreaView>
      <SafeAreaView edges={["bottom"]} style={{ paddingHorizontal: 24, paddingBottom: 16, gap: 18 }}>
        <View accessibilityLabel={`Page ${i + 1} of 3`} style={{ flexDirection: "row", gap: 6 }}>
          {PAGES.map((_, k) => <View key={k} style={{ height: 6, borderRadius: 3, width: k === i ? 22 : 6, backgroundColor: k === i ? C.teal : C.lineDark }} />)}
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          {i > 0 ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => go(i - 1)} style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 1.5, borderColor: C.forest, alignItems: "center", justifyContent: "center" }}>
              <Icon name="back" color={C.forest} />
            </Pressable>
          ) : null}
          <Button title={i === 2 ? "Get started" : "Next"} onPress={() => (i === 2 ? finish() : go(i + 1))} style={{ flex: 1 }} />
        </View>
      </SafeAreaView>
    </View>
  );
}
