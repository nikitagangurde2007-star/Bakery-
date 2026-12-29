import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Plus, Receipt, TrendingDown, TrendingUp } from 'lucide-react';
import {
  CATEGORY_LABELS,
  type CurrencyCode,
  type SettlementStatus,
  type TransactionRecord,
  type TransactionType,
} from '../types/ledger';
import { formatCompactMoney, formatDateLabel, formatMoney, formatShortDate } from '../lib/format';

interface OverviewViewProps {
  transactions: TransactionRecord[];
  allCount: number;
  loading: boolean;
  currency: CurrencyCode;
  periodLabel: string;
  seeding: boolean;
  onAddEntry: (type?: TransactionType) => void;
  onEditEntry: (tx: TransactionRecord) => void;
  onToggleStatus: (tx: TransactionRecord, next: SettlementStatus) => void;
  onSeedSample: () => void;
  onViewAll: () => void;
}

export function OverviewView({
  transactions,
  allCount,
  loading,
  currency,
  periodLabel,
  seeding,
  onAddEntry,
  onEditEntry,
  onToggleStatus,
  onSeedSample,
  onViewAll,
}: OverviewViewProps) {
  const stats = useMemo(() => {
    let income = 0;
    let expense = 0;
    let pendingIncome = 0;
    let pendingExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    transactions.forEach((tx) => {
      if (tx.type === 'income') {
        income += tx.amount;
        incomeCount += 1;
        if (tx.status === 'pending') pendingIncome += tx.amount;
      } else {
        expense += tx.amount;
        expenseCount += 1;
        if (tx.status === 'pending') pendingExpense += tx.amount;
      }
    });

    const net = income - expense;
    const margin = income > 0 ? (net / income) * 100 : 0;
    return { income, expense, net, margin, pendingIncome, pendingExpense, incomeCount, expenseCount };
  }, [transactions]);

  const chartData = useMemo(() => {
    const byDate = new Map<string, { date: string; label: string; income: number; expense: number }>();
    transactions.forEach((tx) => {
      const existing = byDate.get(tx.date) || {
        date: tx.date,
        label: formatShortDate(tx.date),
        income: 0,
        expense: 0,
      };
      if (tx.type === 'income') existing.income += tx.amount;
      else existing.expense += tx.amount;
      byDate.set(tx.date, existing);
    });
    return Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);
  }, [transactions]);

  const incomeBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => t.type === 'income')
      .forEach((t) => map.set(t.category, (map.get(t.category) || 0) + t.amount));
    return Array.from(map.entries())
      .map(([cat, total]) => ({
        category: cat,
        label: CATEGORY_LABELS[cat as keyof typeof CATEGORY_LABELS] || cat,
        total,
        pct: stats.income > 0 ? (total / stats.income) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [transactions, stats.income]);

  const expenseBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => map.set(t.category, (map.get(t.category) || 0) + t.amount));
    return Array.from(map.entries())
      .map(([cat, total]) => ({
        category: cat,
        label: CATEGORY_LABELS[cat as keyof typeof CATEGORY_LABELS] || cat,
        total,
        pct: stats.expense > 0 ? (total / stats.expense) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [transactions, stats.expense]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#E8D8D0] rounded-xl bg-[#FFFDFB] divide-y sm:divide-y-0 sm:divide-x divide-[#E8D8D0]">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="p-5 animate-pulse">
              <div className="h-3 w-20 bg-[#EBDCD4] rounded mb-3" />
              <div className="h-7 w-28 bg-[#EBDCD4] rounded mb-2" />
              <div className="h-3 w-24 bg-[#F5EBE5] rounded" />
            </div>
          ))}
        </div>
        <div className="h-72 bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (allCount === 0) {
    return (
      <div className="bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl p-10 sm:p-14 text-center max-w-2xl mx-auto mt-6">
        <Receipt className="w-8 h-8 text-[#A6523A] mx-auto mb-4" />
        <h2 className="font-display text-2xl font-semibold text-[#3B2621] mb-2">
          Your bakery ledger is ready
        </h2>
        <p className="text-sm text-[#6E544C] leading-relaxed max-w-md mx-auto mb-7">
          Record your first sale or ingredient expense in rupees to see cash flow charts, category
          breakdowns, and profit margins update in real time.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onAddEntry('income')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#FFFDFB] bg-[#A6523A] rounded-lg hover:bg-[#8E432E] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Log first entry
          </button>
          <button
            type="button"
            onClick={onSeedSample}
            disabled={seeding}
            className="px-5 py-2.5 text-sm font-medium text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg hover:bg-[#F5EBE5] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {seeding ? 'Loading sample data...' : 'Load 10 sample bakery entries'}
          </button>
        </div>
      </div>
    );
  }

  const recentEntries = transactions.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* 4-column flat hairline KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E8D8D0] overflow-hidden">
        <div className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#8C6F65] mb-2">
            <span>Total income</span>
            <TrendingUp className="w-3.5 h-3.5 text-[#3F6E52]" />
          </div>
          <div className="font-mono text-2xl font-medium text-[#3B2621] tabular-nums">
            {formatMoney(stats.income, currency)}
          </div>
          <div className="text-xs text-[#8C6F65] mt-1.5">
            {stats.incomeCount} {stats.incomeCount === 1 ? 'sale' : 'sales'} · {periodLabel}
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#8C6F65] mb-2">
            <span>Total expenses</span>
            <TrendingDown className="w-3.5 h-3.5 text-[#A84432]" />
          </div>
          <div className="font-mono text-2xl font-medium text-[#3B2621] tabular-nums">
            {formatMoney(stats.expense, currency)}
          </div>
          <div className="text-xs text-[#8C6F65] mt-1.5">
            {stats.expenseCount} {stats.expenseCount === 1 ? 'cost' : 'costs'} · {periodLabel}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-[#8C6F65] mb-2">Net profit</div>
          <div
            className={`font-mono text-2xl font-medium tabular-nums ${
              stats.net >= 0 ? 'text-[#3F6E52]' : 'text-[#A84432]'
            }`}
          >
            {formatMoney(stats.net, currency, true)}
          </div>
          <div className="text-xs text-[#8C6F65] mt-1.5 font-mono tabular-nums">
            {stats.income > 0 ? `${stats.margin.toFixed(1)}% profit margin` : 'No income recorded'}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-[#8C6F65] mb-2">Pending items</div>
          <div className="font-mono text-2xl font-medium text-[#3B2621] tabular-nums">
            {formatMoney(stats.pendingIncome - stats.pendingExpense, currency, true)}
          </div>
          <div className="text-xs text-[#8C6F65] mt-1.5 font-mono tabular-nums">
            In {formatCompactMoney(stats.pendingIncome, currency)} · Out{' '}
            {formatCompactMoney(stats.pendingExpense, currency)}
          </div>
        </div>
      </div>

      {/* Income vs Expense Chart */}
      <section className="bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-base font-semibold text-[#3B2621]">Income vs expenses</h2>
            <p className="text-xs text-[#8C6F65] mt-0.5">
              Daily totals across recorded dates · {periodLabel}
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs text-[#6E544C]">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#5D8C6F] inline-block" aria-hidden="true" />
              Income
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#C8745E] inline-block" aria-hidden="true" />
              Expenses
            </span>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="h-60 flex items-center justify-center text-sm text-[#8C6F65]">
            No transactions recorded in {periodLabel.toLowerCase()}.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFE2DB" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#8C6F65', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                  axisLine={{ stroke: '#E8D8D0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#8C6F65', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={74}
                  tickFormatter={(v) => formatCompactMoney(Number(v), currency)}
                />
                <Tooltip
                  cursor={{ fill: '#F7EFEA' }}
                  contentStyle={{
                    backgroundColor: '#FFFDFB',
                    border: '1px solid #E8D8D0',
                    borderRadius: '8px',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(59, 38, 33, 0.08)',
                    color: '#3B2621',
                  }}
                  formatter={(value, name) => [
                    formatMoney(Number(value), currency),
                    name === 'income' ? 'Income' : 'Expenses',
                  ]}
                  labelStyle={{ fontWeight: 600, color: '#3B2621', marginBottom: '4px' }}
                />
                <Bar dataKey="income" name="income" fill="#5D8C6F" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="expense" name="expense" fill="#C8745E" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Breakdown Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-[#3B2621]">Top income sources</h2>
            <button
              type="button"
              onClick={() => onAddEntry('income')}
              className="text-xs font-medium text-[#3F6E52] hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              + Add income
            </button>
          </div>
          {incomeBreakdown.length === 0 ? (
            <p className="text-sm text-[#8C6F65] py-6">No income entries in this period.</p>
          ) : (
            <div className="space-y-4">
              {incomeBreakdown.map((item) => (
                <div key={item.category}>
                  <div className="flex items-baseline justify-between gap-4 text-sm mb-1.5">
                    <span className="font-medium text-[#3B2621] truncate">{item.label}</span>
                    <span className="font-mono text-xs text-[#6E544C] tabular-nums whitespace-nowrap">
                      {formatMoney(item.total, currency)} · {item.pct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#F5EBE5] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#5D8C6F] rounded-full"
                      style={{ width: `${Math.max(item.pct, 2)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-[#3B2621]">Top expense categories</h2>
            <button
              type="button"
              onClick={() => onAddEntry('expense')}
              className="text-xs font-medium text-[#A84432] hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              + Add expense
            </button>
          </div>
          {expenseBreakdown.length === 0 ? (
            <p className="text-sm text-[#8C6F65] py-6">No expense entries in this period.</p>
          ) : (
            <div className="space-y-4">
              {expenseBreakdown.map((item) => (
                <div key={item.category}>
                  <div className="flex items-baseline justify-between gap-4 text-sm mb-1.5">
                    <span className="font-medium text-[#3B2621] truncate">{item.label}</span>
                    <span className="font-mono text-xs text-[#6E544C] tabular-nums whitespace-nowrap">
                      {formatMoney(item.total, currency)} · {item.pct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#F5EBE5] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#C8745E] rounded-full"
                      style={{ width: `${Math.max(item.pct, 2)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Transactions Table */}
      <section className="bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D8D0]">
          <h2 className="text-base font-semibold text-[#3B2621]">Recent entries</h2>
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#A6523A] hover:text-[#8E432E] transition-colors cursor-pointer whitespace-nowrap"
          >
            View all transactions
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentEntries.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[#8C6F65]">
            No transactions recorded in {periodLabel.toLowerCase()}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8D8D0] bg-[#F5EBE5]/60 text-xs font-medium text-[#6E544C]">
                  <th className="py-2.5 px-6 whitespace-nowrap">Date</th>
                  <th className="py-2.5 px-4">Description</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Category</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-6 text-right whitespace-nowrap">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1E5DE] text-sm">
                {recentEntries.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => onEditEntry(tx)}
                    className="hover:bg-[#FAF2EE] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-6 font-mono text-xs text-[#8C6F65] tabular-nums whitespace-nowrap">
                      {formatDateLabel(tx.date)}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#3B2621] max-w-xs truncate">
                      {tx.title}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#6E544C] whitespace-nowrap">
                      {CATEGORY_LABELS[tx.category] || tx.category}
                    </td>
                    <td
                      className="py-3 px-4 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleStatus(tx, tx.status === 'paid' ? 'pending' : 'paid')}
                        className={`text-xs font-medium transition-colors cursor-pointer ${
                          tx.status === 'paid'
                            ? 'text-[#6E544C] hover:text-[#3B2621]'
                            : 'text-[#A36824] hover:text-[#86541C] underline underline-offset-2'
                        }`}
                      >
                        {tx.status === 'paid' ? 'Paid' : 'Pending'}
                      </button>
                    </td>
                    <td
                      className={`py-3 px-6 text-right font-mono text-sm font-medium tabular-nums whitespace-nowrap ${
                        tx.type === 'income' ? 'text-[#3F6E52]' : 'text-[#A84432]'
                      }`}
                    >
                      {formatMoney(tx.type === 'income' ? tx.amount : -tx.amount, currency, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
