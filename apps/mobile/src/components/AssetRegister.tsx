import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { LABELS } from "@markjob/shared";
import { Card, ErrorBox, Grid, Kpi, Loading, Segmented, T } from "@/components/ui";
import { useApi } from "@/lib/useApi";
import { naira } from "@/lib/format";
import { C, F } from "@/lib/theme";

type Unit = { id: string; number: number; status: string; label: string; pending: boolean };
type Type = { id: string; code: string; name: string; unitsPerBlock: number; unitWord: string; totalUnits: number; counts: Record<string, number>; costPerUnit?: number; blocks: { id: string; label: string; code: string; units: Unit[] }[] };
export const UNIT_COLORS: Record<string, [string, string]> = {
  AVAILABLE: [C.mint, C.tealDark], RESERVED: [C.amberBg, C.amber], SOLD: [C.blueBg, C.blue], ALLOCATED: ["#E7E0F3", "#4A2C7A"], HANDED_OVER: ["#14213D", C.white], NOT_RELEASED: [C.greyBg, C.grey],
};

/** All blocks and units, coloured by status. `base` is where a unit opens. */
export function AssetRegister({ base }: { base: string }) {
  const { data, error, loading, reload } = useApi<{ estate: { name: string } | null; types: Type[] }>("/v1/assets");
  const [code, setCode] = useState("");
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data?.estate) return <T.label>No asset register yet.</T.label>;
  const types = data.types;
  const cur = types.find((t) => t.code === code) ?? types[0];
  const all = types.reduce((n, t) => n + t.totalUnits, 0);
  const avail = types.reduce((n, t) => n + (t.counts.AVAILABLE ?? 0), 0);
  return (
    <>
      <Grid>
        <Kpi label="Units" value={String(all)} sub={`in ${types.reduce((n, t) => n + t.blocks.length, 0)} blocks`} />
        <Kpi label="Available" value={String(avail)} sub="to sell now" />
      </Grid>
      <Segmented label="Building type" value={cur.code} onChange={setCode} options={types.map((t) => [t.code, `${t.name.split(" (")[0]} · ${t.totalUnits}`])} />
      <Card style={{ gap: 4 }}>
        <T.strong>{cur.name}</T.strong>
        <T.label>{cur.blocks.length} blocks · {cur.unitsPerBlock} per block · {cur.counts.AVAILABLE ?? 0} of {cur.totalUnits} available</T.label>
        {cur.costPerUnit ? <T.label>Build cost per unit (2017 estimate): {naira(cur.costPerUnit)}</T.label> : null}
      </Card>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {Object.entries(UNIT_COLORS).map(([k, [bg]]) => <View key={k} style={{ flexDirection: "row", alignItems: "center", gap: 5 }}><View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: bg, borderWidth: 1, borderColor: C.line }} /><T.label>{LABELS[k]}</T.label></View>)}
      </View>
      {cur.blocks.map((b) => (
        <Card key={b.id} style={{ gap: 8, padding: 12 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}><T.strong>{b.label}</T.strong><T.label>{b.code}</T.label></View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {b.units.map((u) => {
              const [bg, fg] = UNIT_COLORS[u.status] ?? UNIT_COLORS.NOT_RELEASED;
              return (
                <Pressable key={u.id} accessibilityRole="button" accessibilityLabel={`${u.label}, ${LABELS[u.status]}${u.pending ? ", request pending" : ""}`} onPress={() => router.push(`${base}/${u.id}`)}
                  style={{ minWidth: 46, height: 42, paddingHorizontal: 8, borderRadius: 10, backgroundColor: bg, alignItems: "center", justifyContent: "center", borderWidth: u.pending ? 2 : 0, borderColor: "#C2410C", borderStyle: "dashed" }}>
                  <Text style={{ fontFamily: F.bold, color: fg }}>{cur.unitsPerBlock === 1 ? cur.unitWord : u.number}</Text>
                </Pressable>
              );
            })}
          </View>
        </Card>
      ))}
    </>
  );
}
