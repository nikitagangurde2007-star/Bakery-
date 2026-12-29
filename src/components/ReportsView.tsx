import { useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type CurrencyCode,
  type TransactionRecord,
} from '../types/ledger';
import { exportTransactionsToCsv, formatMoney, todayISO } from '../lib/format';

interface ReportsViewProps {
  transactions: TransactionRecord[];
  currency: CurrencyCode;
  bakeryName: string;
  periodLabel: string;
}

export function ReportsView({ transactions, currency, bakeryName, periodLabel }: ReportsViewProps) {
  const report = useMemo(() => {
    const incomeLines = INCOME_CATEGORIES.map((c) => {
      const items = transactions.filter((t) => t.type === 'income' && t.category === c.id);
      const total = items.reduce((s, t) => s + t.amount, 0);
      return { id: c.id, label: c.label, total, count: items.length };
    }).filter((line) => line.total > 0);

    const expenseLines = EXPENSE_CATEGORIES.map((c) => {
      const items = transactions.filter((t) => t.type === 'expense' && t.category === c.id);
      const total = items.reduce((s, t) => s + t.amount, 0);
      return { id: c.id, label: c.label, total, count: items.length };
    }).filter((line) => line.total > 0);

    const totalIncome = incomeLines.reduce((s, l) => s + l.total, 0);
    const totalExpense = expenseLines.reduce((s, l) => s + l.total, 0);
    const netProfit = totalIncome - totalExpense;
    const margin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

    const paidIncome = transactions
      .filter((t) => t.type === 'income' && t.status === 'paid')
      .reduce((s, t) => s + t.amount, 0);
    const pendingIncome = totalIncome - paidIncome;

    const paidExpense = transactions
      .filter((t) => t.type === 'expense' && t.status === 'paid')
      .reduce((s, t) => s + t.amount, 0);
    const pendingExpense = totalExpense - paidExpense;

    return {
      incomeLines,
      expenseLines,
      totalIncome,
      totalExpense,
      netProfit,
      margin,
      paidIncome,
      pendingIncome,
      paidExpense,
      pendingExpense,
    };
  }, [transactions]);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#6E544C]">
          Profit &amp; loss statement for <span className="font-medium text-[#3B2621]">{periodLabel}</span>
        </p>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportTransactionsToCsv(transactions, bakeryName)}
            disabled={transactions.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg hover:bg-[#F5EBE5] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#FFFDFB] bg-[#A6523A] rounded-lg hover:bg-[#8E432E] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print statement
          </button>
        </div>
      </div>

      <article className="bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl p-6 sm:p-10 space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D8D0]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#3B2621]">
              {bakeryName}
            </h2>
            <p className="text-sm text-[#6E544C] mt-1">Profit &amp; Loss Statement · {periodLabel}</p>
          </div>
          <div className="text-xs font-mono text-[#8C6F65] tabular-nums sm:text-right">
            Generated {todayISO()} · Currency {currency}
          </div>
        </header>

        {/* Operating Revenue */}
        <section>
          <h3 className="text-xs font-semibold text-[#8C6F65] tracking-normal mb-3">
            Operating revenue
          </h3>
          {report.incomeLines.length === 0 ? (
            <p className="text-sm text-[#8C6F65] py-2">No income recorded in this period.</p>
          ) : (
            <div className="divide-y divide-[#F1E5DE] border-y border-[#E8D8D0]">
              {report.incomeLines.map((line) => (
                <div key={line.id} className="py-2.5 flex items-baseline justify-between gap-4 text-sm">
                  <span className="text-[#3B2621]">
                    {line.label}
                    <span className="text-xs text-[#A4887E] ml-2">
                      ({line.count} {line.count === 1 ? 'entry' : 'entries'})
                    </span>
                  </span>
                  <span className="font-mono text-[#3B2621] tabular-nums">
                    {formatMoney(line.total, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="pt-3 flex items-baseline justify-between text-sm font-semibold">
            <span className="text-[#3B2621]">Total revenue</span>
            <span className="font-mono text-[#3F6E52] tabular-nums">
              {formatMoney(report.totalIncome, currency)}
            </span>
          </div>
        </section>

        {/* Operating Expenses */}
        <section>
          <h3 className="text-xs font-semibold text-[#8C6F65] tracking-normal mb-3">
            Operating expenses
          </h3>
          {report.expenseLines.length === 0 ? (
            <p className="text-sm text-[#8C6F65] py-2">No expenses recorded in this period.</p>
          ) : (
            <div className="divide-y divide-[#F1E5DE] border-y border-[#E8D8D0]">
              {report.expenseLines.map((line) => (
                <div key={line.id} className="py-2.5 flex items-baseline justify-between gap-4 text-sm">
                  <span className="text-[#3B2621]">
                    {line.label}
                    <span className="text-xs text-[#A4887E] ml-2">
                      ({line.count} {line.count === 1 ? 'entry' : 'entries'})
                    </span>
                  </span>
                  <span className="font-mono text-[#3B2621] tabular-nums">
                    {formatMoney(line.total, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="pt-3 flex items-baseline justify-between text-sm font-semibold">
            <span className="text-[#3B2621]">Total expenses</span>
            <span className="font-mono text-[#A84432] tabular-nums">
              {formatMoney(report.totalExpense, currency)}
            </span>
          </div>
        </section>

        {/* Net Income Summary */}
        <section className="pt-5 border-t-2 border-[#A6523A] flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <div className="text-base font-semibold text-[#3B2621]">Net operating profit</div>
            <div className="text-xs text-[#8C6F65] font-mono tabular-nums mt-0.5">
              {report.totalIncome > 0
                ? `${report.margin.toFixed(1)}% net profit margin`
                : 'Add income records to calculate margin'}
            </div>
          </div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums ${
              report.netProfit >= 0 ? 'text-[#3F6E52]' : 'text-[#A84432]'
            }`}
          >
            {formatMoney(report.netProfit, currency, true)}
          </div>
        </section>

        {/* Settlement Breakdown */}
        <section className="pt-6 border-t border-[#E8D8D0] grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div>
            <h4 className="text-xs font-semibold text-[#8C6F65] mb-2">Income settlement</h4>
            <div className="flex justify-between py-1">
              <span className="text-[#6E544C]">Collected (Paid)</span>
              <span className="font-mono text-[#3B2621] tabular-nums">
                {formatMoney(report.paidIncome, currency)}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#6E544C]">Accounts receivable (Pending)</span>
              <span className="font-mono text-[#A36824] tabular-nums">
                {formatMoney(report.pendingIncome, currency)}
              </span>
            </div>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-[#8C6F65] mb-2">Expense settlement</h4>
            <div className="flex justify-between py-1">
              <span className="text-[#6E544C]">Settled (Paid)</span>
              <span className="font-mono text-[#3B2621] tabular-nums">
                {formatMoney(report.paidExpense, currency)}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#6E544C]">Accounts payable (Pending)</span>
              <span className="font-mono text-[#A36824] tabular-nums">
                {formatMoney(report.pendingExpense, currency)}
              </span>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
