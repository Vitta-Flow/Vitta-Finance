import { ArrowRight, Pencil, Plus, Repeat, Trash2 } from 'lucide-react';
import { getCategoryColor, getCategoryLabel } from '../constants/categories';
import { getCopy } from '../constants/i18n';
import type {
  AppSettings,
  CategoryBreakdownItem,
  DashboardSummary,
  Transaction,
} from '../types/finance';
import { formatCurrency, formatDateLabel } from '../utils/financeMath';
import { CategoryDonutChart } from './CategoryDonutChart';

interface DashboardViewProps {
  summary: DashboardSummary;
  categoryBreakdown: CategoryBreakdownItem[];
  monthExpenses: Transaction[];
  settings: AppSettings;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onNavigateTransactions: () => void;
  onQuickAddType: (type: 'income' | 'expense') => void;
}

export function DashboardView({
  summary,
  categoryBreakdown,
  monthExpenses,
  settings,
  onEditTransaction,
  onDeleteTransaction,
  onNavigateTransactions,
  onQuickAddType,
}: DashboardViewProps) {
  const t = getCopy(settings.language);
  const { currency, hideBalances, language } = settings;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left 8 Columns: Saldo + Gasto on top, Categoria de Gastos below */}
      <div className="flex flex-col gap-6 lg:col-span-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* Card 1: Saldo */}
          <div className="group relative flex flex-col justify-between rounded-2xl bg-[#000830] p-6 sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-normal text-white/80">{t.balanceShort}</p>
              <button
                type="button"
                onClick={() => onQuickAddType('income')}
                title={t.typeIncome}
                aria-label={t.typeIncome}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/5 text-white/50 opacity-0 transition-all hover:bg-[#8efe00] hover:text-[#000830] group-hover:opacity-100 focus:opacity-100"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <p className="tabular-nums mt-3 text-3xl font-bold tracking-tight text-[#8efe00] sm:text-4xl">
              {formatCurrency(summary.totalBalance, currency, hideBalances)}
            </p>
          </div>

          {/* Card 2: Gasto */}
          <div className="group relative flex flex-col justify-between rounded-2xl bg-[#000830] p-6 sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-normal text-white/80">{t.expenseShort}</p>
              <button
                type="button"
                onClick={() => onQuickAddType('expense')}
                title={t.typeExpense}
                aria-label={t.typeExpense}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/5 text-white/50 opacity-0 transition-all hover:bg-[#8efe00] hover:text-[#000830] group-hover:opacity-100 focus:opacity-100"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <p className="tabular-nums mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {formatCurrency(summary.monthlyExpense, currency, hideBalances)}
            </p>
          </div>
        </div>

        {/* Bottom Wide Card: Categoria de Gastos */}
        <div className="flex-1">
          <CategoryDonutChart
            items={categoryBreakdown}
            totalExpense={summary.monthlyExpense}
            currency={currency}
            language={language}
            hideBalances={hideBalances}
          />
        </div>
      </div>

      {/* Right 4 Columns: Tall Lista de Gasto card */}
      <div className="lg:col-span-4">
        <div className="flex h-full min-h-[340px] flex-col rounded-2xl bg-[#000830] p-6 sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-normal text-white/80">{t.expenseListTitle}</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onQuickAddType('expense')}
                title={t.addExpense}
                aria-label={t.addExpense}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/5 text-white/65 transition-colors hover:bg-[#8efe00] hover:text-[#000830]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onNavigateTransactions}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#8efe00] transition-opacity hover:opacity-80"
              >
                {t.viewAll}
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          {monthExpenses.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
              <p className="text-xs text-white/45">{t.noExpensesMonth}</p>
              <button
                type="button"
                onClick={() => onQuickAddType('expense')}
                className="rounded-full bg-[#8efe00] px-4 py-2 text-xs font-semibold text-[#000830] transition-transform hover:brightness-105"
              >
                + {t.addExpense}
              </button>
            </div>
          ) : (
            <div className="mt-5 flex-1 divide-y divide-white/10 overflow-y-auto pr-1">
              {monthExpenses.map((tx) => {
                const dotColor = getCategoryColor(tx.category);
                return (
                  <div
                    key={tx.id}
                    className="group flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: dotColor }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-medium text-white">
                            {tx.title}
                          </p>
                          {tx.recurring && (
                            <Repeat
                              className="h-3 w-3 shrink-0 text-[#8efe00]/80"
                              aria-label={t.recurringBadge}
                            />
                          )}
                        </div>
                        <p className="truncate text-[11px] text-white/50">
                          {getCategoryLabel(tx.category, language)} ·{' '}
                          {formatDateLabel(tx.date, language)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="tabular-nums text-sm font-semibold text-white">
                        {formatCurrency(tx.amount, currency, hideBalances)}
                      </span>
                      <div className="flex items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => onEditTransaction(tx)}
                          className="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white"
                          aria-label={t.edit}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx.id)}
                          className="rounded-lg p-1 text-white/50 hover:bg-rose-500/20 hover:text-rose-300"
                          aria-label={t.delete}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
