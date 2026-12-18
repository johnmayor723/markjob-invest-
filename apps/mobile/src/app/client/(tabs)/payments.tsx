import { router } from "expo-router";
import { Button, Card, Empty, ErrorBox, Header, List, ListRow, Loading, Screen, SectionTitle, Status, T } from "@/components/ui";
import { useApi } from "@/lib/useApi";
import { date, naira } from "@/lib/format";
import type { Payment, Portfolio } from "@/lib/types";

export default function Payments() {
  const p = useApi<Portfolio>("/v1/me/portfolio");
  const list = useApi<{ payments: Payment[] }>("/v1/me/payments");
  const due = p.data?.nextPayment;
  return (
    <Screen refreshing={list.refreshing} onRefresh={() => { p.reload(); list.reload(); }}>
      <Header eyebrow="Pay and track" title="Payments" />
      {due ? (
        <Card style={{ gap: 10 }}>
          <T.label>Next: {due.label} · {due.unitLabel.split(" · ").pop()}</T.label>
          <T.big>{naira(due.amount)}</T.big>
          <T.label>Due {date(due.dueDate, true)}</T.label>
          <Button title="Pay now" onPress={() => router.push(`/client/pay/${due.holdingId}`)} />
        </Card>
      ) : null}
      <SectionTitle title="History" />
      {list.loading ? <Loading /> : list.error ? <ErrorBox message={list.error} onRetry={list.reload} /> : list.data?.payments.length ? (
        <List>{list.data.payments.map((x, k) => <ListRow key={x.id} first={k === 0} title={naira(x.amount)} sub={`${x.holding?.unitLabel.split(" · ").pop()} · ${date(x.paidAt ?? x.createdAt)}`} right={<Status value={x.status} />} />)}</List>
      ) : <Empty text="No payments yet." />}
    </Screen>
  );
}
