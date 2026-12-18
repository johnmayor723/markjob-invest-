import Link from "next/link";
import { formatNaira, LABELS } from "@markjob/shared";
import { Status } from "./Status";
import { fmtDate } from "@/lib/format";
import type { RequestRow } from "@/lib/requests";

export function RequestTable({ rows, base, showSender = true }: { rows: RequestRow[]; base: string; showSender?: boolean }) {
  if (!rows.length) return <p className="text-muted">Nothing here.</p>;
  return (
    <div className="hscroll">
      <table className="tbl min-w-[860px]">
        <thead><tr><th>Sent</th><th>Request</th>{showSender && <th>From</th>}<th className="text-right">Amount</th><th>Status</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap">{fmtDate(r.createdAt)}</td>
              <td><Link href={`${base}/${r.id}`} className="font-semibold text-forest">{r.title}</Link><br /><span className="text-xs text-muted">{LABELS[r.type]} · {r.reference}</span></td>
              {showSender && <td className="text-sm">{r.submittedBy?.firstName} {r.submittedBy?.lastName}</td>}
              <td className="text-right">{r.amount ? formatNaira(r.amount) : ""}</td>
              <td>
                <Status value={r.status} />
                {r.status === "APPROVED" && !r.mdReviewedAt && <span className="mt-1 block text-xs text-muted">Not yet reviewed by MD</span>}
                {r.mdQueried && <span className="mt-1 block text-xs font-semibold text-amber-ink">MD query open</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
