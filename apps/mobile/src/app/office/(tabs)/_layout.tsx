import { AreaTabs } from "@/components/Tabs";
import { useApi } from "@/lib/useApi";
export default function Layout() {
  const { data } = useApi<{ pending: number; awaitingMd: number; unreviewed: number }>("/v1/admin/approvals/summary");
  return <AreaTabs badge={{ approvals: data ? data.pending + data.awaitingMd : undefined }} tabs={[
    { name: "index", title: "Overview", icon: "home" },
    { name: "approvals", title: "Approvals", icon: "check" },
    { name: "sales", title: "Sales", icon: "chart" },
    { name: "assets", title: "Assets", icon: "grid" },
    { name: "alerts", title: "Alerts", icon: "bell" },
  ]} />;
}
