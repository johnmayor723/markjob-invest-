import { Redirect, Stack } from "expo-router";
import { homeFor, useAuth, type Role } from "@/lib/auth";
import { C } from "@/lib/theme";

/** Stack for one area of the app, open only to the given roles. */
export function AreaStack({ roles }: { roles: Role[] }) {
  const { user, locked } = useAuth();
  if (locked) return <Redirect href="/unlock" />;
  if (!user) return <Redirect href="/welcome" />;
  if (!roles.includes(user.role)) return <Redirect href={homeFor(user.role)} />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.sand } }} />;
}
