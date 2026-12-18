import { Share, Switch, View } from "react-native";
import { router } from "expo-router";
import { Button, Card, Header, List, ListRow, Screen, Status, T } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { C, F } from "@/lib/theme";
import { Text } from "react-native";

export default function Profile() {
  const { user, signOut, biometrics, setBiometrics } = useAuth();
  if (!user) return null;
  return (
    <Screen>
      <Header eyebrow="Account" title="Profile" />
      <Card style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.forest, alignItems: "center", justifyContent: "center" }}><Text style={{ fontFamily: F.display, color: C.white }}>{user.firstName[0]}{user.lastName[0]}</Text></View>
        <View style={{ flex: 1 }}><T.strong>{user.firstName} {user.lastName}</T.strong><T.label>{user.email}</T.label><T.label>{user.phone}{user.phoneVerified ? " · verified" : ""}</T.label></View>
      </Card>
      <List>
        <ListRow first title="Identity check" sub={user.kycStatus === "APPROVED" ? "Approved" : user.kycStatus === "PENDING" ? "Being checked" : "Needed before you buy"} right={<Status value={user.kycStatus} />} onPress={() => router.push("/kyc")} />
        {!user.phoneVerified ? <ListRow title="Confirm your phone number" sub="We'll text you a code" onPress={() => router.push("/verify-phone")} /> : null}
        <ListRow title="Notifications" onPress={() => router.push("/client/notifications")} />
        <ListRow title="Change password" sub="We'll email you a link" onPress={() => router.push("/forgot-password")} />
      </List>
      {biometrics.available ? (
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ flex: 1 }}><T.strong>Unlock with fingerprint or face</T.strong><T.label>Skip your password on this phone</T.label></View>
          <Switch accessibilityLabel="Unlock with fingerprint or face" value={biometrics.enabled} onValueChange={setBiometrics} trackColor={{ true: C.teal }} />
        </Card>
      ) : null}
      <Card style={{ gap: 8 }}>
        <T.strong>Refer a friend</T.strong>
        <T.label>Earn a reward when someone you refer makes their first payment.</T.label>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: C.sand, borderRadius: 10, padding: 12 }}>
          <Text style={{ fontFamily: F.bold, fontSize: 16, letterSpacing: 1 }}>{user.referralCode}</Text>
          <Button title="Share" kind="outline" style={{ minHeight: 40 }} onPress={() => Share.share({ message: `Join me on Markjob Real Estate and use my code ${user.referralCode}: https://markjobestate.com/register?ref=${user.referralCode}` })} />
        </View>
      </Card>
      <Button title="Sign out" kind="outline" onPress={async () => { await signOut(); router.replace("/welcome"); }} />
    </Screen>
  );
}
