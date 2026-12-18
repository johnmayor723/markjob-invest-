import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { BackHeader, Button, Card, ErrorBox, Loading, Notice, Screen, SectionTitle, Segmented, Select, T } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/useApi";
import { naira } from "@/lib/format";
import type { Plan, PropertyType } from "@/lib/types";
import { C, F } from "@/lib/theme";

type Quote = { propertyType: PropertyType; price: number | null; plans: Plan[] };
type Units = { types: { id: string; name: string; blocks: { id: string; label: string; code: string; units: { id: string; number: number; status: string; label: string }[] }[] }[] };
type Plots = { plots: { id: string; number: number; sizeSqm: number; status: string }[] };

const UNIT_TONE: Record<string, [string, string]> = { AVAILABLE: [C.mint, C.tealDark], RESERVED: [C.amberBg, C.amber], SOLD: [C.blueBg, C.blue] };

export default function Buy() {
  const { typeId, estate } = useLocalSearchParams<{ typeId: string; estate: string }>();
  const { user } = useAuth();
  const [unitId, setUnitId] = useState("");
  const [plotId, setPlotId] = useState("");
  const [planId, setPlanId] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const q = useApi<Quote>(`/v1/property-types/${typeId}/quote${plotId ? `?plotId=${plotId}` : ""}`, { auth: false });
  const land = q.data?.propertyType.kind === "LAND";
  const units = useApi<Units>(q.data && !land ? `/v1/estates/${estate}/units?propertyTypeId=${typeId}` : null, { auth: false });
  const plots = useApi<Plots>(land ? `/v1/estates/${estate}/plots?status=AVAILABLE` : null, { auth: false });
  const [size, setSize] = useState("all");
  const sizes = useMemo(() => [...new Set(plots.data?.plots.map((p) => p.sizeSqm))].sort((a, b) => a - b), [plots.data]);
  const plan = q.data?.plans.find((p) => p.id === planId);
  const price = q.data?.price ?? null;
  const total = price && plan ? Math.round(price * (1 + plan.markupPercent / 100)) : null;
  const kycOk = user?.kycStatus === "PENDING" || user?.kycStatus === "APPROVED";

  const reserve = async () => {
    setBusy(true); setErr("");
    try {
      const r = await api<{ holding: { id: string } }>("/v1/me/holdings", { json: { propertyTypeId: typeId, planId, ...(land ? { plotId } : { unitId }) } });
      router.replace(`/client/pay/${r.holding.id}?first=1`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };

  return (
    <Screen>
      <BackHeader title={q.data?.propertyType.name ?? "Buy"} />
      {q.loading ? <Loading /> : q.error ? <ErrorBox message={q.error} onRetry={q.reload} /> : q.data && (
        <>
          {land ? (
            <>
              <SectionTitle title="Choose your plot" />
              {plots.loading ? <Loading /> : (
                <>
                  <Segmented label="Plot size" value={size} onChange={setSize} options={[["all", "All sizes"], ...sizes.map((s) => [String(s), `${s} m²`] as [string, string])]} />
                  <Select label="Plot" value={plotId} onChange={setPlotId} searchable placeholder="Choose a plot number"
                    options={(plots.data?.plots ?? []).filter((p) => size === "all" || String(p.sizeSqm) === size).map((p) => ({ value: p.id, label: `Plot ${p.number}`, sub: `${p.sizeSqm} m²` }))} />
                  <Button title="See plots on the 3D estate map" kind="outline" onPress={() => router.push("/tours/map")} />
                </>
              )}
            </>
          ) : (
            <>
              <SectionTitle title="Choose your unit" />
              <T.label>Green units are available. Tap one to choose it.</T.label>
              {units.loading ? <Loading /> : units.data?.types.flatMap((t) => t.blocks).map((b) => (
                <Card key={b.id} style={{ gap: 8 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}><T.strong>{b.label}</T.strong><T.label>{b.code}</T.label></View>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    {b.units.map((u) => {
                      const [bg, fg] = UNIT_TONE[u.status] ?? [C.greyBg, C.grey];
                      const on = unitId === u.id;
                      return (
                        <Pressable key={u.id} disabled={u.status !== "AVAILABLE"} onPress={() => setUnitId(u.id)} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: u.status !== "AVAILABLE" }}
                          accessibilityLabel={`${u.label}, ${u.status.toLowerCase().replace("_", " ")}`}
                          style={{ minWidth: 46, height: 44, paddingHorizontal: 8, borderRadius: 10, backgroundColor: bg, alignItems: "center", justifyContent: "center", borderWidth: on ? 2 : 0, borderColor: C.forest }}>
                          <Text style={{ fontFamily: F.bold, color: fg }}>{b.units.length === 1 ? "Villa" : u.number}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </Card>
              ))}
            </>
          )}

          <SectionTitle title="Payment plan" />
          <Segmented label="Payment plan" value={planId} onChange={setPlanId} options={q.data.plans.map((p) => [p.id, p.months ? `${p.months} months · ${p.depositPercent}% deposit` : "Outright"])} />

          <Card style={{ gap: 6 }}>
            <T.label>Price</T.label>
            <T.big>{price === null ? (land && !plotId ? "Choose a plot" : "Price on request") : naira(price)}</T.big>
            {total && plan ? <T.label>{plan.months ? `Total ${naira(total)} · deposit ${naira(Math.round((total * plan.depositPercent) / 100))}` : "Pay once"}</T.label> : null}
          </Card>
          {price === null && !land ? (
            <Notice tone="warn" text="This home is priced on request. Book a visit or speak to a Markjob marketer, who can reserve it for you." />
          ) : null}
          {!kycOk ? <Notice tone="warn" text="Complete your ID check before you reserve. It takes two minutes." /> : null}
          {err ? <ErrorBox message={err} /> : null}
          {!kycOk ? <Button title="Upload your ID" kind="dark" onPress={() => router.push("/kyc")} /> : price === null && !land ? (
            <Button title="Book a visit" onPress={() => router.push("/book-visit")} />
          ) : (
            <Button title="Reserve and pay" loading={busy} disabled={!planId || (land ? !plotId : !unitId)} onPress={reserve} />
          )}
          <T.label style={{ textAlign: "center" }}>Reservations are held for 48 hours while you pay the deposit.</T.label>
        </>
      )}
    </Screen>
  );
}
