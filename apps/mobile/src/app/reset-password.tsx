import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { BackHeader, Button, ErrorBox, Field, Notice, Screen, T } from "@/components/ui";
import { api } from "@/lib/api";
import { useForm } from "@/lib/form";
import { C } from "@/lib/theme";

/** Opened from the email link (markjob://reset-password?token=…), for a reset or an account someone created for you. */
export default function ResetPassword() {
  const { token = "", welcome } = useLocalSearchParams<{ token?: string; welcome?: string }>();
  const f = useForm({ password: "", confirm: "" });
  const [done, setDone] = useState(false);
  const short = f.values.password.length > 0 && f.values.password.length < 8;
  const mismatch = f.values.confirm.length > 0 && f.values.confirm !== f.values.password;
  return (
    <Screen>
      <BackHeader title="" />
      <T.h1 style={{ fontSize: 27 }}>{welcome ? "Welcome to Markjob" : "Choose a new password"}</T.h1>
      <T.body style={{ color: C.muted }}>{welcome ? "An account was created for you. Choose a password to sign in." : "Pick something you don't use anywhere else."}</T.body>
      {!token ? <ErrorBox message="This link is missing its code. Open the link from your email again." /> : null}
      <Field label="New password" value={f.values.password} onChangeText={f.set("password")} secureTextEntry autoComplete="new-password" error={short ? "At least 8 characters" : f.errors.password} />
      <Field label="Confirm password" value={f.values.confirm} onChangeText={f.set("confirm")} secureTextEntry autoComplete="new-password" error={mismatch ? "Passwords don't match" : undefined} />
      {f.error ? <ErrorBox message={f.error} /> : null}
      {done ? <Notice text="Password saved. You can sign in now." /> : null}
      <Button title={done ? "Sign in" : "Save password"} loading={f.busy} disabled={!done && (!token || short || mismatch || !f.values.confirm)}
        onPress={() => (done ? router.replace("/sign-in") : f.submit(async (v) => { await api("/v1/auth/reset-password", { json: { token, password: v.password }, auth: false }); setDone(true); }))} />
      {welcome ? <T.label style={{ textAlign: "center" }}>This link works for 7 days.</T.label> : null}
    </Screen>
  );
}
