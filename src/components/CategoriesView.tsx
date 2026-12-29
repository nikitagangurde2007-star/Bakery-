import { useMemo, useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type CategoryBudgetRecord,
  type CurrencyCode,
  type ExpenseCategory,
  type TransactionRecord,
} from '../types/ledger';
import { formatMoney, todayISO } from '../lib/format';

interface CategoriesViewProps {
  transactions: TransactionRecord[];
  allTransactions: TransactionRecord[];
  budgets: CategoryBudgetRecord[];
  currency: CurrencyCode;
  periodLabel: string;
  onSaveBudget: (category: ExpenseCategory, monthlyLimit: number, exists: boolean) => Promise<void>;
}

export function CategoriesView({
  transactions,
  allTransactions,
  budgets,
  currency,
  periodLabel,
  onSaveBudget,
}: CategoriesViewProps) {
  const [editingCategory, setEditingCategory] = useState<ExpenseCategory | null>(null);
  const [budgetDraft, setBudgetDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const budgetMap = useMemo(() => {
    const map = new Map<ExpenseCategory, CategoryBudgetRecord>();
    budgets.forEach((b) => map.set(b.category, b));
    return map;
  }, [budgets]);

  // Budget comparisons always reflect current calendar month spending
  const currentMonthPrefix = todayISO().slice(0, 7);
  const currentMonthExpenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    allTransactions
      .filter((t) => t.type === 'expense' && t.date.startsWith(currentMonthPrefix))
      .forEach((t) => map.set(t.category, (map.get(t.category) || 0) + t.amount));
    return map;
  }, [allTransactions, currentMonthPrefix]);

  const totalPeriodIncome = useMemo(
    () => transactions.filter((t) => t.type === 'income').reduce((acc, t) => acc + t.amount, 0),
    [transactions]
  );

  const incomeByCategory = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    transactions
      .filter((t) => t.type === 'income')
      .forEach((t) => {
        const prev = map.get(t.category) || { total: 0, count: 0 };
        map.set(t.category, { total: prev.total + t.amount, count: prev.count + 1 });
      });
    return map;
  }, [transactions]);

  const startEdit = (cat: ExpenseCategory, currentLimit: number) => {
    setError(null);
    setEditingCategory(cat);
    setBudgetDraft(String(currentLimit));
  };

  const handleSave = async (cat: ExpenseCategory) => {
    const val = Number(budgetDraft);
    if (!Number.isFinite(val) || val <= 0 || val > 10000000) {
      setError('Enter a positive monthly budget amount.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSaveBudget(cat, val, budgetMap.has(cat));
      setEditingCategory(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save budget.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Monthly Expense Budgets */}
      <section className="bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E8D8D0]">
          <h2 className="text-base font-semibold text-[#3B2621]">Monthly expense budgets</h2>
          <p className="text-xs text-[#8C6F65] mt-0.5">
            Track current month spending against your target cap for each bakery cost category
          </p>
        </div>

        {error && (
          <div className="mx-6 mt-4 border border-[#E6B8AD] bg-[#FBF0ED] rounded-lg px-3.5 py-2.5 text-xs text-[#8F3727]">
            {error}
          </div>
        )}

        <div className="divide-y divide-[#F1E5DE]">
          {EXPENSE_CATEGORIES.map((cat) => {
            const custom = budgetMap.get(cat.id);
            const limit = custom?.monthlyLimit ?? cat.defaultBudget;
            const spent = currentMonthExpenseByCategory.get(cat.id) || 0;
            const ratio = limit > 0 ? (spent / limit) * 100 : 0;
            const isOver = spent > limit;
            const isNear = !isOver && ratio >= 80;
            const statusText = isOver ? 'Over budget' : isNear ? 'Near limit' : 'Within budget';
            const barColor = isOver ? 'bg-[#A84432]' : isNear ? 'bg-[#C98A42]' : 'bg-[#5D8C6F]';
            const statusTextColor = isOver
              ? 'text-[#A84432]'
              : isNear
                ? 'text-[#A36824]'
                : 'text-[#8C6F65]';

            return (
              <div
                key={cat.id}
                className="px-6 py-4 flex flex-col lg:flex-row lg:items-center gap-4"
              >
                <div className="lg:w-64 shrink-0">
                  <div className="text-sm font-medium text-[#3B2621]">{cat.label}</div>
                  <div className="text-xs text-[#8C6F65] mt-0.5">{cat.description}</div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-4 text-xs mb-1.5">
                    <span className="font-mono text-[#3B2621] tabular-nums">
                      {formatMoney(spent, currency)} spent of {formatMoney(limit, currency)}
                    </span>
                    <span className={`font-medium whitespace-nowrap ${statusTextColor}`}>
                      {statusText} · {ratio.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#F5EBE5] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${Math.min(ratio, 100)}%` }}
                    />
                  </div>
                </div>

                <div className="lg:w-44 flex lg:justify-end shrink-0">
                  {editingCategory === cat.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        step="100"
                        value={budgetDraft}
                        onChange={(e) => setBudgetDraft(e.target.value)}
                        aria-label={`Monthly limit for ${cat.label}`}
                        className="w-28 px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-md focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
                      />
                      <button
                        type="button"
                        onClick={() => handleSave(cat.id)}
                        disabled={saving}
                        className="p-1.5 text-[#FFFDFB] bg-[#A6523A] rounded-md hover:bg-[#8E432E] cursor-pointer"
                        aria-label="Save budget"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategory(null);
                          setError(null);
                        }}
                        className="p-1.5 text-[#8C6F65] hover:text-[#3B2621] cursor-pointer"
                        aria-label="Cancel budget edit"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEdit(cat.id, limit)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#6E544C] bg-[#FFFDFB] border border-[#E8D8D0] rounded-lg hover:bg-[#F5EBE5] hover:text-[#3B2621] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit cap
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Income Channels */}
      <section className="bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E8D8D0]">
          <h2 className="text-base font-semibold text-[#3B2621]">Income channels</h2>
          <p className="text-xs text-[#8C6F65] mt-0.5">
            Revenue distribution across bakery sales streams · {periodLabel}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E8D8D0] bg-[#F5EBE5]/60 text-xs font-medium text-[#6E544C]">
                <th className="py-2.5 px-6">Channel</th>
                <th className="py-2.5 px-4">Description</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Entries</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Share</th>
                <th className="py-2.5 px-6 text-right whitespace-nowrap">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1E5DE] text-sm">
              {INCOME_CATEGORIES.map((cat) => {
                const entry = incomeByCategory.get(cat.id) || { total: 0, count: 0 };
                const share = totalPeriodIncome > 0 ? (entry.total / totalPeriodIncome) * 100 : 0;
                return (
                  <tr key={cat.id} className="hover:bg-[#FAF2EE] transition-colors">
                    <td className="py-3 px-6 font-medium text-[#3B2621] whitespace-nowrap">
                      {cat.label}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#8C6F65]">{cat.description}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#6E544C] tabular-nums">
                      {entry.count}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#6E544C] tabular-nums">
                      {share.toFixed(1)}%
                    </td>
                    <td className="py-3 px-6 text-right font-mono text-sm font-medium text-[#3F6E52] tabular-nums whitespace-nowrap">
                      {formatMoney(entry.total, currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
