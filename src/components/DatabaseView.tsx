import {
  Code2,
  Database,
  Download,
  LogOut,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { getCopy } from '../constants/i18n';
import { LOCAL_STORAGE_KEY } from '../db/localStorageAdapter';
import { isSupabaseConfigured } from '../lib/supabase';
import type { DatabaseSnapshot, LanguageCode } from '../types/finance';

interface DatabaseViewProps {
  adapterName: string;
  updatedAt: string;
  recordsCount: number;
  language: LanguageCode;
  userEmail?: string;
  onSignOut?: () => Promise<void>;
  onExport: () => Promise<DatabaseSnapshot>;
  onImport: (snapshot: DatabaseSnapshot) => Promise<void>;
  onResetDemo: () => Promise<void>;
  onClearAll: () => Promise<void>;
}

export function DatabaseView({
  adapterName,
  updatedAt,
  recordsCount,
  language,
  userEmail,
  onSignOut,
  onExport,
  onImport,
  onResetDemo,
  onClearAll,
}: DatabaseViewProps) {
  const t = getCopy(language);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const storageBytes =
    typeof window !== 'undefined' && window.localStorage
      ? new Blob([window.localStorage.getItem(LOCAL_STORAGE_KEY) ?? '']).size
      : 0;
  const storageKb = (storageBytes / 1024).toFixed(2);

  const handleExport = async () => {
    const snapshot = await onExport();
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vitta-flow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as DatabaseSnapshot;
      await onImport(parsed);
      setStatusMessage({ type: 'ok', text: t.importSuccess });
    } catch {
      setStatusMessage({ type: 'err', text: t.importError });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReset = async () => {
    if (window.confirm(t.confirmReset)) {
      await onResetDemo();
    }
  };

  const handleClear = async () => {
    if (window.confirm(t.confirmClear)) {
      await onClearAll();
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#000830] p-5 sm:p-7">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#8efe00] text-[#000830]">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              {isSupabaseConfigured ? t.dbHeadingCloud : t.dbHeading}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-white/60">
              {isSupabaseConfigured ? t.dbSubtitleCloud : t.dbSubtitle}
            </p>
          </div>
        </div>

        {/* Metrics */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#00020e]/80 p-3.5">
            <span className="text-[11px] text-white/55">{t.activeAdapterLabel}</span>
            <p className="mt-1 text-xs font-semibold text-[#8efe00]">{adapterName}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#00020e]/80 p-3.5">
            <span className="text-[11px] text-white/55">{t.recordsCountLabel}</span>
            <p className="tabular-nums mt-1 text-base font-bold text-white">
              {recordsCount}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#00020e]/80 p-3.5">
            <span className="text-[11px] text-white/55">
              {isSupabaseConfigured ? 'Conta' : t.storageUsedLabel}
            </span>
            <p className="tabular-nums mt-1 truncate text-xs font-semibold text-white">
              {isSupabaseConfigured ? userEmail || 'Autenticado' : `${storageKb} KB`}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#00020e]/80 p-3.5">
            <span className="text-[11px] text-white/55">{t.lastUpdatedLabel}</span>
            <p className="mt-1 truncate text-xs font-medium text-white/80">
              {updatedAt ? new Date(updatedAt).toLocaleString() : '—'}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-full bg-[#8efe00] px-5 py-2.5 text-xs font-semibold text-[#000830] transition-transform hover:brightness-105"
          >
            <Download className="h-4 w-4" />
            {t.exportJson}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#00020e] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#8efe00]/50"
          >
            <Upload className="h-4 w-4" />
            {t.importJson}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#00020e] px-5 py-2.5 text-xs font-medium text-white/75 transition-colors hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
            {t.resetDemo}
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-5 py-2.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/20"
          >
            <Trash2 className="h-4 w-4" />
            {t.clearAll}
          </button>

          {onSignOut && (
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#00020e] px-5 py-2.5 text-xs font-medium text-white/80 transition-colors hover:border-white/30 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              {t.signOut}
            </button>
          )}
        </div>

        {statusMessage && (
          <p
            className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
              statusMessage.type === 'ok'
                ? 'bg-[#8efe00]/15 text-[#8efe00]'
                : 'bg-rose-500/15 text-rose-300'
            }`}
          >
            {statusMessage.text}
          </p>
        )}
      </div>

      {/* Developer Swap Guide (only shown when using temporary LocalStorage) */}
      {!isSupabaseConfigured && (
        <div className="rounded-2xl bg-[#000830] p-5 sm:p-7">
        <div className="flex items-center gap-2.5 text-[#8efe00]">
          <Code2 className="h-5 w-5" />
          <h3 className="text-base font-semibold text-white">{t.swapGuideTitle}</h3>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-white/60">
          {t.swapGuideDesc}
        </p>

        <pre className="mt-4 overflow-x-auto rounded-xl border border-white/10 bg-[#00020e] p-4 text-xs text-[#8efe00]">
{`// src/db/index.ts
// Before (Temporary local DB):
export const financeDb: FinanceRepository = new LocalStorageFinanceRepository();

// After (Real Cloud / API DB):
export const financeDb: FinanceRepository = new RestApiFinanceRepository(
  import.meta.env.VITE_API_URL
);`}
        </pre>
        </div>
      )}
    </div>
  );
}
