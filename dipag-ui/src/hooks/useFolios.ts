import { useCallback, useEffect, useState } from 'react';
import { foliosApi } from '../api/folios';
import type { Folio, FolioPatch, NewFolioInput } from '../types';

export function useFolios() {
  const [folios, setFolios] = useState<Folio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setFolios(await foliosApi.list());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los folios');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = useCallback(async (input: NewFolioInput) => {
    const created = await foliosApi.create(input);
    setFolios((prev) => [created, ...prev]);
    return created;
  }, []);

  const update = useCallback(async (id: string, patch: FolioPatch) => {
    const updated = await foliosApi.update(id, patch);
    setFolios((prev) => prev.map((f) => (f.id === id ? { ...f, ...updated } : f)));
  }, []);

  return { folios, loading, error, reload: load, create, update };
}
