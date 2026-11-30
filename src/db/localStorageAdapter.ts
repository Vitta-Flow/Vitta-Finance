import type {
  AppSettings,
  CategoryBudget,
  DatabaseSnapshot,
  NewTransactionInput,
  Transaction,
} from '../types/finance';
import type { FinanceRepository } from './repository';
import {
  createEmptySnapshot,
  createSeedSnapshot,
  DEFAULT_BUDGETS,
  DEFAULT_SETTINGS,
} from './seed';

export const LOCAL_STORAGE_KEY = 'vitta_flow_db_v1';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

class MemoryStorageFallback implements KeyValueStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function getDefaultStorage(): KeyValueStorage {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return new MemoryStorageFallback();
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Temporary browser-local database using localStorage.
 * Implements the async FinanceRepository interface so it can be replaced
 * later by a remote/cloud database with zero UI refactoring.
 */
export class LocalStorageFinanceRepository implements FinanceRepository {
  readonly adapterName = 'LocalStorage (Temporário)';
  private readonly storage: KeyValueStorage;
  private readonly storageKey: string;

  constructor(storage?: KeyValueStorage, storageKey = LOCAL_STORAGE_KEY) {
    this.storage = storage ?? getDefaultStorage();
    this.storageKey = storageKey;
  }

  private readOrSeed(): DatabaseSnapshot {
    const raw = this.storage.getItem(this.storageKey);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<DatabaseSnapshot>;
        if (parsed && Array.isArray(parsed.transactions)) {
          return {
            version: parsed.version ?? 1,
            adapterName: this.adapterName,
            updatedAt: parsed.updatedAt ?? new Date().toISOString(),
            transactions: parsed.transactions,
            budgets: Array.isArray(parsed.budgets) ? parsed.budgets : clone(DEFAULT_BUDGETS),
            settings: {
              ...DEFAULT_SETTINGS,
              ...(parsed.settings ?? {}),
            },
          };
        }
      } catch {
        // Corrupted payload falls back to fresh seed
      }
    }

    const seeded = createSeedSnapshot(this.adapterName);
    this.write(seeded);
    return seeded;
  }

  private write(snapshot: DatabaseSnapshot): DatabaseSnapshot {
    const next: DatabaseSnapshot = {
      ...snapshot,
      version: 1,
      adapterName: this.adapterName,
      updatedAt: new Date().toISOString(),
    };
    this.storage.setItem(this.storageKey, JSON.stringify(next));
    return clone(next);
  }

  async getSnapshot(): Promise<DatabaseSnapshot> {
    return clone(this.readOrSeed());
  }

  async listTransactions(): Promise<Transaction[]> {
    const db = this.readOrSeed();
    return clone(db.transactions).sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  async createTransaction(input: NewTransactionInput): Promise<Transaction> {
    const db = this.readOrSeed();
    const created: Transaction = {
      ...input,
      amount: Math.abs(Number(input.amount)),
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    db.transactions.unshift(created);
    this.write(db);
    return clone(created);
  }

  async updateTransaction(
    id: string,
    patch: Partial<NewTransactionInput>
  ): Promise<Transaction> {
    const db = this.readOrSeed();
    const index = db.transactions.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new Error(`Transaction not found: ${id}`);
    }
    const current = db.transactions[index];
    const updated: Transaction = {
      ...current,
      ...patch,
      amount:
        patch.amount !== undefined ? Math.abs(Number(patch.amount)) : current.amount,
    };
    db.transactions[index] = updated;
    this.write(db);
    return clone(updated);
  }

  async deleteTransaction(id: string): Promise<void> {
    const db = this.readOrSeed();
    db.transactions = db.transactions.filter((t) => t.id !== id);
    this.write(db);
  }

  async getBudgets(): Promise<CategoryBudget[]> {
    return clone(this.readOrSeed().budgets);
  }

  async upsertBudget(budget: CategoryBudget): Promise<CategoryBudget[]> {
    const db = this.readOrSeed();
    const cleanLimit = Math.max(0, Number(budget.limit) || 0);
    const idx = db.budgets.findIndex((b) => b.category === budget.category);
    if (idx === -1) {
      db.budgets.push({ category: budget.category, limit: cleanLimit });
    } else {
      db.budgets[idx] = { category: budget.category, limit: cleanLimit };
    }
    this.write(db);
    return clone(db.budgets);
  }

  async getSettings(): Promise<AppSettings> {
    return clone(this.readOrSeed().settings);
  }

  async updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    const db = this.readOrSeed();
    db.settings = {
      ...db.settings,
      ...patch,
    };
    this.write(db);
    return clone(db.settings);
  }

  async exportSnapshot(): Promise<DatabaseSnapshot> {
    return this.getSnapshot();
  }

  async importSnapshot(snapshot: DatabaseSnapshot): Promise<DatabaseSnapshot> {
    if (!snapshot || !Array.isArray(snapshot.transactions)) {
      throw new Error('Invalid snapshot structure');
    }
    const sanitized: DatabaseSnapshot = {
      version: 1,
      adapterName: this.adapterName,
      updatedAt: new Date().toISOString(),
      transactions: snapshot.transactions.map((t) => ({
        id: String(t.id || generateId()),
        title: String(t.title || ''),
        amount: Math.abs(Number(t.amount) || 0),
        type: t.type === 'income' ? 'income' : 'expense',
        category: String(t.category || 'other_expense'),
        date: String(t.date || new Date().toISOString().slice(0, 10)),
        recurring: Boolean(t.recurring),
        notes: t.notes ? String(t.notes) : undefined,
        createdAt: String(t.createdAt || new Date().toISOString()),
      })),
      budgets: Array.isArray(snapshot.budgets)
        ? snapshot.budgets.map((b) => ({
            category: String(b.category),
            limit: Math.max(0, Number(b.limit) || 0),
          }))
        : clone(DEFAULT_BUDGETS),
      settings: {
        ...DEFAULT_SETTINGS,
        ...(snapshot.settings ?? {}),
      },
    };
    return this.write(sanitized);
  }

  async resetToSeed(): Promise<DatabaseSnapshot> {
    const seeded = createSeedSnapshot(this.adapterName);
    return this.write(seeded);
  }

  async clearAll(): Promise<DatabaseSnapshot> {
    const empty = createEmptySnapshot(this.adapterName);
    return this.write(empty);
  }
}
