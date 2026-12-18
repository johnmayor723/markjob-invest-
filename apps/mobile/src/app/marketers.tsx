import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { BackHeader, Button, Card, ErrorBox, Field, Screen, T } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useForm } from "@/lib/form";
import { C, F } from "@/lib/theme";

const STEPS = ["Apply: it takes two minutes", "Upload your ID and add your bank details", "Markjob reviews your account", "Share your link and earn on every client payment"];

export default function Marketers() {
  const { marketerApply } = useAuth();
  const [agree, setAgree] = useState(false);
  const f = useForm({ firstName: "", lastName: "", email: "", phone: "", password: "", region: "", experience: "" });
  return (
    <Screen>
      <BackHeader title="Become a marketer" />
      <Card dark style={{ gap: 6 }}>
        <T.h1 light style={{ fontSize: 22 }}>Earn by connecting buyers to documented land</T.h1>
        <T.label style={{ color: C.onDark }}>Your clients pay Markjob directly; you earn commission on every payment they make.</T.label>
      </Card>
      {STEPS.map((s, i) => (
        <View key={s} style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.teal, alignItems: "center", justifyContent: "center" }}><Text style={{ fontFamily: F.bold, color: C.forest }}>{i + 1}</Text></View>
          <T.body style={{ flex: 1 }}>{s}</T.body>
        </View>
      ))}
      <T.h2 style={{ marginTop: 8 }}>Apply</T.h2>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="First name" value={f.values.firstName} onChangeText={f.set("firstName")} error={f.errors.firstName} /></View>
        <View style={{ flex: 1 }}><Field label="Last name" value={f.values.lastName} onChangeText={f.set("lastName")} error={f.errors.lastName} /></View>
      </View>
      <Field label="Email" value={f.values.email} onChangeText={f.set("email")} keyboardType="email-address" autoCapitalize="none" error={f.errors.email} />
      <Field label="Phone" value={f.values.phone} onChangeText={f.set("phone")} keyboardType="phone-pad" error={f.errors.phone} />
      <Field label="Password" value={f.values.password} onChangeText={f.set("password")} secureTextEntry hint="At least 8 characters" error={f.errors.password} />
      <Field label="Where you sell (optional)" value={f.values.region} onChangeText={f.set("region")} placeholder="e.g. Lekki, Abuja, UK diaspora" />
      <Field label="Sales experience (optional)" value={f.values.experience} onChangeText={f.set("experience")} multiline />
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agree }} onPress={() => setAgree(!agree)} style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: C.forest, backgroundColor: agree ? C.forest : C.white, alignItems: "center", justifyContent: "center" }}>{agree ? <Text style={{ color: C.white }}>✓</Text> : null}</View>
        <Text style={{ flex: 1, fontFamily: F.body, fontSize: 13.5 }}>I agree to Markjob's terms and privacy policy, and to being contacted about my application.</Text>
      </Pressable>
      {f.error ? <ErrorBox message={f.error} /> : null}
      <Button title="Apply and continue" disabled={!agree} loading={f.busy} onPress={() => f.submit(async (v) => { await marketerApply({ ...v, email: v.email.trim() }); router.replace("/sales/onboarding"); })} />
    </Screen>
  );
}
