import type {
  AppSettings,
  CategoryBudget,
  DatabaseSnapshot,
  Transaction,
} from '../types/finance';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Returns YYYY-MM shifted by `monthOffset` relative to `baseDate`. */
function offsetMonth(baseDate: Date, monthOffset: number): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth() + monthOffset, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

function makeDate(yyyyMm: string, day: number): string {
  return `${yyyyMm}-${pad2(Math.min(day, 28))}`;
}

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'BRL',
  language: 'pt',
  initialBalance: 4250.0,
  hideBalances: false,
  monthlyGoal: 1800.0,
  userName: 'Vitta Flow',
};

export const DEFAULT_BUDGETS: CategoryBudget[] = [
  { category: 'housing', limit: 2200 },
  { category: 'food', limit: 1200 },
  { category: 'transport', limit: 550 },
  { category: 'utilities', limit: 450 },
  { category: 'health', limit: 400 },
  { category: 'leisure', limit: 500 },
  { category: 'subscriptions', limit: 220 },
  { category: 'other_expense', limit: 350 },
];

export function createEmptySnapshot(adapterName: string): DatabaseSnapshot {
  return {
    version: 1,
    adapterName,
    updatedAt: new Date().toISOString(),
    transactions: [],
    budgets: [...DEFAULT_BUDGETS],
    settings: {
      ...DEFAULT_SETTINGS,
      initialBalance: 0,
    },
  };
}

export function createSeedSnapshot(
  adapterName: string,
  baseDate: Date = new Date()
): DatabaseSnapshot {
  const m0 = offsetMonth(baseDate, 0);
  const m1 = offsetMonth(baseDate, -1);
  const m2 = offsetMonth(baseDate, -2);
  const m3 = offsetMonth(baseDate, -3);
  const m4 = offsetMonth(baseDate, -4);
  const m5 = offsetMonth(baseDate, -5);

  const nowIso = baseDate.toISOString();
  let seq = 1;
  const tx = (
    month: string,
    day: number,
    title: string,
    amount: number,
    type: 'income' | 'expense',
    category: string,
    recurring = false,
    notes?: string
  ): Transaction => ({
    id: `seed-${seq++}`,
    title,
    amount,
    type,
    category,
    date: makeDate(month, day),
    recurring,
    notes,
    createdAt: nowIso,
  });

  const transactions: Transaction[] = [
    // Current month (m0)
    tx(m0, 5, 'Salário Mensal', 6200, 'income', 'salary', true, 'Pagamento principal'),
    tx(m0, 12, 'Projeto Freelance UI', 1450, 'income', 'freelance', false, 'Landing page cliente'),
    tx(m0, 18, 'Dividendos & CDB', 310.5, 'income', 'investments', true),
    tx(m0, 6, 'Aluguel + Condomínio', 1950, 'expense', 'housing', true),
    tx(m0, 8, 'Supermercado Mensal', 784.4, 'expense', 'food', false, 'Compras da casa'),
    tx(m0, 10, 'Energia & Fibra Óptica', 312.9, 'expense', 'utilities', true),
    tx(m0, 13, 'Combustível & Uber', 348.0, 'expense', 'transport'),
    tx(m0, 15, 'Academia & Farmácia', 249.9, 'expense', 'health', true),
    tx(m0, 19, 'Streaming & Cloud', 139.7, 'expense', 'subscriptions', true),
    tx(m0, 21, 'Jantar & Cinema', 265.0, 'expense', 'leisure'),

    // m-1
    tx(m1, 5, 'Salário Mensal', 6200, 'income', 'salary', true),
    tx(m1, 16, 'Consultoria Técnica', 900, 'income', 'freelance'),
    tx(m1, 20, 'Rendimentos CDB', 285.4, 'income', 'investments', true),
    tx(m1, 6, 'Aluguel + Condomínio', 1950, 'expense', 'housing', true),
    tx(m1, 9, 'Supermercado & Feira', 910.2, 'expense', 'food'),
    tx(m1, 11, 'Energia & Internet', 298.5, 'expense', 'utilities', true),
    tx(m1, 14, 'Transporte & Manutenção', 420.0, 'expense', 'transport'),
    tx(m1, 18, 'Plano & Farmácia', 280.0, 'expense', 'health', true),
    tx(m1, 22, 'Fim de Semana', 390.0, 'expense', 'leisure'),
    tx(m1, 24, 'Assinaturas Digitais', 139.7, 'expense', 'subscriptions', true),

    // m-2
    tx(m2, 5, 'Salário Mensal', 5900, 'income', 'salary', true),
    tx(m2, 19, 'Rendimentos CDB', 260.0, 'income', 'investments', true),
    tx(m2, 6, 'Aluguel + Condomínio', 1950, 'expense', 'housing', true),
    tx(m2, 11, 'Mercado & Restaurantes', 1045.8, 'expense', 'food'),
    tx(m2, 12, 'Contas Residenciais', 330.0, 'expense', 'utilities', true),
    tx(m2, 15, 'Transporte', 365.0, 'expense', 'transport'),
    tx(m2, 21, 'Presentes & Extras', 290.0, 'expense', 'other_expense'),
    tx(m2, 23, 'Assinaturas Digitais', 139.7, 'expense', 'subscriptions', true),

    // m-3
    tx(m3, 5, 'Salário Mensal', 5900, 'income', 'salary', true),
    tx(m3, 14, 'Venda Equipamento', 750, 'income', 'other_income'),
    tx(m3, 6, 'Aluguel + Condomínio', 1950, 'expense', 'housing', true),
    tx(m3, 9, 'Supermercado', 820.0, 'expense', 'food'),
    tx(m3, 10, 'Energia & Internet', 289.0, 'expense', 'utilities', true),
    tx(m3, 17, 'Saúde & Consulta', 350.0, 'expense', 'health'),
    tx(m3, 22, 'Lazer & Viagem Curta', 480.0, 'expense', 'leisure'),

    // m-4
    tx(m4, 5, 'Salário Mensal', 5900, 'income', 'salary', true),
    tx(m4, 20, 'Freelance Design', 1100, 'income', 'freelance'),
    tx(m4, 6, 'Aluguel + Condomínio', 1950, 'expense', 'housing', true),
    tx(m4, 12, 'Alimentação', 875.0, 'expense', 'food'),
    tx(m4, 13, 'Contas & Internet', 310.0, 'expense', 'utilities', true),
    tx(m4, 19, 'Transporte', 390.0, 'expense', 'transport'),
    tx(m4, 25, 'Lazer', 310.0, 'expense', 'leisure'),

    // m-5
    tx(m5, 5, 'Salário Mensal', 5900, 'income', 'salary', true),
    tx(m5, 6, 'Aluguel + Condomínio', 1950, 'expense', 'housing', true),
    tx(m5, 11, 'Supermercado', 790.0, 'expense', 'food'),
    tx(m5, 12, 'Contas & Internet', 295.0, 'expense', 'utilities', true),
    tx(m5, 16, 'Transporte', 340.0, 'expense', 'transport'),
    tx(m5, 20, 'Assinaturas Digitais', 129.9, 'expense', 'subscriptions', true),
  ];

  return {
    version: 1,
    adapterName,
    updatedAt: nowIso,
    transactions,
    budgets: [...DEFAULT_BUDGETS],
    settings: { ...DEFAULT_SETTINGS },
  };
}
