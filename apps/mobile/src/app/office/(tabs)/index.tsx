import { View } from "react-native";
import { router } from "expo-router";
import { Bell } from "@/components/Bell";
import { Button, Card, ErrorBox, Grid, Header, Kpi, List, ListRow, Loading, Screen, SectionTitle, Status, T } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/useApi";
import { greeting, naira, nairaShort } from "@/lib/format";
import type { RequestRow } from "@/lib/sales";
import { C } from "@/lib/theme";

type Overview = { collectedThisMonth: number; overdueAmount: number; overdueHoldings: number; plotsTaken: number; plotsTotal: number; kycPending: number; paymentsAwaiting: number };
type Summary = { pending: number; queried: number; awaitingMd: number; unreviewed: number; mdQueried: number };

export default function OfficeHome() {
  const { user } = useAuth();
  const md = user?.role === "ADMIN";
  const o = useApi<Overview>("/v1/admin/overview");
  const s = useApi<Summary>("/v1/admin/approvals/summary");
  const latest = useApi<{ requests: RequestRow[] }>(`/v1/admin/approvals?view=${md ? "unreviewed" : "pending"}`);
  const big = md ? s.data?.unreviewed : s.data?.pending;
  return (
    <Screen refreshing={o.refreshing} onRefresh={() => { o.reload(); s.reload(); latest.reload(); }}>
      <Header eyebrow={`${user?.firstName} · ${md ? "MD" : "Sales manager"}`} title={greeting()} right={<Bell href="/office/alerts" />} />
      {o.loading ? <Loading /> : o.error ? <ErrorBox message={o.error} onRetry={o.reload} /> : o.data && (
        <>
          <Card dark style={{ flexDirection: "row", alignItems: "center", gap: 12 }} onPress={() => router.push("/office/approvals")}>
            <View style={{ flex: 1 }}>
              <T.label style={{ color: C.onDark }}>{md ? "Approved, waiting for your review" : "Requests waiting for your decision"}</T.label>
              <T.h1 light style={{ fontSize: 32 }}>{big ?? "–"}</T.h1>
            </View>
            <Button title={md ? "Review" : "Decide"} onPress={() => router.push("/office/approvals")} style={{ minHeight: 42 }} />
          </Card>
          <Grid>
            <Kpi label="Collected this month" value={nairaShort(o.data.collectedThisMonth)} />
            <Kpi label="Overdue" value={nairaShort(o.data.overdueAmount)} sub={`${o.data.overdueHoldings} clients`} />
            <Kpi label={md ? "Status changes for you" : "With the MD"} value={String(s.data?.awaitingMd ?? 0)} sub="status changes" />
            <Kpi label="Plots taken" value={`${o.data.plotsTaken} / ${o.data.plotsTotal}`} />
          </Grid>
          <SectionTitle title={md ? "Latest approved transactions" : "Waiting for you"} action="All" onAction={() => router.push("/office/approvals")} />
          <List>
            {(latest.data?.requests ?? []).slice(0, 5).map((r, i) => <ListRow key={r.id} first={i === 0} title={r.title} sub={`${r.submittedBy?.firstName} ${r.submittedBy?.lastName}${r.amount ? ` · ${naira(r.amount)}` : ""}`} right={<Status value={md ? "PENDING" : r.status} label={md ? "Review" : undefined} />} onPress={() => router.push(`/office/approvals/${r.id}`)} />)}
            {latest.data && !latest.data.requests.length ? <T.label style={{ paddingVertical: 12 }}>Nothing waiting. All caught up.</T.label> : null}
          </List>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title="Performance" kind="outline" onPress={() => router.push("/office/team")} style={{ flex: 1 }} />
            <Button title="Plot audit" kind="outline" onPress={() => router.push("/office/plots")} style={{ flex: 1 }} />
          </View>
        </>
      )}
    </Screen>
  );
}
