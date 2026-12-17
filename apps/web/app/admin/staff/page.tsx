import { requireStaff } from "@/lib/session";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { getUser } from "@/lib/session";
import { ApiForm } from "@/components/AdminActions";
import type { User } from "@/lib/types";

export default async function Staff() {
  await requireStaff("staff.manage");
  const me = await getUser();
  if (me?.role !== "ADMIN") redirect("/admin");
  const { staff } = await api<{ staff: User[] }>("/v1/admin/staff");
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Staff</h1>
      <section className="card p-5">
        <table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
          <tbody>{staff.map((s) => <tr key={s.id}><td>{s.firstName} {s.lastName}</td><td>{s.email}</td><td>{s.role === "ADMIN" ? "Admin" : "Staff"}</td></tr>)}</tbody>
        </table>
      </section>
      <section className="card p-5">
        <h2 className="mb-2 text-[17px] font-bold text-forest">Change someone&apos;s access</h2>
        <p className="mb-4 text-sm text-muted">They need an account first. Staff can confirm payments, check IDs, post updates and manage leads. Admins can also change prices, post valuations and manage staff.</p>
        <ApiForm path="/v1/admin/staff" submit="Save access" className="flex flex-wrap items-end gap-3">
          <label className="field">Email<input name="email" type="email" required className="input w-72" /></label>
          <label className="field">Access<select name="role" className="input"><option value="STAFF">Staff</option><option value="ADMIN">Admin</option><option value="INVESTOR">No admin access</option></select></label>
        </ApiForm>
      </section>
    </div>
  );
}
