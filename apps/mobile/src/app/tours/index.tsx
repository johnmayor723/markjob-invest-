import { useState } from "react";
import { Image, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Segmented, T } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { TourCard } from "@/components/TourCard";
import { GROUPS, TOURS, TOUR_IMG } from "@/lib/tours";
import { useAuth } from "@/lib/auth";
import { C, F } from "@/lib/theme";

const pairs = <X,>(xs: X[]) => xs.reduce<X[][]>((a, x, i) => (i % 2 ? a[a.length - 1].push(x) : a.push([x]), a), []);

export default function ToursLanding() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<"all" | "estate" | "homes" | "interiors">("all");
  const groups = GROUPS.filter((g) => filter === "all" || g.id === filter);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.sand }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ height: 440, backgroundColor: C.forest }}>
        <Image source={TOUR_IMG.boulevard} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="cover" accessibilityLabel="Aerial view of Heirs Garden's main boulevard" />
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 260, backgroundColor: "rgba(13,46,34,0.78)" }} />
        <SafeAreaView edges={["top"]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingTop: 6 }}>
            <Image source={require("../../../assets/logo-h.png")} style={{ width: 140, height: 26 }} resizeMode="contain" accessibilityLabel="Markjob" />
            {user ? null : <Button title="Sign in" onPress={() => router.push("/sign-in")} style={{ minHeight: 40, paddingHorizontal: 16 }} />}
          </View>
        </SafeAreaView>
        <View style={{ position: "absolute", left: 20, right: 20, bottom: 20, gap: 10 }}>
          <View style={{ alignSelf: "flex-start", backgroundColor: C.teal, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}><Text style={{ fontFamily: F.semi, fontSize: 12, color: C.forest }}>3D tour · 2 min</Text></View>
          <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 30, lineHeight: 34, color: C.white }}>Fly over Heirs Garden</Text>
          <Text style={{ fontFamily: F.body, fontSize: 15, color: "#D7E6DF" }}>Walk the streets, step inside the homes and pick your unit, all from your phone.</Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button title="Play the tour" icon={<Icon name="play" size={16} color={C.forest} />} onPress={() => router.push("/tours/flyover")} style={{ flex: 1 }} />
            <Button title="Estate map" kind="ghostLight" onPress={() => router.push("/tours/map")} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
      <View style={{ backgroundColor: C.forest, paddingHorizontal: 16, paddingBottom: 14 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Segmented label="Show tours" value={filter} onChange={setFilter} options={[["all", "All tours"], ["estate", "Estate"], ["homes", "Homes"], ["interiors", "Interiors"]]} />
        </ScrollView>
      </View>
      <View style={{ padding: 16, gap: 24 }}>
        {groups.map((g) => (
          <View key={g.id} style={{ gap: 10 }}>
            <View><T.h2 style={{ fontSize: 18 }}>{g.title}</T.h2><T.label>{g.sub}</T.label></View>
            {pairs(TOURS.filter((t) => t.group === g.id)).map((row) => (
              <View key={row[0].id} style={{ flexDirection: "row", gap: 10 }}>
                {row.map((t) => <TourCard key={t.id} t={t} height={g.id === "interiors" ? 110 : 128} />)}
                {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
              </View>
            ))}
          </View>
        ))}
        <View style={{ backgroundColor: C.forest, borderRadius: 16, padding: 16, gap: 10 }}>
          <Text style={{ fontFamily: F.display, fontSize: 18, color: C.white }}>Like what you see?</Text>
          <Text style={{ fontFamily: F.body, fontSize: 14, color: C.onDark }}>Book a free site inspection, or reserve a unit in the app.</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title="Reserve a unit" onPress={() => router.push(user ? "/client/estates" : "/sign-up")} style={{ flex: 1 }} />
            <Button title="Book a visit" kind="ghostLight" onPress={() => router.push("/book-visit")} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
