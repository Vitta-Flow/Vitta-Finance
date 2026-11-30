import { useCallback, useEffect, useState } from 'react';
import { financeDb } from '../db';
import { DEFAULT_SETTINGS } from '../db/seed';
import type {
  AppSettings,
  CategoryBudget,
  DatabaseSnapshot,
  NewTransactionInput,
  Transaction,
} from '../types/finance';

function sortSnapshotTransactions(snapshot: DatabaseSnapshot): DatabaseSnapshot {
  snapshot.transactions.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
  return snapshot;
}

export function useFinanceData(sessionKey: string | null = 'local') {
  const [state, setState] = useState<{
    key: string | null;
    snapshot: DatabaseSnapshot | null;
    error: string | null;
  }>({
    key: null,
    snapshot: null,
    error: null,
  });

  const refresh = useCallback(async () => {
    if (!sessionKey) return;
    try {
      const next = sortSnapshotTransactions(await financeDb.getSnapshot());
      setState({ key: sessionKey, snapshot: next, error: null });
    } catch (err) {
      setState((prev) => ({
        key: sessionKey,
        snapshot: prev.key === sessionKey ? prev.snapshot : null,
        error: err instanceof Error ? err.message : 'Failed to load finance data',
      }));
    }
  }, [sessionKey]);

  useEffect(() => {
    if (!sessionKey) return;
    let active = true;
    financeDb
      .getSnapshot()
      .then((next) => {
        if (!active) return;
        setState({
          key: sessionKey,
          snapshot: sortSnapshotTransactions(next),
          error: null,
        });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          key: sessionKey,
          snapshot: null,
          error: err instanceof Error ? err.message : 'Failed to load finance data',
        });
      });
    return () => {
      active = false;
    };
  }, [sessionKey]);

  const isCurrentSession = Boolean(sessionKey) && state.key === sessionKey;
  const loading = Boolean(sessionKey) && !isCurrentSession;
  const snapshot = isCurrentSession ? state.snapshot : null;
  const error = isCurrentSession ? state.error : null;

  const addTransaction = useCallback(
    async (input: NewTransactionInput): Promise<Transaction> => {
      const created = await financeDb.createTransaction(input);
      await refresh();
      return created;
    },
    [refresh]
  );

  const editTransaction = useCallback(
    async (id: string, patch: Partial<NewTransactionInput>): Promise<Transaction> => {
      const updated = await financeDb.updateTransaction(id, patch);
      await refresh();
      return updated;
    },
    [refresh]
  );

  const removeTransaction = useCallback(
    async (id: string): Promise<void> => {
      await financeDb.deleteTransaction(id);
      await refresh();
    },
    [refresh]
  );

  const saveBudget = useCallback(
    async (budget: CategoryBudget): Promise<void> => {
      await financeDb.upsertBudget(budget);
      await refresh();
    },
    [refresh]
  );

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>): Promise<void> => {
      await financeDb.updateSettings(patch);
      await refresh();
    },
    [refresh]
  );

  const exportBackup = useCallback(async (): Promise<DatabaseSnapshot> => {
    return financeDb.exportSnapshot();
  }, []);

  const importBackup = useCallback(
    async (data: DatabaseSnapshot): Promise<void> => {
      await financeDb.importSnapshot(data);
      await refresh();
    },
    [refresh]
  );

  const resetDemo = useCallback(async (): Promise<void> => {
    await financeDb.resetToSeed();
    await refresh();
  }, [refresh]);

  const clearDatabase = useCallback(async (): Promise<void> => {
    await financeDb.clearAll();
    await refresh();
  }, [refresh]);

  return {
    loading,
    error,
    adapterName: snapshot?.adapterName ?? financeDb.adapterName,
    updatedAt: snapshot?.updatedAt ?? '',
    transactions: snapshot?.transactions ?? [],
    budgets: snapshot?.budgets ?? [],
    settings: snapshot?.settings ?? DEFAULT_SETTINGS,
    addTransaction,
    editTransaction,
    removeTransaction,
    saveBudget,
    updateSettings,
    exportBackup,
    importBackup,
    resetDemo,
    clearDatabase,
  };
}
