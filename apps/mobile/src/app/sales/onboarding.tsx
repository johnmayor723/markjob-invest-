import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { BackHeader, Button, Card, ErrorBox, Field, Loading, Notice, Screen, T } from "@/components/ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { useForm } from "@/lib/form";
import type { AgentMe } from "@/lib/sales";
import { C, F } from "@/lib/theme";

export default function Onboarding() {
  const { data, loading, reload } = useApi<AgentMe>("/v1/agent/me");
  const p = data?.seller.sellerProfile;
  const [agree, setAgree] = useState(false);
  const f = useForm({ bankName: "", accountNumber: "", accountName: "", region: "" });
  const idStep = data?.onboarding.steps.find((s) => s.key === "id");
  return (
    <Screen>
      <BackHeader title="Onboarding" />
      {loading || !data || !p ? <Loading /> : (
        <>
          <Card dark style={{ gap: 4 }}>
            <T.h1 light style={{ fontSize: 19 }}>{data.onboarding.steps.filter((s) => s.done).length} of {data.onboarding.steps.length} steps done</T.h1>
            <T.label style={{ color: C.onDark }}>Finish these and Markjob will review your account, usually within two working days.</T.label>
          </Card>
          <Card style={{ gap: 10 }}>
            {data.onboarding.steps.map((s, i) => (
              <View key={s.key} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: s.done ? C.teal : C.white, borderWidth: s.done ? 0 : 2, borderColor: C.lineDark }}>
                  <Text style={{ fontFamily: F.bold, color: s.done ? C.forest : C.muted }}>{s.done ? "✓" : i + 1}</Text>
                </View>
                <T.body style={{ flex: 1 }}>{s.label}</T.body>
              </View>
            ))}
          </Card>
          <T.h2>Identity check</T.h2>
          {idStep?.done ? <Notice text={idStep.approved ? "Your ID is approved." : "Your ID has been sent and is being checked."} /> : <Button title="Upload your ID" kind="dark" onPress={() => router.push("/kyc")} />}
          <T.h2>Payout details and agreement</T.h2>
          {p.agreementAcceptedAt && p.accountNumber ? <Notice text={`Saved: ${p.bankName} ••••${p.accountNumber.slice(-4)}. Agreement accepted.`} /> : (
            <>
              <Field label="Bank" value={f.values.bankName} onChangeText={f.set("bankName")} placeholder="e.g. GTBank" error={f.errors.bankName} />
              <Field label="Account number" value={f.values.accountNumber} onChangeText={f.set("accountNumber")} keyboardType="number-pad" maxLength={10} error={f.errors.accountNumber} />
              <Field label="Account name" value={f.values.accountName || `${data.seller.firstName} ${data.seller.lastName}`} onChangeText={f.set("accountName")} error={f.errors.accountName} />
              <Card style={{ backgroundColor: "#FBFAF6", gap: 4 }}>
                <T.strong>Marketer agreement (summary)</T.strong>
                <T.label style={{ color: C.amber }}>DRAFT: Markjob to supply the final agreement text and commission terms.</T.label>
                <T.label>• You are an independent marketer, not a Markjob employee.{"\n"}• You earn {p.commissionRate}% of each client payment Markjob confirms.{"\n"}• Clients always pay Markjob directly. Never collect money yourself.{"\n"}• Markjob can suspend your account for misconduct and void commission on reversed payments.</T.label>
              </Card>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agree }} onPress={() => setAgree(!agree)} style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: C.forest, backgroundColor: agree ? C.forest : C.white, alignItems: "center", justifyContent: "center" }}>{agree ? <Text style={{ color: C.white }}>✓</Text> : null}</View>
                <Text style={{ flex: 1, fontFamily: F.body, fontSize: 13.5 }}>I accept the Markjob independent marketer agreement.</Text>
              </Pressable>
              {f.error ? <ErrorBox message={f.error} /> : null}
              <Button title="Save" loading={f.busy} disabled={!agree} onPress={() => f.submit(async (v) => {
                await api("/v1/agent/onboarding", { method: "PUT", json: { ...v, accountName: v.accountName || `${data.seller.firstName} ${data.seller.lastName}`, acceptAgreement: true } });
                reload();
              })} />
            </>
          )}
          <T.h2>Approval</T.h2>
          <T.body style={{ color: C.muted }}>{p.status === "ACTIVE" ? "Approved. You're ready to sell." : "Once the steps above are done, Markjob reviews your account. We may call you first."}</T.body>
          {p.status === "ACTIVE" ? <Button title="Go to the sales portal" onPress={() => router.replace("/sales")} /> : null}
        </>
      )}
    </Screen>
  );
}
