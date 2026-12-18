import { AreaTabs } from "@/components/Tabs";
export default function Layout() {
  return <AreaTabs tabs={[
    { name: "index", title: "Home", icon: "home" },
    { name: "estates", title: "Estates", icon: "map" },
    { name: "payments", title: "Payments", icon: "card" },
    { name: "documents", title: "Documents", icon: "file" },
    { name: "profile", title: "Profile", icon: "user" },
  ]} />;
}
