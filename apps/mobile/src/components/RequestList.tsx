import { View } from "react-native";
import { router } from "expo-router";
import { LABELS } from "@markjob/shared";
import { Card, Empty, Status, T } from "@/components/ui";
import { date, naira } from "@/lib/format";
import type { RequestRow } from "@/lib/sales";
import { C } from "@/lib/theme";

export function RequestList({ rows, base, showFrom }: { rows: RequestRow[]; base: string; showFrom?: boolean }) {
  if (!rows.length) return <Empty text="Nothing here." />;
  return (
    <>
      {rows.map((r) => (
        <Card key={r.id} onPress={() => router.push(`${base}/${r.id}`)} accessibilityLabel={`${LABELS[r.type]}: ${r.title}, ${LABELS[r.status] ?? r.status}`} style={{ gap: 4 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
            <T.label style={{ flex: 1 }}>{LABELS[r.type]}{showFrom && r.submittedBy ? ` · ${r.submittedBy.firstName} ${r.submittedBy.lastName}` : ""} · {date(r.createdAt)}</T.label>
            <Status value={r.status} />
          </View>
          <T.strong>{r.title}</T.strong>
          {r.amount ? <T.label>{naira(r.amount)}</T.label> : null}
          {r.status === "APPROVED" && !r.mdReviewedAt ? <T.label>Not yet reviewed by the MD</T.label> : null}
          {r.mdQueried ? <T.label style={{ color: C.amber, fontWeight: "700" }}>MD query open</T.label> : null}
        </Card>
      ))}
    </>
  );
}
