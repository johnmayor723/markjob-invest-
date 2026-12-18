import { Share, View } from "react-native";
import { router } from "expo-router";
import { Bell } from "@/components/Bell";
import { Button, Card, ErrorBox, Grid, Header, Kpi, List, ListRow, Loading, Screen, SectionTitle, Status, T } from "@/components/ui";
import { useApi } from "@/lib/useApi";
import { nairaShort } from "@/lib/format";
import type { AgentMe, RequestRow } from "@/lib/sales";
import { C } from "@/lib/theme";

export default function SalesHome() {
  const me = useApi<AgentMe>("/v1/agent/me");
  const reqs = useApi<{ requests: RequestRow[] }>("/v1/requests/mine");
  const d = me.data;
  const p = d?.seller.sellerProfile;
  const queried = reqs.data?.requests.filter((r) => r.status === "QUERIED") ?? [];
  return (
    <Screen refreshing={me.refreshing} onRefresh={() => { me.reload(); reqs.reload(); }}>
      <Header eyebrow={d ? `${d.seller.firstName} ${d.seller.lastName} · ${p?.code}` : "Sales portal"} title="Sales portal" right={<Bell href="/sales/notifications" />} />
      {me.loading ? <Loading /> : me.error ? <ErrorBox message={me.error} onRetry={me.reload} /> : d && p && (
        <>
          {p.status !== "ACTIVE" ? (
            <Card style={{ backgroundColor: C.amberBg, borderColor: "#F0C98A", gap: 8 }} onPress={() => router.push("/sales/onboarding")}>
              <T.strong>{d.onboarding.steps.filter((s) => s.key !== "approval").every((s) => s.done) ? "Markjob is reviewing your account" : "Finish onboarding to start earning"}</T.strong>
              <T.label>{d.onboarding.steps.filter((s) => s.done).length} of {d.onboarding.steps.length} steps done. Tap to continue.</T.label>
            </Card>
          ) : null}
          <Card dark style={{ gap: 10 }}>
            <T.label style={{ color: C.onDark }}>Your client link · code {p.code}</T.label>
            <T.strong style={{ color: C.white }}>{d.shareLink.replace(/^https?:\/\//, "")}</T.strong>
            <Button title="Share your link" onPress={() => Share.share({ message: `Invest in Heirs Garden with Markjob. Sign up here: ${d.shareLink}` })} />
          </Card>
          <T.eyebrow>This month</T.eyebrow>
          <Grid>
            <Kpi label="Collected" value={nairaShort(d.performance.thisMonth.collected)} sub="confirmed payments" />
            <Kpi label="Commission" value={nairaShort(d.performance.thisMonth.commissionEarned)} sub={`${p.commissionRate}% of payments`} />
            <Kpi label="New clients" value={String(d.performance.thisMonth.newClients)} sub={`${d.performance.allTime.clients} in total`} />
            <Kpi label="Sales" value={String(d.performance.thisMonth.sales)} sub={`${nairaShort(d.performance.thisMonth.salesValue)} value`} />
          </Grid>
          {queried.length ? (
            <>
              <SectionTitle title="Needs your answer" />
              {queried.map((r) => (
                <Card key={r.id} onPress={() => router.push(`/sales/requests/${r.id}`)} style={{ gap: 6 }} accessibilityLabel={`Queried: ${r.title}`}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}><T.strong style={{ flex: 1 }}>{r.title}</T.strong><Status value="QUERIED" /></View>
                  <T.label>Open it to reply and send it again</T.label>
                </Card>
              ))}
            </>
          ) : null}
          <SectionTitle title="Recent requests" action="All" onAction={() => router.push("/sales/requests")} />
          <List>
            {(reqs.data?.requests ?? []).slice(0, 4).map((r, i) => <ListRow key={r.id} first={i === 0} title={r.title} sub={r.reference} right={<Status value={r.status} />} onPress={() => router.push(`/sales/requests/${r.id}`)} />)}
          </List>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title="My clients" kind="outline" onPress={() => router.push("/sales/clients")} style={{ flex: 1 }} />
            <Button title="3D tours" kind="outline" onPress={() => router.push("/tours")} style={{ flex: 1 }} />
          </View>
        </>
      )}
    </Screen>
  );
}
