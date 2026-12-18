import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { BackHeader, Button, ErrorBox, Field, Notice, Screen, T } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useForm } from "@/lib/form";
import { C, F } from "@/lib/theme";

export default function SignUp() {
  const { agent, ref } = useLocalSearchParams<{ agent?: string; ref?: string }>();
  const { signUp } = useAuth();
  const [agree, setAgree] = useState(false);
  const f = useForm({ firstName: "", lastName: "", email: "", phone: "", password: "", referralCode: ref ?? "", agentCode: agent ?? "" });
  return (
    <Screen>
      <BackHeader title="" />
      <T.h1 style={{ fontSize: 27 }}>Create your account</T.h1>
      <T.body style={{ color: C.muted }}>Start investing in a few minutes.</T.body>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="First name" value={f.values.firstName} onChangeText={f.set("firstName")} autoComplete="given-name" error={f.errors.firstName} /></View>
        <View style={{ flex: 1 }}><Field label="Last name" value={f.values.lastName} onChangeText={f.set("lastName")} autoComplete="family-name" error={f.errors.lastName} /></View>
      </View>
      <Field label="Email" value={f.values.email} onChangeText={f.set("email")} keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={f.errors.email} />
      <Field label="Phone" value={f.values.phone} onChangeText={f.set("phone")} keyboardType="phone-pad" autoComplete="tel" error={f.errors.phone} hint="We'll text you a code to confirm it" />
      <Field label="Password" value={f.values.password} onChangeText={f.set("password")} secureTextEntry autoComplete="new-password" error={f.errors.password} hint="At least 8 characters" />
      {agent ? <Notice text={`Marketer code ${agent.toUpperCase()}: your marketer will look after your account.`} /> : <Field label="Referral or marketer code (optional)" value={f.values.referralCode} onChangeText={f.set("referralCode")} autoCapitalize="characters" error={f.errors.referralCode} />}
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agree }} onPress={() => setAgree(!agree)} style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
        <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: C.forest, backgroundColor: agree ? C.forest : C.white, alignItems: "center", justifyContent: "center" }}>{agree ? <Text style={{ color: C.white, fontSize: 13 }}>✓</Text> : null}</View>
        <Text style={{ flex: 1, fontFamily: F.body, fontSize: 13.5, color: C.ink }}>I agree to Markjob's terms and privacy policy.</Text>
      </Pressable>
      {f.error && !Object.keys(f.errors).length ? <ErrorBox message={f.error} /> : null}
      <Button title="Create account" disabled={!agree} loading={f.busy} onPress={() => f.submit(async (v) => {
        const body = { ...v, email: v.email.trim() };
        // A code typed in the referral box may be a marketer's sales code (MJA-/MJS-)
        if (!agent && /^MJ[AS]-/i.test(v.referralCode)) { body.agentCode = v.referralCode; body.referralCode = ""; }
        await signUp(body);
        router.replace("/verify-phone");
      })} />
      <Text style={{ textAlign: "center", fontFamily: F.body, fontSize: 14 }}>Already have an account? <Text accessibilityRole="link" onPress={() => router.replace("/sign-in")} style={{ fontFamily: F.bold, color: C.green }}>Sign in</Text></Text>
    </Screen>
  );
}
