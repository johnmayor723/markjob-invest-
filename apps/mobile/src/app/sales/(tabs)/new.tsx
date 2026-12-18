import { useLocalSearchParams } from "expo-router";
import { ErrorBox, Header, Loading, Notice, Screen } from "@/components/ui";
import { RequestForm } from "@/components/RequestForm";
import { useApi } from "@/lib/useApi";
import type { AgentMe, RequestOptions } from "@/lib/sales";

export default function NewRequest() {
  const { type } = useLocalSearchParams<{ type?: "NEW_CLIENT" | "NEW_SALE" | "PAYMENT" | "STATUS_CHANGE" }>();
  const me = useApi<AgentMe>("/v1/agent/me");
  const opts = useApi<RequestOptions>("/v1/requests/options");
  return (
    <Screen>
      <Header eyebrow="A manager approves it" title="New request" />
      {me.loading || opts.loading ? <Loading /> : opts.error ? <ErrorBox message={opts.error} onRetry={opts.reload} /> :
        me.data?.seller.sellerProfile.status !== "ACTIVE" ? <Notice tone="warn" text="You can send requests once Markjob approves your account." /> :
        opts.data ? <RequestForm key={type} options={opts.data} initialType={type ?? "NEW_SALE"} /> : null}
    </Screen>
  );
}
