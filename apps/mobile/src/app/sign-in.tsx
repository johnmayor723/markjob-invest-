import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { BackHeader, Button, ErrorBox, Field, Screen, T } from "@/components/ui";
import { homeFor, useAuth } from "@/lib/auth";
import { useForm } from "@/lib/form";
import { C, F } from "@/lib/theme";

export default function SignIn() {
  const { signIn } = useAuth();
  const f = useForm({ email: "", password: "" });
  return (
    <Screen>
      <BackHeader title="" />
      <T.h1 style={{ fontSize: 27 }}>Welcome back</T.h1>
      <T.body style={{ color: C.muted }}>Clients, staff and marketers all sign in here. You'll land in the right place.</T.body>
      <Field label="Email" value={f.values.email} onChangeText={f.set("email")} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="username" error={f.errors.email} />
      <Field label="Password" value={f.values.password} onChangeText={f.set("password")} secureTextEntry autoComplete="current-password" textContentType="password" error={f.errors.password} />
      <Pressable accessibilityRole="link" onPress={() => router.push("/forgot-password")} hitSlop={8}><Text style={{ fontFamily: F.semi, color: C.green, fontSize: 14 }}>Forgot password?</Text></Pressable>
      {f.error && !Object.keys(f.errors).length ? <ErrorBox message={f.error} /> : null}
      <Button title="Sign in" loading={f.busy} onPress={() => f.submit(async (v) => { const u = await signIn(v.email.trim(), v.password); router.replace(homeFor(u.role)); })} />
      <View style={{ alignItems: "center", gap: 8, marginTop: 8 }}>
        <Text style={{ fontFamily: F.body, fontSize: 14 }}>New to Markjob? <Text accessibilityRole="link" onPress={() => router.replace("/sign-up")} style={{ fontFamily: F.bold, color: C.green }}>Open an investor account</Text></Text>
      </View>
    </Screen>
  );
}
