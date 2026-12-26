import { createContext, useContext, type PropsWithChildren } from 'react';

import { sampleStays } from '@/domain/sample';
import type { Stay } from '@/domain/stays';
import { useAccount } from './account';
import { useApiResult } from './api-result';

type Catalog = { stays: Stay[]; sample: boolean; loading: boolean; error: string | null; retry(): void };
const Context = createContext<Catalog | null>(null);

export function CatalogProvider({ children }: PropsWithChildren) {
  const { ready, user } = useAccount();
  const live = useApiResult<{ stays: Stay[] }>(user ? 'catalog' : null);
  const catalog = user ? { ...live, stays: live.data?.stays ?? [], sample: false }
    : { stays: ready ? sampleStays : [], sample: true, loading: !ready, error: null, retry: live.retry };
  return <Context.Provider value={catalog}>{children}</Context.Provider>;
}

export function useCatalog() {
  const catalog = useContext(Context);
  if (!catalog) throw new Error('CatalogProvider is missing');
  return catalog;
}

export function useStay(id: string | undefined) {
  const { ready, user } = useAccount();
  const catalog = useCatalog();
  const cached = catalog.stays.find((item) => item.id === id);
  const detail = useApiResult<{ stay: Stay | null }>(user && id && !cached ? 'catalog?id=' + encodeURIComponent(id) : null);
  return {
    stay: cached ?? detail.data?.stay ?? undefined,
    sample: catalog.sample,
    loading: !cached && (!ready || detail.loading),
    error: cached ? null : detail.error,
    retry: detail.retry,
  };
}
