import { JOB_TYPES, type Job } from "@/lib/careers";

export function JobFields({ job }: { job?: Job }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <label className="field">Job title<input name="title" required defaultValue={job?.title} className="input" /></label>
      <label className="field">Web address (slug)<input name="slug" required pattern="[a-z0-9-]+" defaultValue={job?.slug} placeholder="sales-executive" className="input" /></label>
      <label className="field">Department<input name="department" required defaultValue={job?.department} placeholder="Sales" className="input" /></label>
      <label className="field">Location<input name="location" required defaultValue={job?.location} placeholder="Lagos" className="input" /></label>
      <label className="field">Type<select name="type" defaultValue={job?.type ?? "FULL_TIME"} className="input">{JOB_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label className="field">Closing date (optional)<input name="closesAt" type="date" defaultValue={job?.closesAt?.slice(0, 10) ?? ""} className="input" /></label>
      <label className="field md:col-span-2">Short summary<input name="summary" required maxLength={400} defaultValue={job?.summary} className="input" /></label>
      <label className="field md:col-span-2">Full description<textarea name="description" required rows={10} defaultValue={job?.description} className="input" /><span className="text-sm font-normal text-muted">Plain text. Start a line with “- ” for a bullet point.</span></label>
      <label className="field">Status<select name="status" defaultValue={job?.status ?? "DRAFT"} className="input"><option value="DRAFT">Draft (hidden)</option><option value="OPEN">Open (on the careers page)</option><option value="CLOSED">Closed</option></select></label>
    </div>
  );
}
