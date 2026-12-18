import { Image, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import type { Tour } from "@/lib/tours";
import { C, F } from "@/lib/theme";
import { Icon } from "./Icon";

export function PlayDot({ size = 38 }: { size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.teal, alignItems: "center", justifyContent: "center" }}><Icon name="play" size={size * 0.45} color={C.forest} /></View>;
}

export function TourCard({ t, height = 128 }: { t: Tour; height?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${t.title}, ${t.soon ? "coming soon" : t.meta}`} disabled={t.soon} onPress={() => router.push(`/tours/${t.id}`)} style={{ flex: 1 }}>
      <View style={{ height, borderRadius: 14, overflow: "hidden", backgroundColor: "#CFE3D9" }}>
        {t.image ? <Image source={t.image} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
        {t.soon ? (
          <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(13,46,34,0.55)", alignItems: "center", justifyContent: "center" }}>
            <View style={{ backgroundColor: C.white, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}><Text style={{ fontFamily: F.semi, fontSize: 12, color: C.forest }}>Coming soon</Text></View>
          </View>
        ) : (
          <>
            {t.badge ? <View style={{ position: "absolute", top: 8, left: 8, backgroundColor: "rgba(13,46,34,0.8)", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 }}><Text style={{ fontFamily: F.semi, fontSize: 12, color: C.white }}>{t.badge}</Text></View> : null}
            <View style={{ position: "absolute", left: 8, bottom: 8 }}><PlayDot /></View>
          </>
        )}
      </View>
      <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.ink, marginTop: 8 }}>{t.title}</Text>
      <Text style={{ fontFamily: F.body, fontSize: 12.5, color: C.muted }}>{t.soon ? "Coming soon" : t.meta}</Text>
    </Pressable>
  );
}
