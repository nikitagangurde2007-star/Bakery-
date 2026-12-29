/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  FileText,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  PieChart,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  createTransaction,
  deleteTransaction,
  ensureUserProfile,
  saveCategoryBudget,
  seedSampleBakeryTransactions,
  subscribeCategoryBudgets,
  subscribeTransactions,
  toggleTransactionStatus,
  updateTransaction,
  updateUserProfile,
} from './lib/ledgerService';
import { filterByPeriod } from './lib/format';
import type {
  CategoryBudgetRecord,
  CurrencyCode,
  ExpenseCategory,
  NavSection,
  PeriodFilter,
  SettlementStatus,
  TransactionInput,
  TransactionRecord,
  TransactionType,
  UserProfile,
} from './types/ledger';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingView } from './components/LandingView';
import { OverviewView } from './components/OverviewView';
import { TransactionsView } from './components/TransactionsView';
import { CategoriesView } from './components/CategoriesView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ListOrdered },
  { id: 'categories', label: 'Categories', icon: PieChart },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const PERIOD_OPTIONS: { id: PeriodFilter; label: string }[] = [
  { id: 'this_month', label: 'This month' },
  { id: 'last_30_days', label: 'Last 30 days' },
  { id: 'this_quarter', label: 'This quarter' },
  { id: 'all_time', label: 'All time' },
];

function BakeryLedgerApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [budgets, setBudgets] = useState<CategoryBudgetRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<Error | null>(null);

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [period, setPeriod] = useState<PeriodFilter>('last_30_days');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState<TransactionType>('income');
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  if (dataError) {
    throw dataError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setProfile(null);
        setTransactions([]);
        setBudgets([]);
        setDataLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid;
  const userDisplayName = user?.displayName || 'Baker';

  useEffect(() => {
    if (!authReady || !uid) return;
    let active = true;
    let unsubTx: (() => void) | undefined;
    let unsubBudgets: (() => void) | undefined;

    setDataLoading(true);

    ensureUserProfile(uid, userDisplayName)
      .then(async (loadedProfile) => {
        if (!active) return;
        let nextProfile = loadedProfile;
        const migrationKey = `flour_ledger_migrated_inr_v1_${uid}`;
        if (
          loadedProfile.currency === 'USD' &&
          !window.localStorage.getItem(migrationKey)
        ) {
          window.localStorage.setItem(migrationKey, '1');
          try {
            await updateUserProfile(uid, {
              displayName: loadedProfile.displayName,
              bakeryName: loadedProfile.bakeryName,
              currency: 'INR',
            });
            nextProfile = { ...loadedProfile, currency: 'INR' };
          } catch {
            // Keep existing profile if migration fails transiently
          }
        }
        if (!active) return;
        setProfile(nextProfile);

        unsubTx = subscribeTransactions(
          uid,
          (items) => {
            if (!active) return;
            setTransactions(items);
            setDataLoading(false);
          },
          (err) => {
            if (!active) return;
            setDataError(err);
          }
        );

        unsubBudgets = subscribeCategoryBudgets(
          uid,
          (items) => {
            if (!active) return;
            setBudgets(items);
          },
          (err) => {
            if (!active) return;
            setDataError(err);
          }
        );
      })
      .catch((err) => {
        if (!active) return;
        setDataError(err instanceof Error ? err : new Error(String(err)));
      });

    return () => {
      active = false;
      unsubTx?.();
      unsubBudgets?.();
    };
  }, [authReady, uid, userDisplayName]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (msg: string) => setToast(msg);

  const handleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Could not complete Google sign-in. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveNav('overview');
  };

  const openAddModal = (type: TransactionType = 'income') => {
    setEditingTx(null);
    setModalInitialType(type);
    setModalOpen(true);
  };

  const openEditModal = (tx: TransactionRecord) => {
    setEditingTx(tx);
    setModalInitialType(tx.type);
    setModalOpen(true);
  };

  const handleSaveTransaction = async (input: TransactionInput, editingId?: string) => {
    if (!uid) return;
    if (editingId) {
      await updateTransaction(uid, editingId, input);
      showToast('Entry updated.');
    } else {
      await createTransaction(uid, input);
      showToast(input.type === 'income' ? 'Income recorded.' : 'Expense recorded.');
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!uid) return;
    await deleteTransaction(uid, id);
    showToast('Entry deleted.');
  };

  const handleToggleStatus = async (tx: TransactionRecord, next: SettlementStatus) => {
    if (!uid) return;
    await toggleTransactionStatus(uid, tx.id, next);
    showToast(next === 'paid' ? 'Marked as paid.' : 'Marked as pending.');
  };

  const handleSaveBudget = async (
    category: ExpenseCategory,
    monthlyLimit: number,
    exists: boolean
  ) => {
    if (!uid) return;
    await saveCategoryBudget(uid, category, monthlyLimit, exists);
    showToast('Monthly budget updated.');
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    bakeryName: string;
    currency: CurrencyCode;
  }) => {
    if (!uid) return;
    await updateUserProfile(uid, updates);
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            displayName: updates.displayName.trim(),
            bakeryName: updates.bakeryName.trim(),
            currency: updates.currency,
          }
        : prev
    );
    showToast('Bakery settings saved.');
  };

  const handleSeedSample = async () => {
    if (!uid) return;
    setSeeding(true);
    try {
      await seedSampleBakeryTransactions(uid);
      showToast('Loaded 10 sample bakery entries.');
    } catch (err) {
      setDataError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setSeeding(false);
    }
  };

  const filteredTransactions = useMemo(
    () => filterByPeriod(transactions, period),
    [transactions, period]
  );

  const periodLabel = PERIOD_OPTIONS.find((p) => p.id === period)?.label || 'Last 30 days';
  const currency: CurrencyCode = profile?.currency || 'INR';
  const bakeryName = profile?.bakeryName || 'My Bakery';
  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeNav)?.label || 'Overview';

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FBF6F3] flex items-center justify-center">
        <div className="text-sm text-[#8C6F65]">Loading workspace...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <LandingView onSignIn={handleSignIn} signingIn={signingIn} authError={authError} />
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF6F3] text-[#3B2621] flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-[#FFFDFB] border-r border-[#E8D8D0] sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-[#E8D8D0]">
          <span className="font-display text-lg font-semibold tracking-tight text-[#3B2621] truncate">
            Flour &amp; Ledger
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#A6523A] text-[#FFFDFB]'
                    : 'text-[#6E544C] hover:bg-[#F5EBE5] hover:text-[#3B2621]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E8D8D0]">
          <div className="px-2 mb-3">
            <div className="text-sm font-medium text-[#3B2621] truncate">{bakeryName}</div>
            <div className="text-xs text-[#8C6F65] truncate">{profile?.displayName || userDisplayName}</div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2.5 px-2 py-2 text-xs font-medium text-[#6E544C] hover:text-[#3B2621] hover:bg-[#F5EBE5] rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#3B2621]/35"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#FFFDFB] h-full border-r border-[#E8D8D0] flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#E8D8D0]">
              <span className="font-display text-lg font-semibold text-[#3B2621]">
                Flour &amp; Ledger
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-[#8C6F65] hover:text-[#3B2621] cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#A6523A] text-[#FFFDFB]'
                        : 'text-[#6E544C] hover:bg-[#F5EBE5] hover:text-[#3B2621]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#E8D8D0]">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#6E544C] hover:text-[#3B2621] hover:bg-[#F5EBE5] rounded-lg cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="no-print sticky top-0 z-20 h-16 bg-[#FFFDFB]/95 backdrop-blur-sm border-b border-[#E8D8D0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#6E544C] hover:text-[#3B2621] hover:bg-[#F5EBE5] rounded-lg cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#8C6F65] truncate max-w-[180px]">
                {bakeryName}
              </span>
              <span className="hidden sm:inline text-[#D9C2B7]" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-[#3B2621] truncate whitespace-nowrap">
                {activeNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeNav !== 'settings' && (
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
                aria-label="Select reporting period"
                className="px-3 py-2 text-xs font-medium text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A] cursor-pointer"
              >
                {PERIOD_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => openAddModal('income')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFDFB] bg-[#A6523A] rounded-lg hover:bg-[#8E432E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add entry
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {activeNav === 'overview' && (
            <OverviewView
              transactions={filteredTransactions}
              allCount={transactions.length}
              loading={dataLoading}
              currency={currency}
              periodLabel={periodLabel}
              seeding={seeding}
              onAddEntry={openAddModal}
              onEditEntry={openEditModal}
              onToggleStatus={handleToggleStatus}
              onSeedSample={handleSeedSample}
              onViewAll={() => setActiveNav('transactions')}
            />
          )}

          {activeNav === 'transactions' && (
            <TransactionsView
              transactions={filteredTransactions}
              loading={dataLoading}
              currency={currency}
              bakeryName={bakeryName}
              periodLabel={periodLabel}
              onAddEntry={openAddModal}
              onEditEntry={openEditModal}
              onToggleStatus={handleToggleStatus}
              onDeleteEntry={handleDeleteTransaction}
            />
          )}

          {activeNav === 'categories' && (
            <CategoriesView
              transactions={filteredTransactions}
              allTransactions={transactions}
              budgets={budgets}
              currency={currency}
              periodLabel={periodLabel}
              onSaveBudget={handleSaveBudget}
            />
          )}

          {activeNav === 'reports' && (
            <ReportsView
              transactions={filteredTransactions}
              currency={currency}
              bakeryName={bakeryName}
              periodLabel={periodLabel}
            />
          )}

          {activeNav === 'settings' && profile && (
            <SettingsView
              profile={profile}
              userEmail={user.email}
              onSaveProfile={handleSaveProfile}
              onSignOut={handleSignOut}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        open={modalOpen}
        initialType={modalInitialType}
        editingTransaction={editingTx}
        currency={currency}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTransaction}
        onDelete={handleDeleteTransaction}
      />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 text-xs font-medium text-[#FFFDFB] bg-[#3B2621] rounded-lg shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BakeryLedgerApp />
    </ErrorBoundary>
  );
}
