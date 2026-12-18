import { useState } from "react";
import { Alert, Platform, View } from "react-native";
import { Button, Card, ErrorBox, Field, Notice, T } from "@/components/ui";
import { api } from "@/lib/api";

export type Act = { key: string; label: string; path: string; action?: string; comment?: boolean; kind?: "primary" | "dark" | "outline" | "danger"; needsNote?: boolean; confirm?: string };

const ask = (msg: string) => Platform.OS === "web" ? Promise.resolve(globalThis.confirm?.(msg) ?? true)
  : new Promise<boolean>((res) => Alert.alert("Are you sure?", msg, [{ text: "Cancel", style: "cancel", onPress: () => res(false) }, { text: "Yes", style: "destructive", onPress: () => res(true) }]));

/** A note box with action buttons: approve, query, reject, reverse, comment, withdraw. */
export function NoteActions({ title, acts, onDone }: { title: string; acts: Act[]; onDone: () => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const run = async (a: Act) => {
    setErr(""); setOk("");
    if ((a.needsNote || a.comment) && !note.trim()) return setErr("Add a note first, saying why.");
    if (a.confirm && !(await ask(a.confirm))) return;
    setBusy(a.key);
    try {
      const r = await api<{ setPasswordLink?: string }>(a.path, { json: a.comment ? { body: note } : a.action ? { action: a.action, note: note || undefined } : {} });
      setNote(""); setOk(r.setPasswordLink ? `Done. The client has been emailed a link to set their password.` : "Done.");
      onDone();
    } catch (e) { setErr((e as Error).message); }
    setBusy("");
  };
  return (
    <Card style={{ gap: 10 }}>
      <T.h2>{title}</T.h2>
      <Field label={acts.some((a) => a.needsNote) ? "Note (needed to query, reject or reverse)" : "Note"} value={note} onChangeText={setNote} multiline />
      {err ? <ErrorBox message={err} /> : null}
      {ok ? <Notice text={ok} /> : null}
      <View style={{ gap: 8 }}>
        {acts.map((a) => <Button key={a.key} title={a.label} kind={a.kind ?? "outline"} loading={busy === a.key} disabled={!!busy && busy !== a.key} onPress={() => run(a)} />)}
      </View>
    </Card>
  );
}
