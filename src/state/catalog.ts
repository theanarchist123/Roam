import { sampleStays } from '@/domain/sample';

export function useCatalog() {
  return { stays: sampleStays, sample: true, loading: false, error: null as string | null, retry: () => {} };
}

export function useStay(id: string | undefined) {
  const catalog = useCatalog();
  return { ...catalog, stay: catalog.stays.find((item) => item.id === id) };
}
