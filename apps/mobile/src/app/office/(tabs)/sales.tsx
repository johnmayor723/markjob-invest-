import { useState } from "react";
import { router } from "expo-router";
import { ErrorBox, Grid, Header, Kpi, List, ListRow, Loading, Screen, Segmented, Status } from "@/components/ui";
import { useApi } from "@/lib/useApi";
import { date, naira, nairaShort } from "@/lib/format";

type Sale = { id: string; reference: string; unitLabel: string; status: string; source: string; purchasedAt: string; purchasePrice: number; amountPaid: number; user: { firstName: string; lastName: string }; soldBy: { firstName: string; lastName: string } | null; unit: { id: string } | null };

export default function AllSales() {
  const [source, setSource] = useState("");
  const { data, error, loading, refreshing, reload } = useApi<{ sales: Sale[]; totals: { count: number; value: number; payable: number; collected: number } }>(`/v1/admin/sales${source ? `?source=${source}` : ""}`);
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      <Header eyebrow="Every sale, every channel" title="All sales" />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data && (
        <>
          <Grid>
            <Kpi label="Sales" value={String(data.totals.count)} />
            <Kpi label="Value" value={nairaShort(data.totals.value)} />
            <Kpi label="Collected" value={nairaShort(data.totals.collected)} />
            <Kpi label="Outstanding" value={nairaShort(data.totals.payable - data.totals.collected)} />
          </Grid>
          <Segmented label="Channel" value={source} onChange={setSource} options={[["", "All"], ["OFFICE", "Office"], ["ONLINE", "Online"]]} />
          <List>
            {data.sales.filter((x) => x.status !== "CANCELLED").map((x, i) => (
              <ListRow key={x.id} first={i === 0} title={x.unitLabel.split(" · ").pop() ?? x.unitLabel}
                sub={`${x.user.firstName} ${x.user.lastName} · ${x.soldBy ? x.soldBy.firstName : "house"} · ${x.source === "OFFICE" ? "office" : "online"} · ${date(x.purchasedAt)}`}
                right={<><Status value={x.status} /></>} onPress={x.unit ? () => router.push(`/office/units/${x.unit!.id}`) : undefined} />
            ))}
          </List>
          <ListRow first title="Totals exclude cancelled sales" sub={`Paid so far ${naira(data.totals.collected)}`} />
        </>
      )}
    </Screen>
  );
}
