import { Empty, ErrorBox, Header, List, ListRow, Loading, Screen, Status } from "@/components/ui";
import { useApi } from "@/lib/useApi";
import { date } from "@/lib/format";
import type { Doc } from "@/lib/types";
import { openDoc } from "@/lib/docs";

export default function Documents() {
  const { data, error, loading, refreshing, reload } = useApi<{ documents: Doc[] }>("/v1/me/documents");
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      <Header eyebrow="Offer letters, contracts, receipts" title="Documents" />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data?.documents.length ? (
        <List>
          {data.documents.map((d, k) => (
            <ListRow key={d.id} first={k === 0} title={d.title} sub={`${d.holding?.unitLabel.split(" · ").pop() ?? ""} · ${date(d.createdAt)}`}
              right={<Status value={d.status === "AVAILABLE" ? "AVAILABLE" : "AWAITING_FULL_PAYMENT"} label={d.status === "AVAILABLE" ? "Open" : "When paid"} />}
              onPress={d.status === "AVAILABLE" ? () => openDoc(d.id) : undefined} />
          ))}
        </List>
      ) : <Empty text="Your documents appear here once you reserve a property." />}
    </Screen>
  );
}
