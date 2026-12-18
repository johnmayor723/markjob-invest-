import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { BackHeader, Card, Empty, ErrorBox, Header, Loading, Screen, T } from "@/components/ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { date, time } from "@/lib/format";
import { C } from "@/lib/theme";

type N = { id: string; title: string; body: string | null; link: string | null; readAt: string | null; createdAt: string };

/** Maps a website link from a notification to the matching app screen. */
function appRoute(link: string | null) {
  if (!link) return null;
  const m = link.match(/^\/(admin\/approvals|agent\/requests)\/(.+)$/);
  if (!m) return null;
  return m[1] === "admin/approvals" ? `/office/approvals/${m[2]}` : `/sales/requests/${m[2]}`;
}

export function NotificationsScreen({ back = true }: { back?: boolean }) {
  const { data, error, loading, refreshing, reload } = useApi<{ notifications: N[]; unread: number }>("/v1/notifications");
  const open = async (n: N) => {
    if (!n.readAt) api("/v1/notifications/read", { json: { id: n.id } }).catch(() => undefined);
    const r = appRoute(n.link);
    if (r) router.push(r);
  };
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      {(() => {
        const markAll = data?.unread ? <Pressable accessibilityRole="button" onPress={async () => { await api("/v1/notifications/read", { json: {} }); reload(); }} style={{ padding: 8 }}><T.label style={{ color: C.green, fontWeight: "700" }}>Mark all read</T.label></Pressable> : undefined;
        return back ? <BackHeader title="Notifications" right={markAll} /> : <Header eyebrow={data?.unread ? `${data.unread} unread` : "All caught up"} title="Notifications" right={markAll} />;
      })()}
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data?.notifications.length ? data.notifications.map((n) => (
        <Card key={n.id} onPress={() => open(n)} accessibilityLabel={`${n.readAt ? "" : "Unread. "}${n.title}`} style={[{ flexDirection: "row", gap: 10 }, !n.readAt ? { backgroundColor: "#F0FAF6" } : {}]}>
          <View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: n.readAt ? "transparent" : C.teal }} />
          <View style={{ flex: 1, gap: 2 }}>
            <T.strong>{n.title}</T.strong>
            {n.body ? <T.label>{n.body}</T.label> : null}
            <T.label>{date(n.createdAt)} · {time(n.createdAt)}</T.label>
          </View>
        </Card>
      )) : <Empty text="No notifications yet." />}
    </Screen>
  );
}
