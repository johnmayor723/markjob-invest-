import { BackHeader, Empty, ErrorBox, List, ListRow, Loading, Screen, Status } from "@/components/ui";
import { useApi } from "@/lib/useApi";
import { naira } from "@/lib/format";

type Client = { id: string; firstName: string; lastName: string; email: string; phone: string; kycStatus: string; paid: number; balance: number; holdings: { unitLabel: string }[] };

export default function Clients() {
  const { data, error, loading, refreshing, reload } = useApi<{ clients: Client[] }>("/v1/agent/clients");
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      <BackHeader title="My clients" />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data?.clients.length ? (
        <List>
          {data.clients.map((c, i) => (
            <ListRow key={c.id} first={i === 0} title={`${c.firstName} ${c.lastName}`} sub={`${c.phone} · ${c.holdings.length ? c.holdings.map((h) => h.unitLabel.split(" · ").pop()).join(", ") : "No purchase yet"} · paid ${naira(c.paid)}`} right={<Status value={c.kycStatus} />} />
          ))}
        </List>
      ) : <Empty text="No clients yet. Share your link, or send a “New client” request." />}
    </Screen>
  );
}
