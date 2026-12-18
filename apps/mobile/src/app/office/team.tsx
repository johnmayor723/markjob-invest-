import { useState } from "react";
import { BackHeader, ErrorBox, Grid, Kpi, List, ListRow, Loading, Screen, Segmented, Status } from "@/components/ui";
import { useApi } from "@/lib/useApi";
import { naira, nairaShort } from "@/lib/format";

type Row = { id: string; firstName: string; lastName: string; sales: number; salesValue: number; collected: number; clients: number; conversion: number; commissionEarned: number; sellerProfile: { code: string; type: string; status: string } };
const range = (k: string) => {
  const n = new Date(); const iso = (d: Date) => d.toISOString().slice(0, 10);
  if (k === "month") return `?from=${iso(new Date(n.getFullYear(), n.getMonth(), 1))}`;
  if (k === "year") return `?from=${iso(new Date(n.getFullYear(), 0, 1))}`;
  return "";
};

export default function Team() {
  const [k, setK] = useState("month");
  const { data, error, loading, reload } = useApi<{ rows: Row[]; totals: { sales: number; salesValue: number; collected: number; commissionEarned: number } }>(`/v1/admin/performance${range(k)}`);
  return (
    <Screen>
      <BackHeader title="Team performance" />
      <Segmented label="Period" value={k} onChange={setK} options={[["month", "This month"], ["year", "This year"], ["all", "All time"]]} />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data && (
        <>
          <Grid><Kpi label="Sales" value={String(data.totals.sales)} sub={`${nairaShort(data.totals.salesValue)} value`} /><Kpi label="Collected" value={nairaShort(data.totals.collected)} /></Grid>
          <List>
            {data.rows.map((r, i) => <ListRow key={r.id} first={i === 0} title={`${i + 1}. ${r.firstName} ${r.lastName}`} sub={`${r.sellerProfile.code} · ${r.clients} clients · ${r.sales} sales · ${r.conversion}% conversion · commission ${naira(r.commissionEarned)}`} right={<><Status value={r.sellerProfile.status} /></>} />)}
          </List>
        </>
      )}
    </Screen>
  );
}
