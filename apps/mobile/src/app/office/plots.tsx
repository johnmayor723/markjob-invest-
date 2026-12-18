import { useState } from "react";
import { View } from "react-native";
import { LABELS } from "@markjob/shared";
import { BackHeader, Button, Card, ErrorBox, Field, List, ListRow, Screen, Status, T } from "@/components/ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { date, naira } from "@/lib/format";

type Audit = {
  plot: { number: number; sizeSqm: number; status: string; estate: { name: string } };
  current: null | { reference: string; status: string; purchasePrice: number; amountPaid: number; balance: number; user: { firstName: string; lastName: string; phone: string; kycStatus: string }; soldBy: { firstName: string; lastName: string; sellerProfile: { code: string } | null } | null; plan: { name: string } };
  events: { id: string; type: string; fromStatus: string | null; toStatus: string | null; note: string | null; createdAt: string; actor: { firstName: string; lastName: string } | null }[];
};

export default function PlotAudit() {
  const estates = useApi<{ estates: { id: string; name: string }[] }>("/v1/admin/estates");
  const [n, setN] = useState("");
  const [a, setA] = useState<Audit | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const estateId = estates.data?.estates[0]?.id;
  const look = async () => {
    setBusy(true); setErr(""); setA(null);
    try { setA(await api<Audit>(`/v1/admin/plots/lookup?estateId=${estateId}&number=${n.trim()}`)); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  return (
    <Screen>
      <BackHeader title="Plot audit" />
      <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-end" }}>
        <View style={{ flex: 1 }}><Field label={`Plot number · ${estates.data?.estates[0]?.name ?? ""}`} value={n} onChangeText={setN} keyboardType="number-pad" onSubmitEditing={look} /></View>
        <Button title="Look up" loading={busy} disabled={!n || !estateId} onPress={look} />
      </View>
      {err ? <ErrorBox message={err} /> : null}
      {a ? (
        <>
          <Card style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <View><T.label>{a.plot.estate.name}</T.label><T.h1>Plot {a.plot.number}</T.h1><T.label>{a.plot.sizeSqm} m²</T.label></View>
            <Status value={a.plot.status} />
          </Card>
          {a.current ? (
            <List>
              <ListRow first title="Owner" sub={`${a.current.user.firstName} ${a.current.user.lastName} · ${a.current.user.phone}`} right={<Status value={a.current.user.kycStatus} />} />
              <ListRow title="Sold by" sub={a.current.soldBy ? `${a.current.soldBy.firstName} ${a.current.soldBy.lastName} · ${a.current.soldBy.sellerProfile?.code ?? ""}` : "House sale"} />
              <ListRow title="Purchase" sub={`${a.current.plan.name} · ${naira(a.current.purchasePrice)} · ${naira(a.current.amountPaid)} paid, ${naira(a.current.balance)} left`} right={<Status value={a.current.status} />} />
            </List>
          ) : <Card><T.label>Nobody holds this plot.</T.label></Card>}
          <Card style={{ gap: 10 }}>
            <T.h2>History</T.h2>
            {a.events.length ? a.events.map((e) => (
              <View key={e.id} style={{ borderLeftWidth: 2, borderLeftColor: "#1FB38E", paddingLeft: 10 }}>
                <T.strong>{e.type.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}{e.fromStatus && e.toStatus ? ` · ${LABELS[e.fromStatus]} → ${LABELS[e.toStatus]}` : ""}</T.strong>
                <T.label>{date(e.createdAt, true)}{e.actor ? ` · by ${e.actor.firstName} ${e.actor.lastName}` : " · automatic"}</T.label>
                {e.note ? <T.body>{e.note}</T.body> : null}
              </View>
            )) : <T.label>No changes recorded yet.</T.label>}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
