import type { Session } from '@supabase/supabase-js';
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  PieChart,
  Plus,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AuthView } from './components/AuthView';
import { BudgetsView } from './components/BudgetsView';
import { DashboardView } from './components/DashboardView';
import { DatabaseView } from './components/DatabaseView';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import { getCopy } from './constants/i18n';
import { useFinanceData } from './hooks/useFinanceData';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import type { NewTransactionInput, Transaction, TransactionType } from './types/finance';
import {
  calculateCategoryBreakdown,
  calculateDashboardSummary,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from './utils/financeMath';

type TabId = 'dashboard' | 'transactions' | 'budgets' | 'database';

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const dataSessionKey = isSupabaseConfigured ? (session?.user.id ?? null) : 'local';

  const {
    loading,
    error,
    adapterName,
    updatedAt,
    transactions,
    budgets,
    settings,
    addTransaction,
    editTransaction,
    removeTransaction,
    saveBudget,
    updateSettings,
    exportBackup,
    importBackup,
    resetDemo,
    clearDatabase,
  } = useFinanceData(dataSessionKey);

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());
  const [monthMenuOpen, setMonthMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [defaultModalType, setDefaultModalType] = useState<TransactionType>('expense');
  const monthMenuRef = useRef<HTMLDivElement>(null);

  const t = getCopy(settings.language);
  const currentMonthKey = getCurrentMonthKey();

  useEffect(() => {
    if (!monthMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (monthMenuRef.current && !monthMenuRef.current.contains(event.target as Node)) {
        setMonthMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [monthMenuOpen]);

  const summary = useMemo(
    () => calculateDashboardSummary(transactions, settings, selectedMonth),
    [transactions, settings, selectedMonth]
  );

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(transactions, selectedMonth, budgets),
    [transactions, selectedMonth, budgets]
  );

  const monthExpenses = useMemo(
    () =>
      transactions.filter(
        (tx) => tx.type === 'expense' && tx.date.slice(0, 7) === selectedMonth
      ),
    [transactions, selectedMonth]
  );

  const recentMonthOptions = useMemo(() => {
    return Array.from({ length: 6 }, (_, idx) => shiftMonthKey(currentMonthKey, -idx));
  }, [currentMonthKey]);

  const openNewModal = (type: TransactionType = 'expense') => {
    setEditingTx(null);
    setDefaultModalType(type);
    setModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setDefaultModalType(tx.type);
    setModalOpen(true);
  };

  const handleSaveTransaction = async (
    input: NewTransactionInput,
    existingId?: string
  ) => {
    if (existingId) {
      await editTransaction(existingId, input);
    } else {
      await addTransaction(input);
      const txMonth = input.date.slice(0, 7);
      if (txMonth !== selectedMonth) {
        setSelectedMonth(txMonth);
      }
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (window.confirm(t.confirmDelete)) {
      await removeTransaction(id);
    }
  };

  const navItems: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'transactions', label: t.navTransactions, icon: ArrowLeftRight },
    { id: 'budgets', label: t.navBudgets, icon: PieChart },
    {
      id: 'database',
      label: isSupabaseConfigured ? t.navDatabaseCloud : t.navDatabase,
      icon: Database,
    },
  ];

  const activeNavLabel =
    navItems.find((item) => item.id === activeTab)?.label ?? t.navDashboard;

  const monthPillLabel =
    selectedMonth === currentMonthKey
      ? t.thisMonth
      : formatMonthLabel(selectedMonth, settings.language);

  if (authLoading || (dataSessionKey && loading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#00020e] text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#8efe00] border-t-transparent" />
          <span className="text-sm font-medium text-white/75">Vitta Flow...</span>
        </div>
      </div>
    );
  }

  if (isSupabaseConfigured && !session) {
    return <AuthView />;
  }

  return (
    <div className="min-h-screen bg-[#00020e] text-white">
      {/* Desktop Sidebar — minimalist dark canvas with thin vertical divider matching Content/Dashboard.png */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/20 bg-[#00020e] px-6 py-14 lg:flex">
        {/* User Greeting Block */}
        <button
          type="button"
          onClick={() => setActiveTab('budgets')}
          className="group flex items-center gap-3.5 text-left transition-opacity hover:opacity-90"
          title={t.navBudgets}
        >
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[#000830] ring-1 ring-white/15">
            <img
              src="/logo.png"
              alt="Vitta Flow"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-normal text-white/55">{t.greetingHello}</p>
            <p className="truncate text-base font-bold text-white">
              {settings.userName?.trim() || t.defaultUserName}
            </p>
          </div>
        </button>

        {/* Navigation Links */}
        <nav className="mt-20 flex-1 space-y-4">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            if (active) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="flex w-full items-center justify-start rounded-full bg-[#8efe00] px-6 py-3 text-sm font-medium text-[#000830] shadow-[0_0_24px_rgba(142,254,0,0.22)] transition-transform active:scale-[0.99]"
                >
                  {item.label}
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="flex w-full items-center gap-2.5 rounded-full px-2 py-2 text-sm font-normal text-white/45 transition-colors hover:text-white"
              >
                <ChevronRight className="h-4 w-4 shrink-0 text-white/35" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Minimal Controls */}
        <div className="space-y-3 border-t border-white/10 pt-5">
          <button
            type="button"
            onClick={() => openNewModal('expense')}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-[#8efe00]/45 bg-[#000830] px-4 py-2.5 text-xs font-semibold text-[#8efe00] transition-colors hover:bg-[#8efe00] hover:text-[#000830]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            {t.quickAdd}
          </button>

          <div className="flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={() =>
                void updateSettings({ hideBalances: !settings.hideBalances })
              }
              className="inline-flex items-center gap-1.5 text-xs text-white/50 transition-colors hover:text-white"
              title={settings.hideBalances ? t.showValues : t.hideValues}
            >
              {settings.hideBalances ? (
                <EyeOff className="h-3.5 w-3.5 text-[#8efe00]" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              <span>{settings.hideBalances ? t.showValues : t.hideValues}</span>
            </button>

            <div className="flex gap-1">
              {(['pt', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => void updateSettings({ language: lang })}
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase transition-colors ${
                    settings.language === lang
                      ? 'bg-[#8efe00] text-[#000830]'
                      : 'text-white/45 hover:text-white'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {isSupabaseConfigured && (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-white/10 px-4 py-2 text-xs font-medium text-white/55 transition-colors hover:border-white/25 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t.signOut}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-5 pb-28 pt-[calc(env(safe-area-inset-top,0px)+28px)] sm:px-8 lg:px-12 lg:pb-12 lg:pt-14">
          {/* Top Page Header matching Content/Dashboard.png */}
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {activeNavLabel}
              </h1>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Mobile quick controls */}
              <button
                type="button"
                onClick={() =>
                  void updateSettings({ hideBalances: !settings.hideBalances })
                }
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#000830] text-white/75 transition-colors hover:text-[#8efe00] lg:hidden"
                aria-label={settings.hideBalances ? t.showValues : t.hideValues}
              >
                {settings.hideBalances ? (
                  <EyeOff className="h-4 w-4 text-[#8efe00]" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  void updateSettings({
                    language: settings.language === 'pt' ? 'en' : 'pt',
                  })
                }
                className="rounded-full bg-[#000830] px-3 py-2 text-xs font-semibold uppercase text-white/75 hover:text-[#8efe00] lg:hidden"
              >
                {settings.language}
              </button>

              {/* Desktop quick add subtle pill */}
              <button
                type="button"
                onClick={() => openNewModal('expense')}
                className="hidden h-10 w-10 items-center justify-center rounded-full bg-[#000830] text-white/80 transition-colors hover:text-[#8efe00] sm:inline-flex"
                title={t.quickAdd}
                aria-label={t.quickAdd}
              >
                <Plus className="h-5 w-5" />
              </button>

              {/* Signature #8efe00 Month Selector Pill Dropdown */}
              <div ref={monthMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMonthMenuOpen((open) => !open)}
                  className="inline-flex items-center gap-3 rounded-full bg-[#8efe00] px-5 py-2.5 text-sm font-medium text-[#000830] shadow-[0_0_24px_rgba(142,254,0,0.2)] transition-transform hover:brightness-105 active:scale-[0.98]"
                  aria-expanded={monthMenuOpen}
                  aria-haspopup="listbox"
                >
                  <span>{monthPillLabel}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      monthMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {monthMenuOpen && (
                  <div className="absolute right-0 z-40 mt-2 w-60 rounded-2xl border border-white/15 bg-[#000830] p-2 shadow-2xl">
                    <div className="mb-1.5 flex items-center justify-between border-b border-white/10 px-2 pb-2">
                      <button
                        type="button"
                        onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
                        className="rounded-lg p-1.5 text-white/65 hover:bg-white/10 hover:text-white"
                        aria-label="Previous month"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <span className="text-xs font-semibold text-white">
                        {formatMonthLabel(selectedMonth, settings.language)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
                        className="rounded-lg p-1.5 text-white/65 hover:bg-white/10 hover:text-white"
                        aria-label="Next month"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      {recentMonthOptions.map((monthKey) => {
                        const isSelected = monthKey === selectedMonth;
                        const label =
                          monthKey === currentMonthKey
                            ? `${t.thisMonth} (${formatMonthLabel(monthKey, settings.language, 'short')})`
                            : formatMonthLabel(monthKey, settings.language);
                        return (
                          <button
                            key={monthKey}
                            type="button"
                            onClick={() => {
                              setSelectedMonth(monthKey);
                              setMonthMenuOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                              isSelected
                                ? 'bg-[#8efe00] text-[#000830]'
                                : 'text-white/80 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {error && (
            <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              summary={summary}
              categoryBreakdown={categoryBreakdown}
              monthExpenses={monthExpenses}
              settings={settings}
              onEditTransaction={openEditModal}
              onDeleteTransaction={handleDeleteTransaction}
              onNavigateTransactions={() => setActiveTab('transactions')}
              onQuickAddType={openNewModal}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionsView
              transactions={transactions}
              selectedMonth={selectedMonth}
              settings={settings}
              onEdit={openEditModal}
              onDelete={handleDeleteTransaction}
            />
          )}

          {activeTab === 'budgets' && (
            <BudgetsView
              key={`${settings.userName ?? ''}-${settings.initialBalance}-${settings.monthlyGoal}-${settings.currency}-${settings.language}`}
              settings={settings}
              budgets={budgets}
              transactions={transactions}
              selectedMonth={selectedMonth}
              onUpdateSettings={updateSettings}
              onSaveBudget={saveBudget}
            />
          )}

          {activeTab === 'database' && (
            <DatabaseView
              adapterName={adapterName}
              updatedAt={updatedAt}
              recordsCount={transactions.length}
              language={settings.language}
              userEmail={session?.user.email}
              onSignOut={isSupabaseConfigured ? handleSignOut : undefined}
              onExport={exportBackup}
              onImport={importBackup}
              onResetDemo={resetDemo}
              onClearAll={clearDatabase}
            />
          )}
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/15 bg-[#00020e]/95 px-2 pt-1.5 pb-safe backdrop-blur-lg lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 items-center">
          {navItems.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-1 py-1.5 text-[10px] font-medium ${
                  active ? 'text-[#8efe00]' : 'text-white/50'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="max-w-[68px] truncate">{item.label}</span>
              </button>
            );
          })}

          {/* Center Floating Add Button */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => openNewModal('expense')}
              aria-label={t.quickAdd}
              className="-mt-6 flex h-13 w-13 items-center justify-center rounded-full bg-[#8efe00] text-[#000830] shadow-[0_0_24px_rgba(142,254,0,0.35)] ring-4 ring-[#00020e] transition-transform active:scale-95"
            >
              <Plus className="h-6 w-6 stroke-[2.5]" />
            </button>
          </div>

          {navItems.slice(2, 4).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-1 py-1.5 text-[10px] font-medium ${
                  active ? 'text-[#8efe00]' : 'text-white/50'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="max-w-[68px] truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Create / Edit Transaction Modal */}
      {modalOpen && (
        <TransactionModal
          key={editingTx?.id ?? `new-${defaultModalType}`}
          editingTransaction={editingTx}
          defaultType={defaultModalType}
          language={settings.language}
          onClose={() => setModalOpen(false)}
          onSubmit={handleSaveTransaction}
        />
      )}
    </div>
  );
}

export default App;
