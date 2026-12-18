import { useState } from "react";
import { ApiError } from "./api";

/** Form state with field errors from the API (422 details) and a top-level message. */
export function useForm<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof T) => (v: string) => setValues((x) => ({ ...x, [k]: v }));
  async function submit<R>(fn: (v: T) => Promise<R>): Promise<R | undefined> {
    setBusy(true); setErrors({}); setError("");
    try {
      return await fn(values);
    } catch (e) {
      if (e instanceof ApiError && e.details) setErrors(Object.fromEntries(Object.entries(e.details).map(([k, v]) => [k, v?.[0] ?? ""])));
      setError((e as Error).message);
      return undefined;
    } finally {
      setBusy(false);
    }
  }
  return { values, set, setValues, errors, setErrors, error, setError, busy, submit };
}
