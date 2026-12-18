import { useLocalSearchParams } from "expo-router";
import { BackHeader, Screen } from "@/components/ui";
import { UnitDetail } from "@/components/UnitDetail";
import { useAuth } from "@/lib/auth";
export default function Unit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  return <Screen><BackHeader title="Unit" /><UnitDetail id={id} canEdit={user?.role === "ADMIN"} /></Screen>;
}
