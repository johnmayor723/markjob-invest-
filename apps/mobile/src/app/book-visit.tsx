import { useState } from "react";
import { BackHeader, Button, ErrorBox, Field, Notice, Screen, Segmented, T } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useForm } from "@/lib/form";
import { C } from "@/lib/theme";

/** Next four Saturdays, when inspections run */
const saturdays = () => Array.from({ length: 4 }, (_, i) => {
  const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7) + i * 7); d.setHours(10, 0, 0, 0);
  return [d.toISOString(), d.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" })] as [string, string];
});

export default function BookVisit() {
  const { user } = useAuth();
  const days = saturdays();
  const [day, setDay] = useState(days[0][0]);
  const [done, setDone] = useState(false);
  const f = useForm({ name: user ? `${user.firstName} ${user.lastName}` : "", phone: user?.phone ?? "", email: user?.email ?? "", message: "" });
  return (
    <Screen>
      <BackHeader title="Book a site inspection" />
      {done ? <Notice text="Booked. Our team will call to confirm your visit and pickup point." /> : (
        <>
          <T.body style={{ color: C.muted }}>Inspections run on Saturdays at 10am, with free transport from our Ajah office.</T.body>
          <Segmented label="Day" value={day} onChange={setDay} options={days} />
          <Field label="Your name" value={f.values.name} onChangeText={f.set("name")} error={f.errors.name} />
          <Field label="Phone" value={f.values.phone} onChangeText={f.set("phone")} keyboardType="phone-pad" error={f.errors.phone} />
          <Field label="Email (optional)" value={f.values.email} onChangeText={f.set("email")} keyboardType="email-address" autoCapitalize="none" error={f.errors.email} />
          <Field label="Anything we should know? (optional)" value={f.values.message} onChangeText={f.set("message")} multiline />
          {f.error ? <ErrorBox message={f.error} /> : null}
          <Button title="Book my visit" loading={f.busy} onPress={() => f.submit(async (v) => { await api("/v1/site-visits", { json: { ...v, estateSlug: "heirs-garden", preferredDate: day, source: "app" }, auth: false }); setDone(true); })} />
        </>
      )}
    </Screen>
  );
}
