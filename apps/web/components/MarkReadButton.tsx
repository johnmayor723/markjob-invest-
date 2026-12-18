"use client";
import { useRouter } from "next/navigation";
import { call } from "@/lib/client";

export function MarkReadButton() {
  const router = useRouter();
  return <button type="button" className="btn-outline" onClick={async () => { await call("/v1/notifications/read", { json: {} }); router.refresh(); }}>Mark all as read</button>;
}
