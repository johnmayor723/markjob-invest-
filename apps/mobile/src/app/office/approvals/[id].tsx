import { useLocalSearchParams } from "expo-router";
import { BackHeader, ErrorBox, Loading, Notice, Screen } from "@/components/ui";
import { RequestView } from "@/components/RequestView";
import { NoteActions, type Act } from "@/components/NoteActions";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/useApi";
import type { RequestDetail } from "@/lib/sales";

export default function Approval() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const md = user?.role === "ADMIN";
  const { data, error, loading, reload, refreshing } = useApi<{ request: RequestDetail }>(`/v1/requests/${id}`);
  const r = data?.request;
  const decide = `/v1/admin/approvals/${id}/decide`;
  const mdPath = `/v1/admin/approvals/${id}/md`;
  let title = "Comment";
  let acts: Act[] = [];
  const own = r?.submittedBy?.id === user?.id;
  if (r?.status === "PENDING" && (!own || md)) {
    title = "Your decision";
    acts = [
      { key: "a", label: r.type === "STATUS_CHANGE" && !md ? "Approve and send to MD" : "Approve", path: decide, action: "APPROVE", kind: "primary" },
      { key: "q", label: "Query (send back)", path: decide, action: "QUERY", kind: "dark", needsNote: true },
      { key: "r", label: "Reject", path: decide, action: "REJECT", kind: "danger", needsNote: true },
    ];
  } else if (r?.status === "AWAITING_MD" && md) {
    title = "MD approval";
    acts = [
      { key: "a", label: "Approve status change", path: mdPath, action: "APPROVE", kind: "primary" },
      { key: "q", label: "Query", path: mdPath, action: "QUERY", kind: "dark", needsNote: true },
      { key: "r", label: "Reject", path: mdPath, action: "REJECT", kind: "danger", needsNote: true },
    ];
  } else if (r?.status === "APPROVED" && md) {
    title = "MD review";
    acts = [
      ...(!r.mdReviewedAt || r.mdQueried ? [{ key: "v", label: r.mdQueried ? "Close query, mark reviewed" : "Mark reviewed", path: mdPath, action: "REVIEW", kind: "primary" } as Act] : []),
      { key: "q", label: "Query", path: mdPath, action: "QUERY", kind: "dark", needsNote: true },
      { key: "x", label: "Reverse (disapprove)", path: mdPath, action: "REVERSE", kind: "danger", needsNote: true, confirm: "Reverse this transaction? A sale is cancelled, a payment is taken off the client's balance and its commission voided, a client account is closed." },
    ];
  }
  acts.push({ key: "c", label: "Add comment", path: `/v1/requests/${id}/comment`, comment: true });
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      <BackHeader title={md && r?.status === "APPROVED" ? "Review transaction" : "Request"} />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : r && (
        <>
          {own && r.status === "PENDING" && !md ? <Notice tone="warn" text="This is your own request, so another manager or the MD must decide it." /> : null}
          <RequestView r={r} />
          <NoteActions title={title} acts={acts} onDone={reload} />
        </>
      )}
    </Screen>
  );
}
