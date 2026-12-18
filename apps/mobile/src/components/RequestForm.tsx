import { useMemo, useState } from "react";
import { router } from "expo-router";
import { LABELS, UNIT_STATUSES } from "@markjob/shared";
import { Button, Card, ErrorBox, Field, Notice, Segmented, Select, T } from "@/components/ui";
import { FilePick } from "@/components/FilePick";
import { api, appendFile, type PickedFile } from "@/lib/api";
import { useForm } from "@/lib/form";
import { naira } from "@/lib/format";
import { REQUEST_TYPES, type RequestOptions } from "@/lib/sales";

type Kind = (typeof REQUEST_TYPES)[number][0];
type Init = Record<string, string | number | null | undefined>;
const s = (v: unknown) => (v == null ? "" : String(v));

/** New client, new sale, payment received or status change. Sent for a manager to approve. */
export function RequestForm({ options, initialType = "NEW_SALE", initial, resubmitId }: { options: RequestOptions; initialType?: Kind; initial?: Init; resubmitId?: string }) {
  const [type, setType] = useState<Kind>(initialType);
  const estate = options.estates.find((e) => e.units.length) ?? options.estates[0];
  const [proof, setProof] = useState<PickedFile | null>(null);
  const f = useForm({
    firstName: s(initial?.firstName), lastName: s(initial?.lastName), email: s(initial?.email), phone: s(initial?.phone), address: s(initial?.address),
    clientId: s(initial?.clientId), target: s(initial?.target) || "UNIT", unitId: s(initial?.unitId), plotId: s(initial?.plotId), planId: s(initial?.planId), agreedPrice: s(initial?.agreedPrice),
    holdingId: s(initial?.holdingId), amount: s(initial?.amount), paidOn: s(initial?.paidOn).slice(0, 10) || new Date().toISOString().slice(0, 10), method: s(initial?.method) || "BANK_TRANSFER", bankReference: s(initial?.bankReference),
    toStatus: s(initial?.toStatus), reason: s(initial?.reason), note: s(initial?.note),
  });
  const v = f.values;
  const unitOpts = useMemo(() => (estate?.units ?? []).filter((u) => type === "STATUS_CHANGE" || u.status === "AVAILABLE" || u.id === v.unitId)
    .map((u) => ({ value: u.id, label: u.label, sub: type === "STATUS_CHANGE" ? LABELS[u.status] : undefined, group: u.label.split(" – ")[0] })), [estate, type, v.unitId]);
  const holding = options.holdings.find((h) => h.id === v.holdingId);

  const send = () => f.submit(async (x) => {
    const pick: Record<string, (keyof typeof x)[]> = {
      NEW_CLIENT: ["firstName", "lastName", "email", "phone", "address", "note"],
      NEW_SALE: ["clientId", "target", x.target === "UNIT" ? "unitId" : "plotId", "planId", "agreedPrice", "note"],
      PAYMENT: ["holdingId", "amount", "paidOn", "method", "bankReference", "note"],
      STATUS_CHANGE: ["target", x.target === "UNIT" ? "unitId" : "plotId", "toStatus", "reason"],
    };
    const fd = new FormData();
    fd.append("type", type);
    for (const k of pick[type]) fd.append(k, k === "amount" || k === "agreedPrice" ? x[k].replace(/\D/g, "") : x[k]);
    if (proof) await appendFile(fd, "proof", proof);
    const r = await api<{ id: string }>(resubmitId ? `/v1/requests/${resubmitId}` : "/v1/requests", { method: resubmitId ? "PUT" : "POST", form: fd });
    router.replace(`/sales/requests/${r.id}?sent=1`);
  });

  return (
    <>
      {!resubmitId ? <Segmented label="What are you recording?" value={type} onChange={(t) => { setType(t); f.setErrors({}); f.setError(""); }} options={REQUEST_TYPES} /> : null}
      {type === "NEW_CLIENT" ? (
        <>
          <Field label="First name" value={v.firstName} onChangeText={f.set("firstName")} error={f.errors.firstName} />
          <Field label="Last name" value={v.lastName} onChangeText={f.set("lastName")} error={f.errors.lastName} />
          <Field label="Email" value={v.email} onChangeText={f.set("email")} keyboardType="email-address" autoCapitalize="none" error={f.errors.email} />
          <Field label="Phone" value={v.phone} onChangeText={f.set("phone")} keyboardType="phone-pad" error={f.errors.phone} />
          <Field label="Address (optional)" value={v.address} onChangeText={f.set("address")} />
        </>
      ) : null}
      {type === "NEW_SALE" || type === "STATUS_CHANGE" ? (
        <>
          <Segmented label="Building unit or land plot" value={v.target} onChange={f.set("target")} options={[["UNIT", "Building unit"], ["PLOT", "Land plot"]]} />
          {v.target === "UNIT"
            ? <Select label="Unit" value={v.unitId} onChange={f.set("unitId")} options={unitOpts} searchable placeholder="Choose a unit" error={f.errors.unitId} />
            : <Select label="Plot" value={v.plotId} onChange={f.set("plotId")} searchable placeholder="Choose a plot" error={f.errors.plotId} options={(estate?.plots ?? []).map((p) => ({ value: p.id, label: `Plot ${p.number}`, sub: `${p.sizeSqm} m²` }))} />}
        </>
      ) : null}
      {type === "NEW_SALE" ? (
        <>
          <Select label="Client" value={v.clientId} onChange={f.set("clientId")} searchable placeholder="Choose a client" error={f.errors.clientId}
            options={options.clients.map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}`, sub: c.email }))} />
          {!options.clients.length ? <Notice tone="warn" text="No clients yet. Send a “New client” request first." /> : null}
          <Select label="Payment plan" value={v.planId} onChange={f.set("planId")} error={f.errors.planId}
            options={(estate?.plans ?? []).map((p) => ({ value: p.id, label: p.name, sub: p.months ? `${p.depositPercent}% deposit` : "Pay once" }))} />
          <Field label={`Agreed price (₦)${v.target === "PLOT" ? ", optional" : ""}`} value={v.agreedPrice} onChangeText={f.set("agreedPrice")} keyboardType="number-pad" error={f.errors.agreedPrice} />
        </>
      ) : null}
      {type === "PAYMENT" ? (
        <>
          <Select label="Purchase" value={v.holdingId} onChange={f.set("holdingId")} searchable placeholder="Choose the client's purchase" error={f.errors.holdingId}
            options={options.holdings.map((h) => ({ value: h.id, label: `${h.user.firstName} ${h.user.lastName}`, sub: `${h.unitLabel.split(" · ").pop()} · balance ${naira(h.balance)}` }))} />
          <Field label="Amount paid (₦)" value={v.amount} onChangeText={f.set("amount")} keyboardType="number-pad" error={f.errors.amount} hint={holding ? `Balance ${naira(holding.balance)}` : undefined} />
          <Field label="Date paid (YYYY-MM-DD)" value={v.paidOn} onChangeText={f.set("paidOn")} error={f.errors.paidOn} />
          <Segmented label="How it was paid" value={v.method} onChange={f.set("method")} options={[["BANK_TRANSFER", "Transfer"], ["POS", "POS"], ["CHEQUE", "Cheque"], ["CASH", "Cash"]]} />
          <Field label="Bank or POS reference" value={v.bankReference} onChangeText={f.set("bankReference")} />
          <FilePick label={`Proof of payment${v.method === "CASH" ? " (optional for cash)" : ""}`} value={proof} onChange={setProof} error={f.errors.proof} hint={resubmitId ? "Leave empty to keep the one already sent" : undefined} />
          <Card style={{ backgroundColor: "#FDF0D9", borderColor: "#F0C98A" }}><T.label style={{ color: "#7A4A05" }}>Clients always pay Markjob directly. Never collect cash for Markjob yourself.</T.label></Card>
        </>
      ) : null}
      {type === "STATUS_CHANGE" ? (
        <>
          <Select label="New status" value={v.toStatus} onChange={f.set("toStatus")} error={f.errors.toStatus}
            options={(v.target === "UNIT" ? UNIT_STATUSES : (["AVAILABLE", "RESERVED", "SOLD"] as const)).map((x) => ({ value: x, label: LABELS[x] ?? x }))} />
          <Field label="Reason" value={v.reason} onChangeText={f.set("reason")} multiline error={f.errors.reason} />
          <T.label>A manager checks this first, then the MD approves it. Only the MD can change a status.</T.label>
        </>
      ) : null}
      {type !== "STATUS_CHANGE" ? <Field label="Note for the manager (optional)" value={v.note} onChangeText={f.set("note")} multiline /> : null}
      {f.error ? <ErrorBox message={f.error} /> : null}
      <Button title={resubmitId ? "Send again for approval" : "Send for approval"} loading={f.busy} onPress={send} />
    </>
  );
}
