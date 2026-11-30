import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Repeat,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORIES, getCategoryLabel } from '../constants/categories';
import { getCopy } from '../constants/i18n';
import type { AppSettings, Transaction, TransactionType } from '../types/finance';
import { formatCurrency, formatDateLabel, formatMonthLabel } from '../utils/financeMath';
import { CategoryIcon } from './CategoryIcon';

interface TransactionsViewProps {
  transactions: Transaction[];
  selectedMonth: string;
  settings: AppSettings;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
}

export function TransactionsView({
  transactions,
  selectedMonth,
  settings,
  onEdit,
  onDelete,
}: TransactionsViewProps) {
  const { language, currency, hideBalances } = settings;
  const t = getCopy(language);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [monthOnly, setMonthOnly] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (monthOnly && tx.date.slice(0, 7) !== selectedMonth) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (q) {
        const hay = `${tx.title} ${tx.notes ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, selectedMonth, monthOnly, typeFilter, categoryFilter, query]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="space-y-3 rounded-2xl bg-[#000830] p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl border border-white/10 bg-[#00020e] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/35 focus:border-[#8efe00] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#00020e] px-3 py-2.5 text-xs font-medium text-white focus:border-[#8efe00] focus:outline-none"
            >
              <option value="all">{t.allCategories}</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {getCategoryLabel(cat.id, language)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setMonthOnly((prev) => !prev)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                monthOnly
                  ? 'bg-[#8efe00] text-[#000830]'
                  : 'border border-white/15 bg-[#00020e] text-white/60 hover:text-white'
              }`}
            >
              {monthOnly ? formatMonthLabel(selectedMonth, language) : t.allMonths}
            </button>
          </div>
        </div>

        {/* Type filter pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full bg-[#00020e] p-1">
            {(['all', 'income', 'expense'] as const).map((key) => {
              const label =
                key === 'all'
                  ? t.filterAll
                  : key === 'income'
                    ? t.filterIncome
                    : t.filterExpense;
              const active = typeFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTypeFilter(key)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#8efe00] text-[#000830]'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="tabular-nums font-medium text-[#8efe00]">
              +{formatCurrency(totals.income, currency, hideBalances)}
            </span>
            <span className="tabular-nums text-white/80">
              -{formatCurrency(totals.expense, currency, hideBalances)}
            </span>
            <span
              className={`tabular-nums font-semibold ${
                totals.net >= 0 ? 'text-[#8efe00]' : 'text-rose-400'
              }`}
            >
              = {formatCurrency(totals.net, currency, hideBalances)}
            </span>
          </div>
        </div>
      </div>

      {/* Transaction List */}
      <div className="rounded-2xl bg-[#000830] p-5 sm:p-6">
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-white/45">
            {t.noTransactionsMonth}
          </p>
        ) : (
          <div className="divide-y divide-white/10">
            {filtered.map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <CategoryIcon category={tx.category} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-white">
                          {tx.title}
                        </p>
                        {tx.recurring && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/75">
                            <Repeat className="h-2.5 w-2.5 text-[#8efe00]" />
                            {t.recurringBadge}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-white/50">
                        {getCategoryLabel(tx.category, language)} ·{' '}
                        {formatDateLabel(tx.date, language)}
                        {tx.notes ? ` · ${tx.notes}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                    <span
                      className={`tabular-nums inline-flex items-center gap-1 text-sm font-semibold ${
                        isIncome ? 'text-[#8efe00]' : 'text-white'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownLeft className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowUpRight className="h-3.5 w-3.5 text-white/60" />
                      )}
                      {isIncome ? '+' : '-'}
                      {formatCurrency(tx.amount, currency, hideBalances)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEdit(tx)}
                      className="rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white"
                      aria-label={t.edit}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(tx.id)}
                      className="rounded-lg p-1.5 text-white/50 hover:bg-rose-500/20 hover:text-rose-300"
                      aria-label={t.delete}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
