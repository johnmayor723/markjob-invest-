import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useVideoPlayer, VideoView } from "expo-video";
import * as WebBrowser from "expo-web-browser";
import { Button } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { TOURS, vid, type Scene } from "@/lib/tours";
import { WEB_URL } from "@/lib/config";
import { useAuth } from "@/lib/auth";
import { C, F } from "@/lib/theme";

const glass = { backgroundColor: "rgba(0,0,0,0.45)", width: 44, height: 44, borderRadius: 22, alignItems: "center" as const, justifyContent: "center" as const };

export default function TourPlayer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const tour = TOURS.find((t) => t.id === id);
  const scenes = tour?.scenes;
  const [sceneId, setSceneId] = useState<string>(scenes ? (scenes.find((s) => s.id === id)?.id ?? scenes[0].id) : "");
  const scene: Scene | undefined = scenes?.find((s) => s.id === sceneId);
  const source = scene ? vid(scene.video) : tour?.video ? vid(tour.video) : null;
  const player = useVideoPlayer(source, (p) => { p.loop = true; p.muted = true; p.play(); });
  useEffect(() => { if (source) { player.replace(source); player.play(); } }, [source, player]);

  if (!tour) return <SafeAreaView style={{ flex: 1, backgroundColor: "#000", padding: 24 }}><Text style={{ color: C.white }}>Tour not found.</Text></SafeAreaView>;

  if (tour.web) {
    return (
      <View style={{ flex: 1, backgroundColor: C.forest }}>
        <Image source={tour.image!} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
        <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(13,46,34,0.55)" }} />
        <SafeAreaView style={{ flex: 1, padding: 16 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close tour" onPress={() => router.back()} style={glass}><Icon name="back" color={C.white} /></Pressable>
          <View style={{ marginTop: "auto", gap: 12 }}>
            <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 28, color: C.white }}>{tour.title}</Text>
            <Text style={{ fontFamily: F.body, fontSize: 15, color: "#D7E6DF" }}>Walk around the building in the interactive 3D estate. Drag to look around, pinch to zoom.</Text>
            <Button title="Open the 3D walkthrough" onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}${tour.web}`)} />
            <Button title="Reserve this home" kind="ghostLight" onPress={() => router.push(user ? `/client/estates` : "/sign-up")} />
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      {/* Still picture shows while the video loads, or if it can't play */}
      {(scene?.image ?? tour.image) ? <Image source={(scene?.image ?? tour.image)!} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      {source ? (
        <VideoView player={player} style={{ position: "absolute", width: "100%", height: "100%" }} contentFit="cover" nativeControls={false} accessibilityLabel={`${tour.title}${scene ? `, ${scene.title}` : ""} video`} />
      ) : null}
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 300, backgroundColor: "rgba(0,0,0,0.55)" }} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingTop: 6 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close tour" onPress={() => (router.canGoBack() ? router.back() : router.replace("/tours"))} style={glass}><Icon name="back" color={C.white} /></Pressable>
          <View style={{ alignItems: "center", flex: 1 }}>
            <Text style={{ fontFamily: F.bold, color: C.white, fontSize: 15 }} numberOfLines={1}>{scenes ? "4-bed detached duplex" : tour.title}</Text>
            <Text style={{ fontFamily: F.body, color: "#D7E6DF", fontSize: 12 }}>{scene ? `${scene.floor} · ${scene.title}` : tour.meta}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Full screen" onPress={() => player.playing ? player.pause() : player.play()} style={glass}><Icon name="expand" color={C.white} size={20} /></Pressable>
        </View>

        {scene?.links.map((l) => (
          <Pressable key={l.to + l.label} accessibilityRole="button" accessibilityLabel={`Go to ${l.label}`} onPress={() => setSceneId(l.to)}
            style={{ position: "absolute", left: `${l.x * 100}%`, top: `${l.y * 100}%`, flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: "rgba(255,255,255,0.9)", borderWidth: 3, borderColor: C.teal }} />
            <View style={{ backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}><Text style={{ fontFamily: F.semi, color: C.white, fontSize: 12 }}>{l.label}</Text></View>
          </Pressable>
        ))}

        <View style={{ marginTop: "auto", padding: 16, gap: 12 }}>
          {scenes ? (
            <>
              <View style={{ flexDirection: "row", gap: 8, justifyContent: "center" }}>
                {(["Ground floor", "First floor", "Outside"] as const).map((fl) => {
                  const on = scene?.floor === fl;
                  return (
                    <Pressable key={fl} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setSceneId(scenes.find((s) => s.floor === fl)!.id)}
                      style={{ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: on ? C.teal : "rgba(255,255,255,0.15)" }}>
                      <Text style={{ fontFamily: F.semi, fontSize: 13, color: on ? C.forest : C.white }}>{fl}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {scenes.map((s) => (
                  <Pressable key={s.id} accessibilityRole="button" accessibilityState={{ selected: s.id === sceneId }} accessibilityLabel={s.title} onPress={() => setSceneId(s.id)} style={{ width: 86 }}>
                    <Image source={s.image} style={{ width: 86, height: 58, borderRadius: 10, borderWidth: s.id === sceneId ? 2 : 0, borderColor: C.teal }} />
                    <Text style={{ fontFamily: F.semi, color: C.white, fontSize: 12, marginTop: 4 }}>{s.title}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          ) : null}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title={player.muted ? "Sound on" : "Sound off"} kind="ghostLight" onPress={() => { player.muted = !player.muted; }} style={{ flex: 1, minHeight: 44 }} />
            <Button title={tour.propertySlug ? "Reserve this home" : "Explore homes"} onPress={() => router.push(user ? "/client/estates" : "/sign-up")} style={{ flex: 1.4, minHeight: 44 }} />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
