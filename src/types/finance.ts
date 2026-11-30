export type TransactionType = 'income' | 'expense';

export type CurrencyCode = 'BRL' | 'USD' | 'EUR';

export type LanguageCode = 'pt' | 'en';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  /** ISO date string in YYYY-MM-DD format */
  date: string;
  recurring?: boolean;
  notes?: string;
  createdAt: string;
}

export type NewTransactionInput = Omit<Transaction, 'id' | 'createdAt'>;

export interface CategoryBudget {
  category: string;
  limit: number;
}

export interface AppSettings {
  currency: CurrencyCode;
  language: LanguageCode;
  /** Starting balance before recorded transactions */
  initialBalance: number;
  hideBalances: boolean;
  /** Target monthly savings amount */
  monthlyGoal: number;
  /** Display name shown in sidebar greeting */
  userName?: string;
}

export interface DatabaseSnapshot {
  version: number;
  adapterName: string;
  updatedAt: string;
  transactions: Transaction[];
  budgets: CategoryBudget[];
  settings: AppSettings;
}

export interface DashboardSummary {
  /** Total account balance: initialBalance + all income - all expenses */
  totalBalance: number;
  /** Balance accumulated up to the end of the selected month */
  balanceAtSelectedMonth: number;
  /** Total income in the selected month */
  monthlyIncome: number;
  /** Total expenses in the selected month */
  monthlyExpense: number;
  /** monthlyIncome - monthlyExpense */
  monthlyNet: number;
  /** Percentage of monthly income saved (can be negative if overspent) */
  savingsRate: number;
  incomeCount: number;
  expenseCount: number;
  /** Percentage change vs previous month (null when previous month was 0) */
  incomeDeltaPct: number | null;
  expenseDeltaPct: number | null;
}

export interface MonthlySeriesPoint {
  month: string; // YYYY-MM
  label: string;
  income: number;
  expense: number;
  net: number;
}

export interface CategoryBreakdownItem {
  category: string;
  spent: number;
  sharePct: number;
  budgetLimit: number | null;
  budgetUsedPct: number | null;
  color: string;
}
