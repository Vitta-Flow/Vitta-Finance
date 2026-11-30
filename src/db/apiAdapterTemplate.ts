import type {
  AppSettings,
  CategoryBudget,
  DatabaseSnapshot,
  NewTransactionInput,
  Transaction,
} from '../types/finance';
import type { FinanceRepository } from './repository';

/**
 * Template adapter for trading the temporary LocalStorage database
 * for a real REST API, Supabase, or Node/SQLite/PostgreSQL backend.
 *
 * To activate:
 * 1. Implement your backend endpoints (or swap fetch calls for Supabase client calls).
 * 2. Update `src/db/index.ts` to export `new RestApiFinanceRepository('https://your-api.com')`.
 */
export class RestApiFinanceRepository implements FinanceRepository {
  readonly adapterName = 'REST / Cloud API';
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
    });
    if (!res.ok) {
      throw new Error(`API error ${res.status}: ${await res.text()}`);
    }
    return (await res.json()) as T;
  }

  getSnapshot(): Promise<DatabaseSnapshot> {
    return this.request<DatabaseSnapshot>('/snapshot');
  }

  listTransactions(): Promise<Transaction[]> {
    return this.request<Transaction[]>('/transactions');
  }

  createTransaction(input: NewTransactionInput): Promise<Transaction> {
    return this.request<Transaction>('/transactions', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  updateTransaction(id: string, patch: Partial<NewTransactionInput>): Promise<Transaction> {
    return this.request<Transaction>(`/transactions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }

  async deleteTransaction(id: string): Promise<void> {
    await this.request<void>(`/transactions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  getBudgets(): Promise<CategoryBudget[]> {
    return this.request<CategoryBudget[]>('/budgets');
  }

  upsertBudget(budget: CategoryBudget): Promise<CategoryBudget[]> {
    return this.request<CategoryBudget[]>('/budgets', {
      method: 'PUT',
      body: JSON.stringify(budget),
    });
  }

  getSettings(): Promise<AppSettings> {
    return this.request<AppSettings>('/settings');
  }

  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    return this.request<AppSettings>('/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }

  exportSnapshot(): Promise<DatabaseSnapshot> {
    return this.getSnapshot();
  }

  importSnapshot(snapshot: DatabaseSnapshot): Promise<DatabaseSnapshot> {
    return this.request<DatabaseSnapshot>('/snapshot/import', {
      method: 'POST',
      body: JSON.stringify(snapshot),
    });
  }

  resetToSeed(): Promise<DatabaseSnapshot> {
    return this.request<DatabaseSnapshot>('/snapshot/reset', { method: 'POST' });
  }

  clearAll(): Promise<DatabaseSnapshot> {
    return this.request<DatabaseSnapshot>('/snapshot/clear', { method: 'POST' });
  }
}
