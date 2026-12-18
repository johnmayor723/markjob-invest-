import { router } from "expo-router";
import { LABELS } from "@markjob/shared";
import { BackHeader, Button, Card, Chip, Empty, ErrorBox, Loading, Screen, T } from "@/components/ui";
import { useApi } from "@/lib/useApi";
import { C } from "@/lib/theme";

type Job = { id: string; slug: string; title: string; department: string; location: string; type: string; summary: string };

export default function Careers() {
  const { data, error, loading, reload } = useApi<{ jobs: Job[] }>("/v1/careers", { auth: false });
  return (
    <Screen>
      <BackHeader title="Careers" />
      <Card dark style={{ gap: 4 }}>
        <T.h1 light style={{ fontSize: 21 }}>Build homes and communities with us</T.h1>
        <T.label style={{ color: C.onDark }}>We're growing estates on the Lagos–Badagry Expressway.</T.label>
      </Card>
      <T.h2>Open roles</T.h2>
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data?.jobs.length ? data.jobs.map((j) => (
        <Card key={j.id} onPress={() => router.push(`/careers/${j.slug}`)} accessibilityLabel={j.title} style={{ gap: 4 }}>
          <T.strong>{j.title}</T.strong>
          <T.label>{j.department} · {j.location}</T.label>
          <Chip label={LABELS[j.type] ?? j.type} />
          <T.body numberOfLines={2}>{j.summary}</T.body>
        </Card>
      )) : <Empty text="No open roles right now. Check back soon." />}
      <Card style={{ backgroundColor: C.mint, borderColor: C.mintLine, gap: 8 }}>
        <T.strong>Sell on your own schedule</T.strong>
        <T.label>Earn commission as an independent marketer.</T.label>
        <Button title="Become a marketer" kind="dark" onPress={() => router.push("/marketers")} />
      </Card>
    </Screen>
  );
}
