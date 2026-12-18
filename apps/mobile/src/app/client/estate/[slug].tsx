import { Image, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { BackHeader, Button, Card, ErrorBox, Loading, Screen, SectionTitle, T } from "@/components/ui";
import { useApi } from "@/lib/useApi";
import { naira } from "@/lib/format";
import { WEB_URL } from "@/lib/config";
import type { Plan, PropertyType } from "@/lib/types";
import { C } from "@/lib/theme";

type D = { estate: { id: string; slug: string; name: string; location: string; description: string; heroImage: string | null; propertyTypes: PropertyType[]; plans: Plan[] }; plotStats: Record<string, number>; availableSizes: { sizeSqm: number; count: number }[] };

export default function EstateDetail() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data, error, loading, reload } = useApi<D>(`/v1/estates/${slug}`, { auth: false });
  const e = data?.estate;
  return (
    <Screen>
      <BackHeader title={e?.name ?? "Estate"} />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : e && data && (
        <>
          <View style={{ height: 190, borderRadius: 16, overflow: "hidden", backgroundColor: "#CFE3D9" }}>
            {e.heroImage ? <Image source={{ uri: `${WEB_URL}${e.heroImage}` }} style={{ width: "100%", height: "100%" }} accessibilityLabel={e.name} /> : null}
          </View>
          <T.label>{e.location}</T.label>
          <T.body numberOfLines={6}>{e.description}</T.body>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title="3D tours" kind="outline" onPress={() => router.push("/tours")} style={{ flex: 1 }} />
            <Button title="Estate map" kind="outline" onPress={() => router.push("/tours/map")} style={{ flex: 1 }} />
          </View>
          <SectionTitle title="Choose what to buy" />
          {e.propertyTypes.map((p) => (
            <Card key={p.id} onPress={() => router.push(`/client/buy/${p.id}?estate=${e.slug}`)} accessibilityLabel={p.name} style={{ gap: 4 }}>
              <T.strong>{p.name}</T.strong>
              <T.label>{p.kind === "LAND" ? `${data.plotStats.AVAILABLE ?? 0} plots available · ${data.availableSizes.map((s) => `${s.sizeSqm} m²`).join(", ")}` : p.bedrooms ? `${p.bedrooms} bedrooms` : p.kind.toLowerCase()}</T.label>
              <T.body style={{ color: C.forest, fontWeight: "600" }}>{p.price === null ? "Price on request" : p.kind === "LAND" ? `${naira(p.price)} per m²` : naira(p.price)}</T.body>
            </Card>
          ))}
          <SectionTitle title="Payment plans" />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {e.plans.map((p) => <Card key={p.id} style={{ minWidth: "30%", flex: 1, padding: 10, alignItems: "center" }}><T.strong>{p.months ? `${p.months} months` : "Outright"}</T.strong><T.label>{p.months ? `${p.depositPercent}% deposit` : "Pay once"}</T.label></Card>)}
          </View>
        </>
      )}
    </Screen>
  );
}
