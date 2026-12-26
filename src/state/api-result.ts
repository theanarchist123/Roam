import { useEffect, useEffectEvent, useState } from 'react';

import { useAccount } from './account';
import { requestApi } from './api';

type ResponseState<T> = { key: string; data: T | null; error: string | null };

export function useApiResult<T>(path: string | null, body?: string) {
  const { getToken, user } = useAccount();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<ResponseState<T>>();
  const key = user && path ? JSON.stringify([user.id, path, revision, body]) : null;

  const load = useEffectEvent(async (url: string, payload: string | undefined, signal: AbortSignal) => {
    const token = await getToken();
    if (!token) throw new Error('Your session has expired. Sign in again.');
    return requestApi<T>(url, token, { signal, ...(payload === undefined ? {} : { method: 'POST', body: payload }) });
  });

  useEffect(() => {
    if (!key || !path) return;
    const controller = new AbortController();
    void load(path, body, controller.signal).then((data) => {
      if (!controller.signal.aborted) setState({ key, data, error: null });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({
        key, data: null, error: error instanceof Error ? error.message : 'Could not connect to Roam.',
      });
    });
    return () => controller.abort();
  }, [body, key, path]);

  const current = key && state?.key === key ? state : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: key !== null && current === null,
    retry: () => setRevision((previous) => previous + 1),
  };
}
