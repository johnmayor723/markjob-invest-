import { useLocalSearchParams } from "expo-router";
import { BackHeader, Screen } from "@/components/ui";
import { UnitDetail } from "@/components/UnitDetail";
export default function Unit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Screen><BackHeader title="Unit" /><UnitDetail id={id} sales /></Screen>;
}
