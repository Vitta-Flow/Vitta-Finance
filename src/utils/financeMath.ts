import { getCategoryColor } from '../constants/categories';
import type {
  AppSettings,
  CategoryBreakdownItem,
  CategoryBudget,
  CurrencyCode,
  DashboardSummary,
  LanguageCode,
  MonthlySeriesPoint,
  Transaction,
} from '../types/finance';

export function getCurrentMonthKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getTodayIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftMonthKey(yyyyMm: string, deltaMonths: number): string {
  const [yStr, mStr] = yyyyMm.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const shifted = new Date(year, monthIndex + deltaMonths, 1);
  return getCurrentMonthKey(shifted);
}

export function formatMonthLabel(
  yyyyMm: string,
  language: LanguageCode,
  variant: 'long' | 'short' = 'long'
): string {
  const [yStr, mStr] = yyyyMm.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1, 1);
  const locale = language === 'pt' ? 'pt-BR' : 'en-US';
  if (variant === 'short') {
    const monthShort = new Intl.DateTimeFormat(locale, { month: 'short' })
      .format(date)
      .replace('.', '');
    return monthShort.charAt(0).toUpperCase() + monthShort.slice(1);
  }
  const formatted = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatDateLabel(isoDate: string, language: LanguageCode): string {
  const [yStr, mStr, dStr] = isoDate.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1, Number(dStr));
  const locale = language === 'pt' ? 'pt-BR' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
  }).format(date);
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  hidden = false
): string {
  if (hidden) {
    const symbol = currency === 'BRL' ? 'R$' : currency === 'EUR' ? '€' : '$';
    return `${symbol} •••••`;
  }
  const locale = currency === 'BRL' ? 'pt-BR' : currency === 'EUR' ? 'de-DE' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function calcDeltaPct(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

export function calculateDashboardSummary(
  transactions: Transaction[],
  settings: AppSettings,
  selectedMonth: string
): DashboardSummary {
  const previousMonth = shiftMonthKey(selectedMonth, -1);

  let allIncome = 0;
  let allExpense = 0;
  let upToMonthIncome = 0;
  let upToMonthExpense = 0;

  let monthlyIncome = 0;
  let monthlyExpense = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  let prevMonthIncome = 0;
  let prevMonthExpense = 0;

  for (const tx of transactions) {
    const txMonth = tx.date.slice(0, 7);
    const isIncome = tx.type === 'income';

    if (isIncome) allIncome += tx.amount;
    else allExpense += tx.amount;

    if (txMonth <= selectedMonth) {
      if (isIncome) upToMonthIncome += tx.amount;
      else upToMonthExpense += tx.amount;
    }

    if (txMonth === selectedMonth) {
      if (isIncome) {
        monthlyIncome += tx.amount;
        incomeCount += 1;
      } else {
        monthlyExpense += tx.amount;
        expenseCount += 1;
      }
    } else if (txMonth === previousMonth) {
      if (isIncome) prevMonthIncome += tx.amount;
      else prevMonthExpense += tx.amount;
    }
  }

  const monthlyNet = monthlyIncome - monthlyExpense;
  const savingsRate = monthlyIncome > 0 ? (monthlyNet / monthlyIncome) * 100 : 0;

  return {
    totalBalance: settings.initialBalance + allIncome - allExpense,
    balanceAtSelectedMonth: settings.initialBalance + upToMonthIncome - upToMonthExpense,
    monthlyIncome,
    monthlyExpense,
    monthlyNet,
    savingsRate,
    incomeCount,
    expenseCount,
    incomeDeltaPct: calcDeltaPct(monthlyIncome, prevMonthIncome),
    expenseDeltaPct: calcDeltaPct(monthlyExpense, prevMonthExpense),
  };
}

export function calculateMonthlySeries(
  transactions: Transaction[],
  selectedMonth: string,
  language: LanguageCode,
  monthsCount = 6
): MonthlySeriesPoint[] {
  const buckets = new Map<string, { income: number; expense: number }>();
  const months: string[] = [];

  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const key = shiftMonthKey(selectedMonth, -i);
    months.push(key);
    buckets.set(key, { income: 0, expense: 0 });
  }

  for (const tx of transactions) {
    const key = tx.date.slice(0, 7);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    if (tx.type === 'income') bucket.income += tx.amount;
    else bucket.expense += tx.amount;
  }

  return months.map((month) => {
    const bucket = buckets.get(month) ?? { income: 0, expense: 0 };
    return {
      month,
      label: formatMonthLabel(month, language, 'short'),
      income: bucket.income,
      expense: bucket.expense,
      net: bucket.income - bucket.expense,
    };
  });
}

export function calculateCategoryBreakdown(
  transactions: Transaction[],
  selectedMonth: string,
  budgets: CategoryBudget[]
): CategoryBreakdownItem[] {
  const spentByCategory = new Map<string, number>();
  let totalExpense = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (tx.date.slice(0, 7) !== selectedMonth) continue;
    totalExpense += tx.amount;
    spentByCategory.set(
      tx.category,
      (spentByCategory.get(tx.category) ?? 0) + tx.amount
    );
  }

  const budgetMap = new Map<string, number>(
    budgets.map((b) => [b.category, b.limit])
  );

  return Array.from(spentByCategory.entries())
    .map(([category, spent]) => {
      const budgetLimit = budgetMap.get(category) ?? null;
      const budgetUsedPct =
        budgetLimit && budgetLimit > 0 ? (spent / budgetLimit) * 100 : null;
      return {
        category,
        spent,
        sharePct: totalExpense > 0 ? (spent / totalExpense) * 100 : 0,
        budgetLimit,
        budgetUsedPct,
        color: getCategoryColor(category),
      };
    })
    .sort((a, b) => b.spent - a.spent);
}
