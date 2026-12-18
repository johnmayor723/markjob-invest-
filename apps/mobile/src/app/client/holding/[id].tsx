import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { BackHeader, Button, Card, ErrorBox, List, ListRow, Loading, Progress, Screen, SectionTitle, Status, T } from "@/components/ui";
import { openDoc } from "@/lib/docs";
import { useApi } from "@/lib/useApi";
import { date, naira } from "@/lib/format";
import type { Doc, HoldingSummary, Payment } from "@/lib/types";


export default function Holding() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload, refreshing } = useApi<{ holding: HoldingSummary; payments: Payment[]; documents: Doc[] }>(`/v1/me/holdings/${id}`);
  const h = data?.holding;
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      <BackHeader title={h?.unitLabel.split(" · ").pop() ?? "Property"} />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : h && data && (
        <>
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <View style={{ flex: 1 }}><T.label>{h.estate.name} · {h.plan.name}</T.label><T.big>{naira(h.amountPaid)} of {naira(h.totalPayable)}</T.big></View>
              <Status value={h.status} />
            </View>
            <Progress pct={h.paidPercent} />
            <T.label>Bought {date(h.purchasedAt, true)} · reference {h.reference}</T.label>
            {h.balance > 0 && h.status !== "CANCELLED" ? <Button title="Make a payment" onPress={() => router.push(`/client/pay/${h.id}`)} /> : null}
          </Card>
          <SectionTitle title="Payment schedule" />
          <List>
            {h.instalments.map((i, k) => <ListRow key={i.id} first={k === 0} title={i.label} sub={i.status === "PAID" ? "Paid" : `Due ${date(i.dueDate)}`} right={<><T.strong>{naira(i.amount)}</T.strong><Status value={i.status} /></>} />)}
          </List>
          <SectionTitle title="Documents" />
          <List>
            {data.documents.map((d, k) => <ListRow key={d.id} first={k === 0} title={d.title} sub={d.status === "AVAILABLE" ? "Tap to open" : "When fully paid"} right={<Status value={d.status === "AVAILABLE" ? "AVAILABLE" : "AWAITING_FULL_PAYMENT"} label={d.status === "AVAILABLE" ? "Open" : "Locked"} />} onPress={d.status === "AVAILABLE" ? () => openDoc(d.id) : undefined} />)}
          </List>
          {data.payments.length ? (
            <>
              <SectionTitle title="Payments" />
              <List>{data.payments.map((p, k) => <ListRow key={p.id} first={k === 0} title={naira(p.amount)} sub={`${date(p.paidAt ?? p.createdAt)} · ${p.reference}`} right={<Status value={p.status} />} />)}</List>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}
