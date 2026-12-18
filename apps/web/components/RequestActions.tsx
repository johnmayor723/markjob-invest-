"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call } from "@/lib/client";
import { CopyButton } from "./CopyButton";

/** path: where the button posts. With action, it sends { action, note }; with comment, { body: note }; otherwise nothing. */
export type Btn = { key: string; path: string; action?: string; comment?: boolean; label: string; tone: "primary" | "dark" | "outline" | "danger"; needsNote?: boolean; confirm?: string };

/** Buttons with one shared note box: manager decisions, MD review, comments and withdrawals. */
export function RequestActions({ buttons, notePlaceholder, title }: { buttons: Btn[]; notePlaceholder?: string; title: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; err?: string; link?: string }>({});
  const cls = { primary: "btn-primary", dark: "btn-dark", outline: "btn-outline", danger: "btn-outline border-danger text-danger" };
  return (
    <section className="card p-6">
      <h2 className="text-lg font-bold text-forest">{title}</h2>
      <label className="field mt-3">Note{buttons.some((b) => b.needsNote) ? " (needed to query, reject or reverse)" : ""}
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={notePlaceholder} className="input" />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        {buttons.map((b) => (
          <button key={b.key} type="button" disabled={!!busy} className={cls[b.tone]} onClick={async () => {
            if (b.needsNote && !note.trim()) return setMsg({ err: "Add a note first, saying why." });
            if (b.confirm && !window.confirm(b.confirm)) return;
            setBusy(b.key); setMsg({});
            try {
              const r = await call<{ setPasswordLink?: string }>(b.path, { json: b.comment ? { body: note } : b.action ? { action: b.action, note: note || undefined } : {} });
              setMsg({ ok: "Done.", link: r.setPasswordLink }); setNote(""); router.refresh();
            } catch (e) { setMsg({ err: (e as Error).message }); }
            setBusy("");
          }}>{busy === b.key ? "…" : b.label}</button>
        ))}
      </div>
      {msg.err && <p role="alert" className="error-text mt-3">{msg.err}</p>}
      {msg.ok && <p role="status" className="mt-3 text-sm font-semibold text-teal-dark">{msg.ok}</p>}
      {msg.link && (
        <div className="mt-3 rounded-xl bg-mint p-4 text-sm text-teal-dark">
          <p>Client account created. They&apos;ve been emailed a link to set their password. You can also send it yourself:</p>
          <p className="mt-2 break-all rounded-lg bg-white px-3 py-2 font-mono text-xs text-ink">{msg.link}</p>
          <div className="mt-2"><CopyButton text={msg.link} /></div>
        </div>
      )}
    </section>
  );
}
