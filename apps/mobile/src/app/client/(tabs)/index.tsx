import { Image, View } from "react-native";
import { router } from "expo-router";
import { Bell } from "@/components/Bell";
import { Button, Card, ErrorBox, Grid, Header, Kpi, Loading, Progress, Screen, SectionTitle, Status, T } from "@/components/ui";
import { PlayDot } from "@/components/TourCard";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/useApi";
import { date, greeting, naira, nairaShort } from "@/lib/format";
import type { Portfolio } from "@/lib/types";
import { TOUR_IMG } from "@/lib/tours";
import { C } from "@/lib/theme";

export default function ClientHome() {
  const { user } = useAuth();
  const { data, error, loading, refreshing, reload } = useApi<Portfolio>("/v1/me/portfolio");
  const due = data?.nextPayment;
  const days = due ? Math.ceil((+new Date(due.dueDate) - Date.now()) / 86_400_000) : 0;
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      <Header eyebrow={`${greeting()}, ${user?.firstName}`} title="Your portfolio" right={<Bell href="/client/notifications" />} />
      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : data && (
        <>
          {user?.kycStatus === "NONE" || user?.kycStatus === "REJECTED" ? (
            <Card style={{ backgroundColor: C.amberBg, borderColor: "#F0C98A", gap: 8 }}>
              <T.strong>{user.kycStatus === "REJECTED" ? "Your ID check needs another look" : "Complete your ID check"}</T.strong>
              <T.label>We need it before you can reserve a property.</T.label>
              <Button title="Upload your ID" kind="dark" onPress={() => router.push("/kyc")} />
            </Card>
          ) : null}
          {data.holdings.length ? (
            <Grid>
              <Kpi label="Portfolio value" value={nairaShort(data.totals.currentValue)} sub={`${data.totals.gain >= 0 ? "+" : ""}${nairaShort(data.totals.gain)} since purchase`} />
              <Kpi label="Paid so far" value={nairaShort(data.totals.paid)} sub={`${nairaShort(data.totals.balance)} left`} />
            </Grid>
          ) : null}
          {due ? (
            <Card style={{ gap: 12 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View><T.label>Next instalment · {due.unitLabel.split(" · ").pop()}</T.label><T.big>{naira(due.amount)}</T.big><T.label>Due {date(due.dueDate, true)}</T.label></View>
                <Status value={days < 0 ? "OVERDUE" : "DUE"} label={days < 0 ? `${-days} days overdue` : `Due in ${days} days`} />
              </View>
              <Button title="Pay now" onPress={() => router.push(`/client/pay/${due.holdingId}`)} />
            </Card>
          ) : null}
          <SectionTitle title="My properties" />
          {data.holdings.length === 0 ? (
            <Card style={{ gap: 10 }}>
              <T.strong>You don't own anything yet</T.strong>
              <T.label>Browse Heirs Garden, take a 3D tour and reserve a plot or home.</T.label>
              <Button title="Browse estates" onPress={() => router.push("/client/estates")} />
            </Card>
          ) : data.holdings.map((h) => (
            <Card key={h.id} onPress={() => router.push(`/client/holding/${h.id}`)} accessibilityLabel={`${h.unitLabel}, ${h.paidPercent}% paid`} style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
                <View style={{ flex: 1 }}><T.strong>{h.unitLabel.split(" · ").pop()}</T.strong><T.label>{h.estate.name} · {h.plan.name}</T.label></View>
                <Status value={h.status} />
              </View>
              <Progress pct={h.paidPercent} />
              <T.label>{h.paidPercent}% paid · {naira(h.balance)} left</T.label>
            </Card>
          ))}
          <Card onPress={() => router.push("/tours")} style={{ flexDirection: "row", alignItems: "center", gap: 12 }} accessibilityLabel="Watch the 3D tours">
            <Image source={TOUR_IMG.gate} style={{ width: 64, height: 64, borderRadius: 12 }} />
            <View style={{ flex: 1 }}><T.strong>3D tours</T.strong><T.label>Fly over the estate and walk through the homes</T.label></View>
            <PlayDot size={34} />
          </Card>
        </>
      )}
    </Screen>
  );
}
