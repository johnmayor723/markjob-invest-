import { Header, Screen } from "@/components/ui";
import { AssetRegister } from "@/components/AssetRegister";
export default function Assets() {
  return <Screen><Header eyebrow="Heirs Garden" title="Asset register" /><AssetRegister base="/office/units" /></Screen>;
}
