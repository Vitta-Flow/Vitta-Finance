import type {
  AppSettings,
  CategoryBudget,
  DatabaseSnapshot,
  NewTransactionInput,
  Transaction,
} from '../types/finance';

/**
 * Database-agnostic repository contract for Vitta Flow.
 *
 * Every method returns a Promise so swapping from the temporary
 * LocalStorage adapter to Supabase, PostgreSQL/REST, or Firebase
 * requires zero changes to React components or hooks.
 */
export interface FinanceRepository {
  readonly adapterName: string;

  getSnapshot(): Promise<DatabaseSnapshot>;
  listTransactions(): Promise<Transaction[]>;
  createTransaction(input: NewTransactionInput): Promise<Transaction>;
  updateTransaction(id: string, patch: Partial<NewTransactionInput>): Promise<Transaction>;
  deleteTransaction(id: string): Promise<void>;

  getBudgets(): Promise<CategoryBudget[]>;
  upsertBudget(budget: CategoryBudget): Promise<CategoryBudget[]>;

  getSettings(): Promise<AppSettings>;
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>;

  exportSnapshot(): Promise<DatabaseSnapshot>;
  importSnapshot(snapshot: DatabaseSnapshot): Promise<DatabaseSnapshot>;
  resetToSeed(): Promise<DatabaseSnapshot>;
  clearAll(): Promise<DatabaseSnapshot>;
}
