import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getCategoriesByType, getCategoryLabel } from '../constants/categories';
import { getCopy } from '../constants/i18n';
import type {
  LanguageCode,
  NewTransactionInput,
  Transaction,
  TransactionType,
} from '../types/finance';
import { getTodayIsoDate } from '../utils/financeMath';

interface TransactionModalProps {
  editingTransaction: Transaction | null;
  defaultType?: TransactionType;
  language: LanguageCode;
  onClose: () => void;
  onSubmit: (input: NewTransactionInput, existingId?: string) => Promise<void>;
}

export function TransactionModal({
  editingTransaction,
  defaultType = 'expense',
  language,
  onClose,
  onSubmit,
}: TransactionModalProps) {
  const t = getCopy(language);
  const initialType = editingTransaction?.type ?? defaultType;
  const [type, setType] = useState<TransactionType>(initialType);
  const [title, setTitle] = useState(editingTransaction?.title ?? '');
  const [amount, setAmount] = useState(
    editingTransaction ? String(editingTransaction.amount) : ''
  );
  const [category, setCategory] = useState(
    editingTransaction?.category ?? (initialType === 'income' ? 'salary' : 'food')
  );
  const [date, setDate] = useState(editingTransaction?.date ?? getTodayIsoDate());
  const [recurring, setRecurring] = useState(Boolean(editingTransaction?.recurring));
  const [notes, setNotes] = useState(editingTransaction?.notes ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const availableCategories = getCategoriesByType(type);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const valid = getCategoriesByType(nextType);
    if (!valid.some((c) => c.id === category)) {
      setCategory(valid[0].id);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount.replace(',', '.'));
    if (!title.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError(t.validationError);
      return;
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          title: title.trim(),
          amount: numericAmount,
          type,
          category,
          date,
          recurring,
          notes: notes.trim() || undefined,
        },
        editingTransaction?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#00020e]/80 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-t-3xl border border-white/15 bg-[#000830] p-5 pb-safe shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">
            {editingTransaction ? t.editTransactionTitle : t.newTransactionTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Type Switcher */}
          <div className="grid grid-cols-2 gap-2 rounded-full bg-[#00020e] p-1.5">
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-all ${
                type === 'income'
                  ? 'bg-[#8efe00] text-[#000830]'
                  : 'text-white/55 hover:text-white'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4" />
              {t.filterIncome}
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-all ${
                type === 'expense'
                  ? 'bg-white text-[#000830]'
                  : 'text-white/55 hover:text-white'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              {t.filterExpense}
            </button>
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/75">
              {t.fieldTitle}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.fieldTitlePlaceholder}
              className="w-full rounded-xl border border-white/10 bg-[#00020e] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#8efe00] focus:outline-none"
              autoFocus
            />
          </div>

          {/* Amount + Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/75">
                {t.fieldAmount}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="tabular-nums w-full rounded-xl border border-white/10 bg-[#00020e] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#8efe00] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/75">
                {t.fieldDate}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#00020e] px-3.5 py-2.5 text-sm text-white focus:border-[#8efe00] focus:outline-none"
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/75">
              {t.fieldCategory}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#00020e] px-3.5 py-2.5 text-sm text-white focus:border-[#8efe00] focus:outline-none"
            >
              {availableCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {getCategoryLabel(cat.id, language)}
                </option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/75">
              {t.fieldNotes}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.fieldNotesPlaceholder}
              className="w-full rounded-xl border border-white/10 bg-[#00020e] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#8efe00] focus:outline-none"
            />
          </div>

          {/* Recurring checkbox */}
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/10 bg-[#00020e]/70 px-3.5 py-2.5 text-xs text-white/80">
            <input
              type="checkbox"
              checked={recurring}
              onChange={(e) => setRecurring(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-[#000830] accent-[#8efe00]"
            />
            {t.fieldRecurring}
          </label>

          {error && (
            <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-white/75 transition-colors hover:bg-white/5 hover:text-white"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[#8efe00] px-6 py-2.5 text-sm font-semibold text-[#000830] transition-transform hover:brightness-105 disabled:opacity-60"
            >
              {editingTransaction ? t.update : t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
