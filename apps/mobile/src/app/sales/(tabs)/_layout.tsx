import { AreaTabs } from "@/components/Tabs";
export default function Layout() {
  return <AreaTabs tabs={[
    { name: "index", title: "Home", icon: "home" },
    { name: "requests", title: "Requests", icon: "list" },
    { name: "new", title: "New", icon: "plus" },
    { name: "assets", title: "Assets", icon: "grid" },
    { name: "commission", title: "Commission", icon: "coin" },
  ]} />;
}
