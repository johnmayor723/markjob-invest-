import { Empty, ErrorBox, Grid, Header, Kpi, List, ListRow, Loading, Screen, SectionTitle, Status, T } from "@/components/ui";
import { useApi } from "@/lib/useApi";
import { date, naira } from "@/lib/format";
import type { AgentMe } from "@/lib/sales";

type Comm = { id: string; amount: number; baseAmount: number; rate: number; status: string; createdAt: string; holding: { unitLabel: string; user: { firstName: string; lastName: string } } };

export default function Commission() {
  const me = useApi<AgentMe>("/v1/agent/me");
  const list = useApi<{ commissions: Comm[] }>("/v1/agent/commissions");
  const p = me.data?.performance.allTime;
  const sp = me.data?.seller.sellerProfile;
  return (
    <Screen refreshing={list.refreshing} onRefresh={() => { me.reload(); list.reload(); }}>
      <Header eyebrow={me.data ? `${me.data.seller.firstName} ${me.data.seller.lastName}` : ""} title="Commission" />
      {me.loading ? <Loading /> : me.error ? <ErrorBox message={me.error} onRetry={me.reload} /> : p && sp && (
        <>
          <Grid>
            <Kpi label="Earned" value={naira(p.commissionEarned)} sub="all time" />
            <Kpi label="Paid to you" value={naira(p.commissionPaid)} sub={sp.accountNumber ? `${sp.bankName} ••••${sp.accountNumber.slice(-4)}` : "Add bank details"} />
            <Kpi label="Approved" value={naira(p.commissionApproved)} sub="to be paid" />
            <Kpi label="Waiting" value={naira(p.commissionPending)} sub="for approval" />
          </Grid>
          <T.label>You earn {sp.commissionRate}% of every payment your clients make. A manager approves it and it's paid by transfer.</T.label>
        </>
      )}
      <SectionTitle title="History" />
      {list.loading ? <Loading /> : list.data?.commissions.length ? (
        <List>{list.data.commissions.map((c, i) => <ListRow key={c.id} first={i === 0} title={naira(c.amount)} sub={`${c.holding.user.firstName} ${c.holding.user.lastName} · ${c.holding.unitLabel.split(" · ").pop()} · ${date(c.createdAt)}`} right={<Status value={c.status} />} />)}</List>
      ) : <Empty text="No commission yet." />}
    </Screen>
  );
}
