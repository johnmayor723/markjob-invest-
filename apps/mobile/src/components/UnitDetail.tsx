import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { LABELS, UNIT_STATUSES } from "@markjob/shared";
import { Button, Card, ErrorBox, Field, List, ListRow, Loading, Notice, Segmented, Status, T } from "@/components/ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { date, naira } from "@/lib/format";

type P = { id: string; firstName: string; lastName: string };
type D = {
  unit: { id: string; label: string; status: string; estate: { name: string }; block: { id: string; name: string; code: string }; type: { name: string } };
  full: boolean;
  current?: null | { reference: string; status: string; source: string; purchasePrice: number; totalPayable: number; amountPaid: number; balance: number; user: P & { phone: string }; soldBy: P | null; plan: { name: string } };
  events?: { id: string; type: string; fromStatus: string | null; toStatus: string | null; note: string | null; createdAt: string; actor: { firstName: string; lastName: string } | null }[];
};
const EV: Record<string, string> = { RESERVED: "Reserved", DEPOSIT_PAID: "Deposit paid, unit sold", FULLY_PAID: "Paid in full", RELEASED: "Released", STATUS_CHANGED: "Status changed", PAYMENT_REVERSED: "Payment reversed" };

export function UnitDetail({ id, canEdit, sales }: { id: string; canEdit?: boolean; sales?: boolean }) {
  const { data: d, error, loading, reload } = useApi<D>(`/v1/assets/units/${id}`);
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, setBusy] = useState(false);
  if (loading) return <Loading />;
  if (error || !d) return <ErrorBox message={error ?? "Not found"} onRetry={reload} />;
  const c = d.current;
  return (
    <>
      <Card style={{ gap: 4 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
          <View style={{ flex: 1 }}><T.label>{d.unit.estate.name} · {d.unit.type.name} · {d.unit.block.code}</T.label><T.h1 style={{ fontSize: 22 }}>{d.unit.label}</T.h1></View>
          <Status value={d.unit.status} />
        </View>
      </Card>
      {!d.full ? (
        <Card><T.body>{d.unit.status === "AVAILABLE" ? "Available to sell. Send a “New sale” request to reserve it for your client." : "This unit isn't available."}</T.body></Card>
      ) : c ? (
        <List>
          <ListRow first title="Owner" sub={`${c.user.firstName} ${c.user.lastName} · ${c.user.phone}`} />
          <ListRow title="Sold by" sub={`${c.soldBy ? `${c.soldBy.firstName} ${c.soldBy.lastName}` : "House sale"} · ${c.source === "OFFICE" ? "office sale" : "online"}`} />
          <ListRow title="Price · paid" sub={`${naira(c.purchasePrice)} · ${naira(c.amountPaid)} paid, ${naira(c.balance)} left`} right={<Status value={c.status} />} />
        </List>
      ) : <Card><T.label>Nobody holds this unit.</T.label></Card>}
      {canEdit ? (
        <Card style={{ gap: 10 }}>
          <T.h2>Change status</T.h2>
          <T.label>Only the MD can do this. Every change is recorded.</T.label>
          <Segmented label="Status" value={status || d.unit.status} onChange={setStatus} options={UNIT_STATUSES.map((s) => [s, LABELS[s]])} />
          <Field label="Reason" value={note} onChangeText={setNote} placeholder="e.g. Keys handed over 12 Dec" />
          {msg.err ? <ErrorBox message={msg.err} /> : null}
          {msg.ok ? <Notice text={msg.ok} /> : null}
          <Button title="Save status" kind="dark" loading={busy} disabled={!status || status === d.unit.status || note.trim().length < 3} onPress={async () => {
            setBusy(true); setMsg({});
            try { await api(`/v1/assets/units/${id}`, { method: "PATCH", json: { status, note } }); setMsg({ ok: "Status saved." }); setNote(""); reload(); }
            catch (e) { setMsg({ err: (e as Error).message }); }
            setBusy(false);
          }} />
        </Card>
      ) : sales ? (
        <View style={{ gap: 8 }}>
          {d.unit.status === "AVAILABLE" ? <Button title="Record a sale" onPress={() => router.push("/sales/new?type=NEW_SALE")} /> : null}
          <Button title="Request a status change" kind="outline" onPress={() => router.push("/sales/new?type=STATUS_CHANGE")} />
        </View>
      ) : null}
      {d.events?.length ? (
        <Card style={{ gap: 10 }}>
          <T.h2>History</T.h2>
          {d.events.map((e) => (
            <View key={e.id} style={{ borderLeftWidth: 2, borderLeftColor: "#1FB38E", paddingLeft: 10 }}>
              <T.strong>{EV[e.type] ?? e.type}{e.fromStatus && e.toStatus ? ` · ${LABELS[e.fromStatus]} → ${LABELS[e.toStatus]}` : ""}</T.strong>
              <T.label>{date(e.createdAt, true)}{e.actor ? ` · by ${e.actor.firstName} ${e.actor.lastName}` : " · automatic"}</T.label>
              {e.note ? <T.body>{e.note}</T.body> : null}
            </View>
          ))}
        </Card>
      ) : null}
    </>
  );
}
