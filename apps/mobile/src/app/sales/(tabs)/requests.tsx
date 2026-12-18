import { useState } from "react";
import { router } from "expo-router";
import { Button, ErrorBox, Header, Loading, Screen, Segmented } from "@/components/ui";
import { RequestList } from "@/components/RequestList";
import { useApi } from "@/lib/useApi";
import type { RequestRow } from "@/lib/sales";

export default function Requests() {
  const [f, setF] = useState("all");
  const { data, error, loading, refreshing, reload } = useApi<{ requests: RequestRow[] }>("/v1/requests/mine");
  const rows = (data?.requests ?? []).filter((r) => f === "all" || r.status === f);
  const n = (s: string) => data?.requests.filter((r) => r.status === s).length ?? 0;
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      <Header eyebrow="Everything you've sent" title="Requests" right={<Button title="New" onPress={() => router.push("/sales/new")} style={{ minHeight: 42, paddingHorizontal: 18 }} />} />
      <Segmented label="Filter" value={f} onChange={setF} options={[["all", "All"], ["PENDING", `Pending ${n("PENDING")}`], ["QUERIED", `Queried ${n("QUERIED")}`], ["APPROVED", `Approved ${n("APPROVED")}`]]} />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : <RequestList rows={rows} base="/sales/requests" />}
    </Screen>
  );
}
