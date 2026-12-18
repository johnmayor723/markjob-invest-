import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useApi } from "@/lib/useApi";
import { C, F } from "@/lib/theme";
import { Icon } from "./Icon";

export function Bell({ href }: { href: string }) {
  const { data } = useApi<{ unread: number }>("/v1/notifications");
  const n = data?.unread ?? 0;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Notifications${n ? `, ${n} unread` : ""}`} onPress={() => router.push(href)}
      style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" }}>
      <Icon name="bell" color={C.forest} />
      {n ? <View style={{ position: "absolute", top: 5, right: 5, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: "#C2410C", alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}><Text style={{ color: C.white, fontFamily: F.bold, fontSize: 11 }}>{n}</Text></View> : null}
    </Pressable>
  );
}
