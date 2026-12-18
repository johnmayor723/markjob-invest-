import { useState } from "react";
import { router } from "expo-router";
import { BackHeader, Button, ErrorBox, Field, Notice, Screen, T } from "@/components/ui";
import { api } from "@/lib/api";
import { useForm } from "@/lib/form";
import { C } from "@/lib/theme";

export default function Forgot() {
  const f = useForm({ email: "" });
  const [sent, setSent] = useState(false);
  return (
    <Screen>
      <BackHeader title="" />
      <T.h1 style={{ fontSize: 27 }}>Reset your password</T.h1>
      <T.body style={{ color: C.muted }}>Enter your email and we'll send you a reset link.</T.body>
      <Field label="Email" value={f.values.email} onChangeText={f.set("email")} keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={f.errors.email} />
      {f.error && !f.errors.email ? <ErrorBox message={f.error} /> : null}
      <Button title="Send reset link" loading={f.busy} onPress={() => f.submit(async (v) => { await api("/v1/auth/forgot-password", { json: { email: v.email.trim() }, auth: false }); setSent(true); })} />
      {sent ? <Notice text="Check your inbox. If an account uses this email, a link is on its way. It works for one hour." /> : null}
      <Button title="Back to sign in" kind="outline" onPress={() => router.replace("/sign-in")} />
    </Screen>
  );
}
