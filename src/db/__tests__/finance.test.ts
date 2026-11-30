import { describe, expect, it } from 'vitest';
import {
  calculateCategoryBreakdown,
  calculateDashboardSummary,
  calculateMonthlySeries,
} from '../../utils/financeMath';
import {
  LocalStorageFinanceRepository,
  type KeyValueStorage,
} from '../localStorageAdapter';
import { DEFAULT_BUDGETS, DEFAULT_SETTINGS } from '../seed';

class MockStorage implements KeyValueStorage {
  private store = new Map<string, string>();
  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

describe('LocalStorageFinanceRepository (temporary DB)', () => {
  it('auto-seeds on first read and supports full transaction CRUD', async () => {
    const repo = new LocalStorageFinanceRepository(new MockStorage(), 'test_key');

    const initial = await repo.listTransactions();
    expect(initial.length).toBeGreaterThan(10);

    const created = await repo.createTransaction({
      title: 'Bônus Trimestral',
      amount: 1500,
      type: 'income',
      category: 'salary',
      date: '2026-11-20',
      recurring: false,
    });
    expect(created.id).toBeTruthy();
    expect(created.amount).toBe(1500);

    const updated = await repo.updateTransaction(created.id, { amount: 1850 });
    expect(updated.amount).toBe(1850);

    await repo.deleteTransaction(created.id);
    const afterDelete = await repo.listTransactions();
    expect(afterDelete.some((tx) => tx.id === created.id)).toBe(false);
  });

  it('exports, clears, and imports snapshots cleanly', async () => {
    const repo = new LocalStorageFinanceRepository(new MockStorage(), 'test_key');
    const exported = await repo.exportSnapshot();

    const cleared = await repo.clearAll();
    expect(cleared.transactions).toHaveLength(0);
    expect(cleared.settings.initialBalance).toBe(0);

    const imported = await repo.importSnapshot(exported);
    expect(imported.transactions.length).toBe(exported.transactions.length);
  });
});

describe('financeMath calculations', () => {
  it('calculates saldo, dinheiro entrante mensal, gastos, and deltas accurately', () => {
    const settings = { ...DEFAULT_SETTINGS, initialBalance: 1000 };
    const transactions = [
      {
        id: '1',
        title: 'Salário Out',
        amount: 5000,
        type: 'income' as const,
        category: 'salary',
        date: '2026-10-05',
        createdAt: '2026-10-05T10:00:00Z',
      },
      {
        id: '2',
        title: 'Aluguel Out',
        amount: 2000,
        type: 'expense' as const,
        category: 'housing',
        date: '2026-10-06',
        createdAt: '2026-10-06T10:00:00Z',
      },
      {
        id: '3',
        title: 'Salário Nov',
        amount: 6000,
        type: 'income' as const,
        category: 'salary',
        date: '2026-11-05',
        createdAt: '2026-11-05T10:00:00Z',
      },
      {
        id: '4',
        title: 'Mercado Nov',
        amount: 1000,
        type: 'expense' as const,
        category: 'food',
        date: '2026-11-08',
        createdAt: '2026-11-08T10:00:00Z',
      },
      {
        id: '5',
        title: 'Aluguel Nov',
        amount: 1500,
        type: 'expense' as const,
        category: 'housing',
        date: '2026-11-10',
        createdAt: '2026-11-10T10:00:00Z',
      },
    ];

    const summary = calculateDashboardSummary(transactions, settings, '2026-11');
    // initial 1000 + (5000 + 6000) - (2000 + 1000 + 1500) = 7500
    expect(summary.totalBalance).toBe(7500);
    expect(summary.monthlyIncome).toBe(6000);
    expect(summary.monthlyExpense).toBe(2500);
    expect(summary.monthlyNet).toBe(3500);
    expect(summary.incomeDeltaPct).toBeCloseTo(20, 5); // 6000 vs 5000 = +20%
    expect(summary.expenseDeltaPct).toBeCloseTo(25, 5); // 2500 vs 2000 = +25%

    const series = calculateMonthlySeries(transactions, '2026-11', 'pt', 2);
    expect(series).toHaveLength(2);
    expect(series[0].income).toBe(5000);
    expect(series[0].expense).toBe(2000);
    expect(series[1].income).toBe(6000);
    expect(series[1].expense).toBe(2500);

    const breakdown = calculateCategoryBreakdown(transactions, '2026-11', DEFAULT_BUDGETS);
    expect(breakdown[0].category).toBe('housing');
    expect(breakdown[0].spent).toBe(1500);
    expect(breakdown[0].sharePct).toBeCloseTo(60, 5);
    expect(breakdown[1].category).toBe('food');
    expect(breakdown[1].spent).toBe(1000);
  });
});
