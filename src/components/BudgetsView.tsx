import { Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getCategoriesByType, getCategoryLabel } from '../constants/categories';
import { getCopy } from '../constants/i18n';
import type {
  AppSettings,
  CategoryBudget,
  CurrencyCode,
  LanguageCode,
  Transaction,
} from '../types/finance';
import { formatCurrency } from '../utils/financeMath';
import { CategoryIcon } from './CategoryIcon';

interface BudgetsViewProps {
  settings: AppSettings;
  budgets: CategoryBudget[];
  transactions: Transaction[];
  selectedMonth: string;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onSaveBudget: (budget: CategoryBudget) => Promise<void>;
}

export function BudgetsView({
  settings,
  budgets,
  transactions,
  selectedMonth,
  onUpdateSettings,
  onSaveBudget,
}: BudgetsViewProps) {
  const t = getCopy(settings.language);
  const [userName, setUserName] = useState(settings.userName ?? t.defaultUserName);
  const [initialBalance, setInitialBalance] = useState(String(settings.initialBalance));
  const [monthlyGoal, setMonthlyGoal] = useState(String(settings.monthlyGoal));
  const [currency, setCurrency] = useState<CurrencyCode>(settings.currency);
  const [language, setLanguage] = useState<LanguageCode>(settings.language);
  const [savedNotice, setSavedNotice] = useState(false);

  const expenseCategories = getCategoriesByType('expense');

  const spentByCategory = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type === 'expense' && tx.date.slice(0, 7) === selectedMonth) {
      spentByCategory.set(
        tx.category,
        (spentByCategory.get(tx.category) ?? 0) + tx.amount
      );
    }
  }

  const budgetMap = new Map<string, number>(
    budgets.map((b) => [b.category, b.limit])
  );

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    await onUpdateSettings({
      userName: userName.trim() || t.defaultUserName,
      initialBalance: Number(initialBalance) || 0,
      monthlyGoal: Math.max(0, Number(monthlyGoal) || 0),
      currency,
      language,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* General Settings Card */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl bg-[#000830] p-5 sm:p-7"
      >
        <div className="mb-5">
          <h2 className="text-lg font-bold text-white">{t.budgetsHeading}</h2>
          <p className="text-xs text-white/55">{t.budgetsSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-white/75">
              {t.userNameLabel}
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder={t.defaultUserName}
              className="w-full rounded-xl border border-white/10 bg-[#00020e] px-3.5 py-2.5 text-sm text-white focus:border-[#8efe00] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/75">
              {t.initialBalanceLabel}
            </label>
            <input
              type="number"
              step="0.01"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
              className="tabular-nums w-full rounded-xl border border-white/10 bg-[#00020e] px-3.5 py-2.5 text-sm text-white focus:border-[#8efe00] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/75">
              {t.monthlyGoalLabel}
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={monthlyGoal}
              onChange={(e) => setMonthlyGoal(e.target.value)}
              className="tabular-nums w-full rounded-xl border border-white/10 bg-[#00020e] px-3.5 py-2.5 text-sm text-white focus:border-[#8efe00] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/75">
              {t.currencyLabel}
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full rounded-xl border border-white/10 bg-[#00020e] px-3.5 py-2.5 text-sm text-white focus:border-[#8efe00] focus:outline-none"
            >
              <option value="BRL">BRL (R$)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/75">
              {t.languageLabel}
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="w-full rounded-xl border border-white/10 bg-[#00020e] px-3.5 py-2.5 text-sm text-white focus:border-[#8efe00] focus:outline-none"
            >
              <option value="pt">Português (BR)</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="submit"
            className="rounded-full bg-[#8efe00] px-6 py-2.5 text-sm font-semibold text-[#000830] transition-transform hover:brightness-105"
          >
            {t.saveSettings}
          </button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8efe00]">
              <Check className="h-4 w-4" />
              {t.savedFeedback}
            </span>
          )}
        </div>
      </form>

      {/* Category Limits */}
      <div className="rounded-2xl bg-[#000830] p-5 sm:p-7">
        <h3 className="mb-4 text-base font-semibold text-white">
          {t.categoryLimitsTitle}
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {expenseCategories.map((cat) => {
            const spent = spentByCategory.get(cat.id) ?? 0;
            const limit = budgetMap.get(cat.id) ?? 0;
            const pct = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
            const isOver = limit > 0 && spent > limit;

            return (
              <div
                key={cat.id}
                className="rounded-xl border border-white/10 bg-[#00020e]/75 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <CategoryIcon category={cat.id} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-white">
                        {getCategoryLabel(cat.id, settings.language)}
                      </p>
                      <p className="tabular-nums text-xs text-white/55">
                        {t.spentLabel}:{' '}
                        <span className={isOver ? 'font-semibold text-rose-400' : 'text-white/80'}>
                          {formatCurrency(spent, settings.currency, settings.hideBalances)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="w-28">
                    <label className="block text-[10px] text-white/55">
                      {t.limitLabel}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="50"
                      defaultValue={limit}
                      onBlur={(e) => {
                        const nextVal = Math.max(0, Number(e.target.value) || 0);
                        if (nextVal !== limit) {
                          void onSaveBudget({ category: cat.id, limit: nextVal });
                        }
                      }}
                      className="tabular-nums mt-0.5 w-full rounded-lg border border-white/10 bg-[#000830] px-2.5 py-1.5 text-xs text-white focus:border-[#8efe00] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: isOver ? '#f43f5e' : cat.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
