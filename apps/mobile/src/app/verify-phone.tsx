import { useEffect, useRef, useState } from "react";
import { Pressable, Text, TextInput, View, type TextInputInstance } from "react-native";
import { router } from "expo-router";
import { BackHeader, Button, ErrorBox, Screen, T } from "@/components/ui";
import { api } from "@/lib/api";
import { homeFor, useAuth } from "@/lib/auth";
import { C, F } from "@/lib/theme";

const mask = (p: string) => (p.length > 6 ? `${p.slice(0, 4)} ••• ${p.slice(-4)}` : p);

export default function VerifyPhone() {
  const { user, reload } = useAuth();
  const [code, setCode] = useState("");
  const [wait, setWait] = useState(0);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<TextInputInstance>(null);

  const send = async () => {
    setErr("");
    try {
      const r = await api<{ resendIn?: number; alreadyVerified?: boolean }>("/v1/auth/phone/send", { json: {} });
      if (r.alreadyVerified) return done();
      setWait(r.resendIn ?? 60);
    } catch (e) { setErr((e as Error).message); }
  };
  const done = async () => { const u = await reload(); router.replace(homeFor(u?.role)); };
  useEffect(() => { send(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);

  const verify = async (c = code) => {
    if (c.length !== 6) return;
    setBusy(true); setErr("");
    try { await api("/v1/auth/phone/verify", { json: { code: c } }); await done(); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  };

  return (
    <Screen>
      <BackHeader title="" />
      <T.h1 style={{ fontSize: 27 }}>Check your phone</T.h1>
      <T.body style={{ color: C.muted }}>We sent a 6-digit code to {mask(user?.phone ?? "your phone")}.</T.body>
      <Pressable accessibilityLabel={`Verification code, ${code.length} of 6 digits entered`} onPress={() => input.current?.focus()} style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
        {Array.from({ length: 6 }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 58, borderRadius: 12, borderWidth: i === code.length ? 2 : 1, borderColor: i === code.length ? C.forest : C.lineDark, backgroundColor: C.white, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontFamily: F.bold, fontSize: 24, color: C.ink }}>{code[i] ?? ""}</Text>
          </View>
        ))}
      </Pressable>
      <TextInput ref={input} value={code} autoFocus keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="sms-otp" maxLength={6}
        onChangeText={(t) => { const c = t.replace(/\D/g, "").slice(0, 6); setCode(c); if (c.length === 6) verify(c); }}
        style={{ position: "absolute", opacity: 0, height: 1, width: 1 }} accessibilityLabel="Verification code" />
      {err ? <ErrorBox message={err} /> : null}
      <T.body style={{ color: C.muted }}>{wait > 0 ? `Didn't get it? You can resend in 0:${String(wait).padStart(2, "0")}` : "Didn't get it?"}</T.body>
      {wait <= 0 ? <Pressable accessibilityRole="button" onPress={send}><Text style={{ fontFamily: F.semi, color: C.green, fontSize: 15 }}>Send a new code</Text></Pressable> : null}
      <Button title="Verify" loading={busy} disabled={code.length !== 6} onPress={() => verify()} style={{ marginTop: 12 }} />
      <Pressable accessibilityRole="button" onPress={done} style={{ alignItems: "center", padding: 10 }}><Text style={{ fontFamily: F.semi, color: C.muted, fontSize: 14 }}>Do this later</Text></Pressable>
    </Screen>
  );
}
