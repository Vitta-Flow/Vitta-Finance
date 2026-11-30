import { isSupabaseConfigured } from '../lib/supabase';
import { LocalStorageFinanceRepository } from './localStorageAdapter';
import type { FinanceRepository } from './repository';
import { SupabaseFinanceRepository } from './supabaseAdapter';

/**
 * Active Database Instance.
 *
 * Automatically uses `SupabaseFinanceRepository` when `VITE_SUPABASE_URL` and
 * `VITE_SUPABASE_ANON_KEY` are configured in `.env`, falling back to
 * `LocalStorageFinanceRepository` otherwise.
 */
export const financeDb: FinanceRepository = isSupabaseConfigured
  ? new SupabaseFinanceRepository()
  : new LocalStorageFinanceRepository();

export type { FinanceRepository };
