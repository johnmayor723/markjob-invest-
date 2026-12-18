import { Image, View } from "react-native";
import { router } from "expo-router";
import { Button, Card, Chip, ErrorBox, Header, Loading, Screen, T } from "@/components/ui";
import { useApi } from "@/lib/useApi";
import { WEB_URL } from "@/lib/config";
import type { Estate } from "@/lib/types";
import { C } from "@/lib/theme";

export default function Estates() {
  const { data, error, loading, refreshing, reload } = useApi<{ estates: Estate[] }>("/v1/estates", { auth: false });
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      <Header eyebrow="Markjob Real Estate" title="Estates" />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data?.estates.map((e) => (
        <Card key={e.id} style={{ gap: 10 }}>
          <View style={{ height: 160, borderRadius: 12, overflow: "hidden", backgroundColor: "#CFE3D9" }}>
            {e.heroImage ? <Image source={{ uri: `${WEB_URL}${e.heroImage}` }} style={{ width: "100%", height: "100%" }} accessibilityLabel={e.name} /> : null}
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
            <View style={{ flex: 1 }}><T.h2>{e.name}</T.h2><T.label>{e.location}</T.label></View>
            <Chip label={e.status === "OFF_PLAN" ? "Selling now" : e.status.replace(/_/g, " ").toLowerCase()} />
          </View>
          <T.body style={{ color: C.muted }} numberOfLines={3}>{e.summary}</T.body>
          <T.label>{e.availablePlots} plots available · {e.propertyTypes?.map((p) => p.name).join(", ")}</T.label>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title="View estate" onPress={() => router.push(`/client/estate/${e.slug}`)} style={{ flex: 1 }} />
            <Button title="3D tour" kind="outline" onPress={() => router.push("/tours")} style={{ flex: 1 }} />
          </View>
        </Card>
      ))}
      <Card onPress={() => router.push("/book-visit")} accessibilityLabel="Book a site inspection">
        <T.strong>Book a site inspection</T.strong>
        <T.label>Choose a day and our team will call to confirm.</T.label>
      </Card>
    </Screen>
  );
}
