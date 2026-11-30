import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type {
  AppSettings,
  CategoryBudget,
  CurrencyCode,
  DatabaseSnapshot,
  LanguageCode,
  NewTransactionInput,
  Transaction,
  TransactionType,
} from '../types/finance';
import type { FinanceRepository } from './repository';
import { createSeedSnapshot, DEFAULT_BUDGETS, DEFAULT_SETTINGS } from './seed';

interface TransactionRow {
  id: string;
  user_id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  recurring: boolean;
  notes: string | null;
  created_at: string;
}

interface BudgetRow {
  user_id: string;
  category: string;
  limit_amount: number;
  updated_at: string;
}

interface UserSettingsRow {
  user_id: string;
  currency: CurrencyCode;
  language: LanguageCode;
  initial_balance: number;
  hide_balances: boolean;
  monthly_goal: number;
  user_name: string | null;
  updated_at: string;
}

function mapTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    type: row.type,
    category: row.category,
    date: String(row.date).slice(0, 10),
    recurring: Boolean(row.recurring),
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  };
}

function mapBudget(row: BudgetRow): CategoryBudget {
  return {
    category: row.category,
    limit: Number(row.limit_amount),
  };
}

function mapSettings(row: UserSettingsRow): AppSettings {
  return {
    currency: row.currency,
    language: row.language,
    initialBalance: Number(row.initial_balance),
    hideBalances: Boolean(row.hide_balances),
    monthlyGoal: Number(row.monthly_goal),
    userName: row.user_name ?? undefined,
  };
}

export class SupabaseFinanceRepository implements FinanceRepository {
  readonly adapterName = 'Supabase PostgreSQL';

  private async getContext(): Promise<{ client: SupabaseClient; userId: string; userNameFallback: string }> {
    if (!supabase) {
      throw new Error('Supabase não configurado (.env ausente).');
    }
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      throw new Error(error.message);
    }
    const user = data.session?.user;
    if (!user) {
      throw new Error('Sessão expirada. Faça login novamente.');
    }
    const metaName =
      typeof user.user_metadata?.user_name === 'string' && user.user_metadata.user_name.trim()
        ? user.user_metadata.user_name.trim()
        : user.email?.split('@')[0] || DEFAULT_SETTINGS.userName || 'Vitta Flow';
    return { client: supabase, userId: user.id, userNameFallback: metaName };
  }

  private async ensureSettings(
    client: SupabaseClient,
    userId: string,
    userNameFallback: string
  ): Promise<{ settings: AppSettings; updatedAt: string; createdNow: boolean }> {
    const { data, error } = await client
      .from('user_settings')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle<UserSettingsRow>();

    if (error) throw new Error(error.message);
    if (data) {
      return {
        settings: mapSettings(data),
        updatedAt: data.updated_at,
        createdNow: false,
      };
    }

    const nowIso = new Date().toISOString();
    const initialRow: UserSettingsRow = {
      user_id: userId,
      currency: DEFAULT_SETTINGS.currency,
      language: DEFAULT_SETTINGS.language,
      initial_balance: 0,
      hide_balances: false,
      monthly_goal: DEFAULT_SETTINGS.monthlyGoal,
      user_name: userNameFallback,
      updated_at: nowIso,
    };

    const { data: inserted, error: insertError } = await client
      .from('user_settings')
      .upsert(initialRow, { onConflict: 'user_id' })
      .select('*')
      .single<UserSettingsRow>();

    if (insertError) throw new Error(insertError.message);
    return {
      settings: mapSettings(inserted),
      updatedAt: inserted.updated_at,
      createdNow: true,
    };
  }

  async getSnapshot(): Promise<DatabaseSnapshot> {
    const { client, userId, userNameFallback } = await this.getContext();

    const [{ settings, updatedAt, createdNow }, txRes, budgetRes] = await Promise.all([
      this.ensureSettings(client, userId, userNameFallback),
      client
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false }),
      client.from('budgets').select('*').eq('user_id', userId),
    ]);

    if (txRes.error) throw new Error(txRes.error.message);
    if (budgetRes.error) throw new Error(budgetRes.error.message);

    let budgets = ((budgetRes.data ?? []) as BudgetRow[]).map(mapBudget);

    // Initialize default category budgets once for a brand-new user account
    if (createdNow && budgets.length === 0) {
      const nowIso = new Date().toISOString();
      const seedBudgets = DEFAULT_BUDGETS.map((b) => ({
        user_id: userId,
        category: b.category,
        limit_amount: b.limit,
        updated_at: nowIso,
      }));
      const { data: insertedBudgets, error: bErr } = await client
        .from('budgets')
        .upsert(seedBudgets, { onConflict: 'user_id,category' })
        .select('*');
      if (bErr) throw new Error(bErr.message);
      budgets = ((insertedBudgets ?? []) as BudgetRow[]).map(mapBudget);
    }

    const transactions = ((txRes.data ?? []) as TransactionRow[]).map(mapTransaction);

    return {
      version: 1,
      adapterName: this.adapterName,
      updatedAt,
      transactions,
      budgets,
      settings,
    };
  }

  async listTransactions(): Promise<Transaction[]> {
    const { client, userId } = await this.getContext();
    const { data, error } = await client
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return ((data ?? []) as TransactionRow[]).map(mapTransaction);
  }

  async createTransaction(input: NewTransactionInput): Promise<Transaction> {
    const { client, userId } = await this.getContext();
    const { data, error } = await client
      .from('transactions')
      .insert({
        user_id: userId,
        title: input.title,
        amount: input.amount,
        type: input.type,
        category: input.category,
        date: input.date,
        recurring: Boolean(input.recurring),
        notes: input.notes?.trim() ? input.notes.trim() : null,
      })
      .select('*')
      .single<TransactionRow>();

    if (error) throw new Error(error.message);
    return mapTransaction(data);
  }

  async updateTransaction(
    id: string,
    patch: Partial<NewTransactionInput>
  ): Promise<Transaction> {
    const { client, userId } = await this.getContext();
    const payload: Record<string, unknown> = {};
    if (patch.title !== undefined) payload.title = patch.title;
    if (patch.amount !== undefined) payload.amount = patch.amount;
    if (patch.type !== undefined) payload.type = patch.type;
    if (patch.category !== undefined) payload.category = patch.category;
    if (patch.date !== undefined) payload.date = patch.date;
    if (patch.recurring !== undefined) payload.recurring = Boolean(patch.recurring);
    if (patch.notes !== undefined) {
      payload.notes = patch.notes?.trim() ? patch.notes.trim() : null;
    }

    const { data, error } = await client
      .from('transactions')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single<TransactionRow>();

    if (error) throw new Error(error.message);
    return mapTransaction(data);
  }

  async deleteTransaction(id: string): Promise<void> {
    const { client, userId } = await this.getContext();
    const { error } = await client
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
  }

  async getBudgets(): Promise<CategoryBudget[]> {
    const { client, userId } = await this.getContext();
    const { data, error } = await client
      .from('budgets')
      .select('*')
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
    return ((data ?? []) as BudgetRow[]).map(mapBudget);
  }

  async upsertBudget(budget: CategoryBudget): Promise<CategoryBudget[]> {
    const { client, userId } = await this.getContext();
    const { error } = await client.from('budgets').upsert(
      {
        user_id: userId,
        category: budget.category,
        limit_amount: budget.limit,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,category' }
    );

    if (error) throw new Error(error.message);
    return this.getBudgets();
  }

  async getSettings(): Promise<AppSettings> {
    const { client, userId, userNameFallback } = await this.getContext();
    const { settings } = await this.ensureSettings(client, userId, userNameFallback);
    return settings;
  }

  async updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    const { client, userId, userNameFallback } = await this.getContext();
    const { settings: current } = await this.ensureSettings(
      client,
      userId,
      userNameFallback
    );

    const merged: AppSettings = { ...current, ...patch };
    const { data, error } = await client
      .from('user_settings')
      .upsert(
        {
          user_id: userId,
          currency: merged.currency,
          language: merged.language,
          initial_balance: merged.initialBalance,
          hide_balances: merged.hideBalances,
          monthly_goal: merged.monthlyGoal,
          user_name: merged.userName?.trim() ? merged.userName.trim() : null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single<UserSettingsRow>();

    if (error) throw new Error(error.message);
    return mapSettings(data);
  }

  async exportSnapshot(): Promise<DatabaseSnapshot> {
    return this.getSnapshot();
  }

  async importSnapshot(snapshot: DatabaseSnapshot): Promise<DatabaseSnapshot> {
    if (
      !snapshot ||
      !Array.isArray(snapshot.transactions) ||
      !Array.isArray(snapshot.budgets) ||
      !snapshot.settings
    ) {
      throw new Error('Invalid snapshot format.');
    }

    const { client, userId } = await this.getContext();
    const nowIso = new Date().toISOString();

    const { error: delTxErr } = await client
      .from('transactions')
      .delete()
      .eq('user_id', userId);
    if (delTxErr) throw new Error(delTxErr.message);

    const { error: delBudgetErr } = await client
      .from('budgets')
      .delete()
      .eq('user_id', userId);
    if (delBudgetErr) throw new Error(delBudgetErr.message);

    if (snapshot.transactions.length > 0) {
      const txRows = snapshot.transactions.map((tx) => ({
        user_id: userId,
        title: tx.title,
        amount: tx.amount,
        type: tx.type,
        category: tx.category,
        date: String(tx.date).slice(0, 10),
        recurring: Boolean(tx.recurring),
        notes: tx.notes?.trim() ? tx.notes.trim() : null,
        created_at: tx.createdAt || nowIso,
      }));
      const { error: insTxErr } = await client.from('transactions').insert(txRows);
      if (insTxErr) throw new Error(insTxErr.message);
    }

    if (snapshot.budgets.length > 0) {
      const budgetRows = snapshot.budgets.map((b) => ({
        user_id: userId,
        category: b.category,
        limit_amount: b.limit,
        updated_at: nowIso,
      }));
      const { error: insBudgetErr } = await client
        .from('budgets')
        .upsert(budgetRows, { onConflict: 'user_id,category' });
      if (insBudgetErr) throw new Error(insBudgetErr.message);
    }

    await this.updateSettings(snapshot.settings);
    return this.getSnapshot();
  }

  async resetToSeed(): Promise<DatabaseSnapshot> {
    const seed = createSeedSnapshot(this.adapterName);
    return this.importSnapshot(seed);
  }

  async clearAll(): Promise<DatabaseSnapshot> {
    const { client, userId, userNameFallback } = await this.getContext();
    const nowIso = new Date().toISOString();

    const { error: delTxErr } = await client
      .from('transactions')
      .delete()
      .eq('user_id', userId);
    if (delTxErr) throw new Error(delTxErr.message);

    const { error: delBudgetErr } = await client
      .from('budgets')
      .delete()
      .eq('user_id', userId);
    if (delBudgetErr) throw new Error(delBudgetErr.message);

    const defaultBudgets = DEFAULT_BUDGETS.map((b) => ({
      user_id: userId,
      category: b.category,
      limit_amount: b.limit,
      updated_at: nowIso,
    }));
    const { error: insBudgetErr } = await client
      .from('budgets')
      .upsert(defaultBudgets, { onConflict: 'user_id,category' });
    if (insBudgetErr) throw new Error(insBudgetErr.message);

    await this.updateSettings({
      initialBalance: 0,
      monthlyGoal: 0,
      userName: userNameFallback,
    });

    return this.getSnapshot();
  }
}
