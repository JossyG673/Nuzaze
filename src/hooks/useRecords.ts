import { useCallback, useEffect, useState } from 'react';
import type { CollectionName } from '../lib/db';
import { deleteRecord, listRecords, putRecord } from '../lib/vault';
import { useApp } from '../state/appStore';

export interface StoredRecord {
  id: string;
  updatedAt?: string;
  createdAt?: string;
}

/** Loads an encrypted collection and keeps it in sync with global writes. */
export function useRecords<T extends StoredRecord>(collection: CollectionName, sortBy: 'updatedAt' | 'createdAt' = 'updatedAt') {
  const dataVersion = useApp((state) => state.dataVersion);
  const locked = useApp((state) => state.locked);
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (locked) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const records = await listRecords<T>(collection);
      records.sort((a, b) => {
        const av = (a[sortBy] as string | undefined) ?? '';
        const bv = (b[sortBy] as string | undefined) ?? '';
        return bv.localeCompare(av);
      });
      setItems(records);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'መረጃን መመለስ አልተቻለም');
    } finally {
      setLoading(false);
    }
  }, [collection, locked, sortBy]);

  useEffect(() => {
    void reload();
  }, [reload, dataVersion]);

  const save = useCallback(
    async (record: T) => {
      await putRecord(collection, record);
      useApp.getState().bumpData();
    },
    [collection],
  );

  const remove = useCallback(
    async (id: string) => {
      await deleteRecord(collection, id);
      useApp.getState().bumpData();
    },
    [collection],
  );

  return { items, loading, error, reload, save, remove, setItems };
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
