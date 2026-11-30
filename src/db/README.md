# Vitta Flow — Database Layer (Temporary -> Swappable)

This directory isolates all persistence behind the `FinanceRepository` interface (`src/db/repository.ts`).

## Current Temporary Database
- **Adapter:** `LocalStorageFinanceRepository` (`src/db/localStorageAdapter.ts`)
- **Storage key:** `vitta_flow_db_v1`
- **Features:** Auto-seeded with multi-month demo data, full CRUD, JSON export/import backup (so you can transfer data between PC and mobile immediately), and reset/clear controls.

## How to Trade This Database Later
1. Create a new class implementing `FinanceRepository` (or customize `src/db/apiAdapterTemplate.ts` for REST / Supabase / Firebase / PostgreSQL).
2. Change the single export in `src/db/index.ts`:
   ```ts
   import { RestApiFinanceRepository } from './apiAdapterTemplate';
   export const financeDb: FinanceRepository = new RestApiFinanceRepository(import.meta.env.VITE_API_URL);
   ```
3. All React views, hooks, and charts will automatically read and write to your new database with zero UI changes.
