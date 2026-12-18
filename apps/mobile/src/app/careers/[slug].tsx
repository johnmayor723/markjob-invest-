import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { LABELS } from "@markjob/shared";
import { BackHeader, Button, ErrorBox, Field, Loading, Notice, Screen, T } from "@/components/ui";
import { FilePick } from "@/components/FilePick";
import { api, appendFile, type PickedFile } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { useForm } from "@/lib/form";
import { C } from "@/lib/theme";

type Job = { slug: string; title: string; department: string; location: string; type: string; summary: string; description: string };

export default function JobPage() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data, error, loading, reload } = useApi<{ job: Job }>(`/v1/careers/${slug}`, { auth: false });
  const [cv, setCv] = useState<PickedFile | null>(null);
  const [sent, setSent] = useState(false);
  const f = useForm({ name: "", email: "", phone: "", location: "", coverNote: "" });
  const j = data?.job;
  return (
    <Screen>
      <BackHeader title="Careers" />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : j && (
        <>
          <T.label>{j.department} · {j.location} · {LABELS[j.type] ?? j.type}</T.label>
          <T.h1>{j.title}</T.h1>
          <T.body>{j.summary}</T.body>
          <T.body style={{ color: C.muted }}>{j.description.replace(/^- /gm, "• ")}</T.body>
          <T.h2 style={{ marginTop: 8 }}>Apply for this role</T.h2>
          {sent ? <Notice text="Thank you. Your application has been received and we've emailed you a confirmation." /> : (
            <>
              <Field label="Full name" value={f.values.name} onChangeText={f.set("name")} autoComplete="name" error={f.errors.name} />
              <Field label="Email" value={f.values.email} onChangeText={f.set("email")} keyboardType="email-address" autoCapitalize="none" error={f.errors.email} />
              <Field label="Phone" value={f.values.phone} onChangeText={f.set("phone")} keyboardType="phone-pad" error={f.errors.phone} />
              <Field label="Where you live (optional)" value={f.values.location} onChangeText={f.set("location")} />
              <FilePick label="CV (PDF)" value={cv} onChange={setCv} hint="PDF, up to 8 MB" error={f.errors.cv} />
              <Field label="Why you're a good fit (optional)" value={f.values.coverNote} onChangeText={f.set("coverNote")} multiline />
              {f.error ? <ErrorBox message={f.error} /> : null}
              <Button title="Send application" loading={f.busy} disabled={!cv} onPress={() => f.submit(async (v) => {
                const fd = new FormData();
                Object.entries(v).forEach(([k, val]) => fd.append(k, val));
                await appendFile(fd, "cv", cv!);
                await api(`/v1/careers/${j.slug}/apply`, { form: fd, auth: false });
                setSent(true);
              })} />
            </>
          )}
        </>
      )}
    </Screen>
  );
}
