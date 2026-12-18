import * as WebBrowser from "expo-web-browser";
import { api } from "./api";

/** Opens a document in the in-app browser through a short-lived signed link. */
export async function openDoc(id: string) {
  const { url } = await api<{ url: string }>(`/v1/me/documents/${id}/link`);
  await WebBrowser.openBrowserAsync(url);
}
