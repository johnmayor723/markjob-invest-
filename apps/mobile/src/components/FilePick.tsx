import { Alert, Platform, Pressable, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import type { PickedFile } from "@/lib/api";
import { C, F } from "@/lib/theme";
import { Icon } from "./Icon";

/** Pick a photo (camera or library) or a PDF. */
export function FilePick({ label, value, onChange, hint, error, pdf = true }: { label: string; value: PickedFile | null; onChange: (f: PickedFile | null) => void; hint?: string; error?: string; pdf?: boolean }) {
  const fromLibrary = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
    if (!r.canceled) { const a = r.assets[0]; onChange({ uri: a.uri, name: a.fileName ?? "photo.jpg", type: a.mimeType ?? "image/jpeg" }); }
  };
  const fromCamera = async () => {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return Alert.alert("Camera access is off", "Allow camera access in Settings, or choose a photo instead.");
    const r = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!r.canceled) { const a = r.assets[0]; onChange({ uri: a.uri, name: a.fileName ?? "photo.jpg", type: a.mimeType ?? "image/jpeg" }); }
  };
  const fromFiles = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: pdf ? ["application/pdf", "image/*"] : ["image/*"], copyToCacheDirectory: true });
    if (!r.canceled) { const a = r.assets[0]; onChange({ uri: a.uri, name: a.name, type: a.mimeType ?? "application/octet-stream" }); }
  };
  const choose = () => {
    if (Platform.OS === "web") return fromFiles();
    Alert.alert(label, undefined, [
      { text: "Take a photo", onPress: fromCamera },
      { text: "Choose a photo", onPress: fromLibrary },
      ...(pdf ? [{ text: "Choose a PDF", onPress: fromFiles }] : []),
      { text: "Cancel", style: "cancel" as const },
    ]);
  };
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontFamily: F.semi, fontSize: 13, color: C.ink }}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={value ? `${label}: ${value.name}. Change file` : `${label}: choose a file`} onPress={choose}
        style={{ borderWidth: 1.5, borderStyle: "dashed", borderColor: error ? C.red : "#9FB3A9", borderRadius: 14, padding: 16, alignItems: "center", gap: 4, backgroundColor: C.white }}>
        <Icon name={value ? "file" : "upload"} color={C.green} size={26} />
        <Text style={{ fontFamily: F.bold, color: C.ink }} numberOfLines={1}>{value ? value.name : "Choose a file"}</Text>
        <Text style={{ fontFamily: F.body, fontSize: 12.5, color: C.muted }}>{value ? "Tap to change" : hint ?? "Photo or PDF, up to 8 MB"}</Text>
      </Pressable>
      {error ? <Text style={{ fontFamily: F.semi, fontSize: 13, color: C.red }}>{error}</Text> : null}
    </View>
  );
}
