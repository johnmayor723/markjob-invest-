import Link from "next/link";
import { api } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import { MarkReadButton } from "./MarkReadButton";

type N = { id: string; title: string; body: string | null; link: string | null; readAt: string | null; createdAt: string };

export async function NotificationList() {
  const { notifications, unread } = await api<{ notifications: N[]; unread: number }>("/v1/notifications");
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold text-forest">Notifications</h1>
        {unread > 0 && <MarkReadButton />}
      </div>
      <section className="card divide-y divide-line">
        {notifications.map((n) => (
          <div key={n.id} className={`flex gap-3 p-4 ${n.readAt ? "" : "bg-mint/50"}`}>
            {!n.readAt && <span aria-hidden className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-teal" />}
            <div className="min-w-0">
              <p className="font-semibold">{n.link ? <Link href={n.link} className="text-forest">{n.title}</Link> : n.title}{!n.readAt && <span className="sr-only"> (unread)</span>}</p>
              {n.body && <p className="text-sm">{n.body}</p>}
              <p className="text-xs text-muted">{fmtDate(n.createdAt, "long")} {new Date(n.createdAt).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })}</p>
            </div>
          </div>
        ))}
        {notifications.length === 0 && <p className="p-5 text-muted">No notifications yet.</p>}
      </section>
    </div>
  );
}
