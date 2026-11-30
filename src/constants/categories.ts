import type { TransactionType } from '../types/finance';

export interface CategoryMeta {
  id: string;
  type: TransactionType;
  labelPt: string;
  labelEn: string;
  color: string;
}

export const CATEGORIES: CategoryMeta[] = [
  // Income categories
  { id: 'salary', type: 'income', labelPt: 'Salário', labelEn: 'Salary', color: '#8efe00' },
  { id: 'freelance', type: 'income', labelPt: 'Freelance & Extras', labelEn: 'Freelance', color: '#c4ff70' },
  { id: 'investments', type: 'income', labelPt: 'Rendimentos', labelEn: 'Investments', color: '#64c800' },
  { id: 'other_income', type: 'income', labelPt: 'Outras Entradas', labelEn: 'Other Income', color: '#f0fcd3' },

  // Expense categories — monochrome lime / off-white chartreuse palette matching Dashboard.png
  { id: 'food', type: 'expense', labelPt: 'Alimentação', labelEn: 'Food & Dining', color: '#f0fcd3' },
  { id: 'housing', type: 'expense', labelPt: 'Moradia', labelEn: 'Housing', color: '#8efe00' },
  { id: 'health', type: 'expense', labelPt: 'Saúde', labelEn: 'Health', color: '#a8f347' },
  { id: 'transport', type: 'expense', labelPt: 'Transporte', labelEn: 'Transport', color: '#64c800' },
  { id: 'utilities', type: 'expense', labelPt: 'Contas & Internet', labelEn: 'Utilities', color: '#d4ff8a' },
  { id: 'leisure', type: 'expense', labelPt: 'Lazer', labelEn: 'Leisure', color: '#4ea100' },
  { id: 'subscriptions', type: 'expense', labelPt: 'Assinaturas', labelEn: 'Subscriptions', color: '#7ee000' },
  { id: 'other_expense', type: 'expense', labelPt: 'Diversos', labelEn: 'Miscellaneous', color: '#3b7600' },
];

export const CATEGORY_MAP: Record<string, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
);

export function getCategoryLabel(categoryId: string, language: 'pt' | 'en'): string {
  const meta = CATEGORY_MAP[categoryId];
  if (!meta) return categoryId;
  return language === 'pt' ? meta.labelPt : meta.labelEn;
}

export function getCategoryColor(categoryId: string): string {
  return CATEGORY_MAP[categoryId]?.color ?? '#3b7600';
}

export function getCategoriesByType(type: TransactionType): CategoryMeta[] {
  return CATEGORIES.filter((c) => c.type === type);
}
