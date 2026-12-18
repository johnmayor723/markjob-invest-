import { Image, Pressable, Text, useWindowDimensions, View } from "react-native";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { BackHeader, Button, List, ListRow, Screen, T } from "@/components/ui";
import { PlayDot } from "@/components/TourCard";
import { MAP_STOPS, TOUR_IMG } from "@/lib/tours";
import { WEB_URL } from "@/lib/config";
import { C, F } from "@/lib/theme";

export default function EstateMap() {
  const { width } = useWindowDimensions();
  const w = Math.min(width, 520) - 32;
  const h = w * (1000 / 888);
  const open = (tour: string) => (tour === "plots" ? WebBrowser.openBrowserAsync(`${WEB_URL}/tour/`) : router.push(`/tours/${tour}`));
  return (
    <Screen>
      <BackHeader title="Heirs Garden map" />
      <View style={{ width: w, height: h, borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: C.line, backgroundColor: C.white }}>
        <Image source={TOUR_IMG.layout} style={{ width: w, height: h }} resizeMode="contain" accessibilityLabel="Heirs Garden plot layout" />
        {MAP_STOPS.map((s) => (
          <Pressable key={s.n} accessibilityRole="button" accessibilityLabel={`Tour stop ${s.n}: ${s.title}`} onPress={() => open(s.tour)}
            style={{ position: "absolute", left: s.x * w - 18, top: s.y * h - 18, width: 36, height: 36, borderRadius: 18, backgroundColor: C.forest, borderWidth: 3, borderColor: C.teal, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontFamily: F.display, color: C.white }}>{s.n}</Text>
          </Pressable>
        ))}
      </View>
      <T.label>Tap a number to start the tour from there.</T.label>
      <List>
        {MAP_STOPS.map((s, i) => <ListRow key={s.n} first={i === 0} title={`${s.n}. ${s.title}`} sub={s.sub} right={<PlayDot size={32} />} onPress={() => open(s.tour)} />)}
      </List>
      <Button title="Open the interactive 3D estate" kind="outline" onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/tour/`)} />
    </Screen>
  );
}
