import { View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { LABELS } from "@markjob/shared";
import { Button, Card, Status, T } from "@/components/ui";
import { api } from "@/lib/api";
import { date, naira, time } from "@/lib/format";
import { NOTE_LABEL, type RequestDetail } from "@/lib/sales";
import { C } from "@/lib/theme";

const METHOD: Record<string, string> = { BANK_TRANSFER: "Bank transfer", POS: "POS", CHEQUE: "Cheque", CASH: "Cash" };

/** Opens a payment proof through a short-lived signed link (the in-app browser has no session). */
async function openProof(id: string) {
  const { url } = await api<{ url: string }>(`/v1/requests/${id}/proof-link`);
  await WebBrowser.openBrowserAsync(url);
}

export function RequestView({ r }: { r: RequestDetail }) {
  const d = r.data;
  const rows: [string, string][] = [];
  if (r.type === "NEW_CLIENT") rows.push(["Name", `${d.firstName} ${d.lastName}`], ["Email", String(d.email)], ["Phone", String(d.phone)]);
  if (r.client && r.type !== "NEW_CLIENT") rows.push(["Client", `${r.client.firstName} ${r.client.lastName}`]);
  if (r.unit) rows.push(["Unit", `${r.unit.label} · ${LABELS[r.unit.status] ?? r.unit.status}`]);
  if (r.plot) rows.push(["Plot", `Plot ${r.plot.number} · ${r.plot.sizeSqm} m² · ${LABELS[r.plot.status] ?? r.plot.status}`]);
  if (r.type === "NEW_SALE") rows.push(["Plan", r.plan?.name ?? ""], ["Agreed price", d.agreedPrice ? naira(Number(d.agreedPrice)) : "List price"]);
  if (r.type === "PAYMENT") {
    if (r.holding) rows.push(["Purchase", r.holding.unitLabel.split(" · ").pop() ?? ""], ["Balance now", naira(r.holding.totalPayable - r.holding.amountPaid)]);
    rows.push(["Amount", naira(Number(d.amount))], ["Paid on", date(String(d.paidOn), true)], ["Method", METHOD[String(d.method)] ?? String(d.method)], ["Reference", String(d.bankReference || "None")]);
  }
  if (r.type === "STATUS_CHANGE") rows.push(["Change to", LABELS[String(d.toStatus)] ?? String(d.toStatus)], ["Reason", String(d.reason)]);
  return (
    <>
      <Card style={{ gap: 6 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
          <T.eyebrow style={{ flex: 1 }}>{LABELS[r.type]} · {r.reference}</T.eyebrow>
          <Status value={r.status} />
        </View>
        <T.h2 style={{ fontSize: 19 }}>{r.title}</T.h2>
        <T.label>Sent by {r.submittedBy?.firstName} {r.submittedBy?.lastName} · {date(r.createdAt)} {time(r.createdAt)}</T.label>
        {r.status === "APPROVED" ? <T.label>{r.mdReviewedAt ? "Reviewed by the MD" : "Waiting for MD review"}</T.label> : null}
        {r.mdQueried ? <T.label style={{ color: C.amber, fontWeight: "700" }}>MD query open</T.label> : null}
        <View style={{ borderTopWidth: 1, borderTopColor: C.greyBg, marginTop: 6, paddingTop: 8, gap: 8 }}>
          {rows.map(([k, val]) => <View key={k}><T.label>{k}</T.label><T.strong>{val}</T.strong></View>)}
        </View>
        {r.proofFile ? <Button title="Open proof of payment" kind="outline" onPress={() => openProof(r.id)} style={{ marginTop: 6 }} /> : null}
      </Card>
      <Card style={{ gap: 10 }}>
        <T.h2>History</T.h2>
        {r.notes.map((n) => (
          <View key={n.id} style={{ borderLeftWidth: 2, borderLeftColor: /QUER|REJECT|REVERS/.test(n.action) ? "#C2410C" : C.teal, paddingLeft: 10 }}>
            <T.strong>{NOTE_LABEL[n.action] ?? n.action}</T.strong>
            <T.label>{n.author.firstName} {n.author.lastName} · {date(n.createdAt)} {time(n.createdAt)}</T.label>
            {n.body ? <T.body>{n.body}</T.body> : null}
          </View>
        ))}
      </Card>
    </>
  );
}
