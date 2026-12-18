import { router, useLocalSearchParams } from "expo-router";
import { BackHeader, Card, ErrorBox, Loading, Notice, Screen, T } from "@/components/ui";
import { RequestView } from "@/components/RequestView";
import { RequestForm } from "@/components/RequestForm";
import { NoteActions, type Act } from "@/components/NoteActions";
import { useApi } from "@/lib/useApi";
import type { RequestDetail, RequestOptions } from "@/lib/sales";

export default function MyRequest() {
  const { id, sent } = useLocalSearchParams<{ id: string; sent?: string }>();
  const { data, error, loading, reload, refreshing } = useApi<{ request: RequestDetail }>(`/v1/requests/${id}`);
  const r = data?.request;
  const opts = useApi<RequestOptions>(r?.status === "QUERIED" ? "/v1/requests/options" : null);
  const acts: Act[] = [{ key: "c", label: "Add comment", path: `/v1/requests/${id}/comment`, comment: true }];
  if (r && (r.status === "PENDING" || r.status === "QUERIED")) acts.push({ key: "w", label: "Withdraw request", path: `/v1/requests/${id}/withdraw`, kind: "danger", confirm: "Withdraw this request?" });
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      <BackHeader title="Request" />
      {sent ? <Notice text="Sent. A manager will review it, and you'll get a notification when they do." /> : null}
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : r && (
        <>
          <RequestView r={r} />
          {r.status === "QUERIED" && opts.data ? (
            <Card style={{ gap: 12 }}>
              <T.h2>Answer the query and send again</T.h2>
              <T.label>Correct the details and say what changed in the note.</T.label>
              <RequestForm options={opts.data} initialType={r.type as never} initial={r.data} resubmitId={r.id} />
            </Card>
          ) : null}
          <NoteActions title="Comment or withdraw" acts={acts} onDone={() => (acts.length && r.status === "WITHDRAWN" ? router.back() : reload())} />
        </>
      )}
    </Screen>
  );
}
