import { Tabs } from "expo-router/tabs";
import { C, F } from "@/lib/theme";
import { Icon } from "./Icon";

/** Bottom tabs shared by the client, sales and back-office areas. */
export function AreaTabs({ tabs, badge }: { tabs: { name: string; title: string; icon: string }[]; badge?: Record<string, number | undefined> }) {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: C.green,
      tabBarInactiveTintColor: C.muted,
      tabBarStyle: { backgroundColor: C.white, borderTopColor: C.line, height: 64, paddingTop: 6 },
      tabBarLabelStyle: { fontFamily: F.semi, fontSize: 11 },
      sceneStyle: { backgroundColor: C.sand },
    }}>
      {tabs.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarBadge: badge?.[t.name] || undefined, tabBarIcon: ({ color }) => <Icon name={t.icon} color={String(color)} /> }} />
      ))}
    </Tabs>
  );
}
