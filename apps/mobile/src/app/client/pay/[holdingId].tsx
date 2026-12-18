import { useState } from "react";
import { Alert, Platform, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { BackHeader, Button, Card, ErrorBox, Field, Loading, Notice, Screen, Segmented, T } from "@/components/ui";
import { FilePick } from "@/components/FilePick";
import { api, appendFile, type PickedFile } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { naira } from "@/lib/format";
import type { HoldingSummary } from "@/lib/types";

const confirmAsync = (title: string, msg: string) =>
  Platform.OS === "web" ? Promise.resolve(globalThis.confirm?.(`${title}\n\n${msg}`) ?? true)
    : new Promise<boolean>((res) => Alert.alert(title, msg, [{ text: "Decline", style: "cancel", onPress: () => res(false) }, { text: "Pay", onPress: () => res(true) }]));

export default function Pay() {
  const { holdingId, first } = useLocalSearchParams<{ holdingId: string; first?: string }>();
  const { data, error, loading, reload } = useApi<{ holding: HoldingSummary }>(`/v1/me/holdings/${holdingId}`);
  const h = data?.holding;
  const [method, setMethod] = useState<"card" | "transfer">("card");
  const [amount, setAmount] = useState("");
  const [ref, setRef] = useState("");
  const [proof, setProof] = useState<PickedFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");
  const due = h?.status === "PENDING_DEPOSIT" ? h.instalments[0].amount - h.instalments[0].paidAmount : h?.nextInstalment?.amount ?? 0;
  const value = Number(amount.replace(/\D/g, "")) || due;

  const payCard = async () => {
    setBusy(true); setErr("");
    try {
      const r = await api<{ reference: string; authorizationUrl: string; mock?: boolean }>("/v1/payments/initialize", { json: { holdingId, amount: value } });
      if (r.mock) {
        // Development without Paystack keys: a test checkout instead of the real one
        const ok = await confirmAsync("Test checkout", `Pay ${naira(value)}? (Paystack isn't connected yet, so this is a test payment.)`);
        await api(`/v1/payments/mock/${r.reference}/complete`, { json: { outcome: ok ? "success" : "fail" } });
      } else {
        await WebBrowser.openBrowserAsync(r.authorizationUrl);
      }
      const v = await api<{ payment: { status: string } }>(`/v1/payments/verify/${r.reference}`);
      if (v.payment.status === "SUCCESS") setDone(`Payment of ${naira(value)} received. Your receipt is in Documents.`);
      else if (v.payment.status === "FAILED") setErr("The payment didn't go through. You haven't been charged.");
      else setDone("We're confirming your payment. You'll see it here shortly.");
      reload();
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  const payTransfer = async () => {
    if (!proof) return setErr("Attach your transfer receipt");
    setBusy(true); setErr("");
    try {
      const fd = new FormData();
      fd.append("holdingId", String(holdingId)); fd.append("amount", String(value)); fd.append("bankReference", ref);
      await appendFile(fd, "proof", proof);
      await api("/v1/payments/bank-transfer", { form: fd });
      setDone("Thanks. We'll confirm your transfer within one working day and send your receipt.");
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  return (
    <Screen>
      <BackHeader title="Make a payment" />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : h && (
        <>
          {first ? <Notice text="Reserved! Pay your deposit within 48 hours to secure it." /> : null}
          <Card>
            <T.label>{h.unitLabel.split(" · ").pop()} · {h.status === "PENDING_DEPOSIT" ? "deposit" : h.nextInstalment?.label ?? "balance"}</T.label>
            <T.big style={{ fontSize: 30 }}>{naira(value)}</T.big>
            <T.label>Balance {naira(h.balance)}</T.label>
          </Card>
          {done ? (
            <>
              <Notice text={done} />
              <Button title="Back to my property" onPress={() => router.replace(`/client/holding/${h.id}`)} />
            </>
          ) : (
            <>
              <Segmented label="How to pay" value={method} onChange={setMethod} options={[["card", "Card or bank (Paystack)"], ["transfer", "Bank transfer"]]} />
              <Field label="Amount (₦)" value={amount} onChangeText={setAmount} keyboardType="number-pad" placeholder={String(due)} hint={`Suggested: ${naira(due)}`} />
              {method === "transfer" ? (
                <>
                  <Card style={{ backgroundColor: "#FBFAF6" }}>
                    <T.label>Pay to Markjob Real Estate Ltd</T.label>
                    <T.strong>[BANK] · [ACCOUNT NUMBER]</T.strong>
                    <T.label>Use reference {h.reference}</T.label>
                  </Card>
                  <Field label="Your transfer reference (optional)" value={ref} onChangeText={setRef} />
                  <FilePick label="Transfer receipt" value={proof} onChange={setProof} />
                </>
              ) : null}
              {err ? <ErrorBox message={err} /> : null}
              <Button title={method === "card" ? `Pay ${naira(value)}` : "Send for confirmation"} loading={busy} onPress={method === "card" ? payCard : payTransfer} />
              <View style={{ alignItems: "center" }}><T.label>{method === "card" ? "Secured by Paystack. Markjob never asks for your PIN." : "We confirm transfers within one working day."}</T.label></View>
            </>
          )}
        </>
      )}
    </Screen>
  );
}
