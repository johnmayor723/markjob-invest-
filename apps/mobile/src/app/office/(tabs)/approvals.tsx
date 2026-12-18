import { useState } from "react";
import { ErrorBox, Header, Loading, Screen, Segmented } from "@/components/ui";
import { RequestList } from "@/components/RequestList";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/useApi";
import type { RequestRow } from "@/lib/sales";

export default function Approvals() {
  const { user } = useAuth();
  const md = user?.role === "ADMIN";
  const [view, setView] = useState(md ? "unreviewed" : "pending");
  const s = useApi<{ pending: number; queried: number; awaitingMd: number; unreviewed: number; mdQueried: number }>("/v1/admin/approvals/summary");
  const { data, error, loading, refreshing, reload } = useApi<{ requests: RequestRow[] }>(`/v1/admin/approvals?view=${view}`);
  const n = s.data;
  return (
    <Screen refreshing={refreshing} onRefresh={() => { reload(); s.reload(); }}>
      <Header eyebrow={md ? "Review, query or reverse" : "Approve, query or reject"} title="Approvals" />
      <Segmented label="List" value={view} onChange={setView} options={[
        ...(md ? [["unreviewed", `To review ${n?.unreviewed ?? ""}`] as [string, string], ["md", `Status changes ${n?.awaitingMd ?? ""}`] as [string, string]] : []),
        ["pending", `To decide ${n?.pending ?? ""}`], ["queried", `Queried ${n?.queried ?? ""}`],
        ...(!md ? [["md", `With MD ${n?.awaitingMd ?? ""}`] as [string, string]] : []),
        ["md_queried", `MD queries ${n?.mdQueried ?? ""}`], ["all", "All"],
      ]} />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : <RequestList rows={data?.requests ?? []} base="/office/approvals" showFrom />}
    </Screen>
  );
}
