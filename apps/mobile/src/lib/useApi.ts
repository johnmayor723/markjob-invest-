import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { api } from "./api";

/** Loads a GET endpoint, reloads when the screen comes back into focus, and supports pull-to-refresh. */
export function useApi<T>(path: string | null, opts: { auth?: boolean } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [refreshing, setRefreshing] = useState(false);
  const first = useRef(true);
  const load = useCallback(async (pull = false) => {
    if (!path) return;
    pull ? setRefreshing(true) : setLoading((l) => l || first.current);
    try {
      setData(await api<T>(path, { auth: opts.auth }));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      first.current = false;
      setLoading(false); setRefreshing(false);
    }
  }, [path, opts.auth]);
  useEffect(() => { first.current = true; setData(null); load(); }, [load]);
  useFocusEffect(useCallback(() => { if (!first.current) load(); }, [load]));
  return { data, error, loading, refreshing, reload: () => load(true) };
}
