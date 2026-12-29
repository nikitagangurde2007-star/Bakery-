import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHOD_LABELS,
  type CurrencyCode,
  type SettlementStatus,
  type TransactionRecord,
  type TransactionType,
} from '../types/ledger';
import { exportTransactionsToCsv, formatDateLabel, formatMoney } from '../lib/format';

interface TransactionsViewProps {
  transactions: TransactionRecord[];
  loading: boolean;
  currency: CurrencyCode;
  bakeryName: string;
  periodLabel: string;
  onAddEntry: (type?: TransactionType) => void;
  onEditEntry: (tx: TransactionRecord) => void;
  onToggleStatus: (tx: TransactionRecord, next: SettlementStatus) => void;
  onDeleteEntry: (id: string) => Promise<void>;
}

type SortField = 'date' | 'amount' | 'title';

export function TransactionsView({
  transactions,
  loading,
  currency,
  bakeryName,
  periodLabel,
  onAddEntry,
  onEditEntry,
  onToggleStatus,
  onDeleteEntry,
}: TransactionsViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | SettlementStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const availableCategories = useMemo(() => {
    if (typeFilter === 'income') return INCOME_CATEGORIES;
    if (typeFilter === 'expense') return EXPENSE_CATEGORIES;
    return [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];
  }, [typeFilter]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
      if (q) {
        const hay = `${tx.title} ${tx.counterparty} ${tx.notes} ${CATEGORY_LABELS[tx.category] || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'date') cmp = a.date.localeCompare(b.date);
      else if (sortField === 'title') cmp = a.title.localeCompare(b.title);
      else {
        const signedA = a.type === 'income' ? a.amount : -a.amount;
        const signedB = b.type === 'income' ? b.amount : -b.amount;
        cmp = signedA - signedB;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [transactions, typeFilter, categoryFilter, statusFilter, searchQuery, sortField, sortDir]);

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    filtered.forEach((t) => {
      if (t.type === 'income') income += t.amount;
      else expense += t.amount;
    });
    return { income, expense, net: income - expense };
  }, [filtered]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'title' ? 'asc' : 'desc');
    }
  };

  const handleTypeTab = (next: 'all' | TransactionType) => {
    setTypeFilter(next);
    setCategoryFilter('all');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Segmented type tabs */}
          <div className="inline-flex items-center gap-1 p-1 bg-[#F5EBE5] rounded-lg self-start">
            {(['all', 'income', 'expense'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => handleTypeTab(tab)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  typeFilter === tab
                    ? 'bg-[#FFFDFB] text-[#3B2621] shadow-sm'
                    : 'text-[#6E544C] hover:text-[#3B2621]'
                }`}
              >
                {tab === 'all' ? 'All entries' : tab === 'income' ? 'Income' : 'Expenses'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => exportTransactionsToCsv(filtered, bakeryName)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg hover:bg-[#F5EBE5] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => onAddEntry(typeFilter === 'expense' ? 'expense' : 'income')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#FFFDFB] bg-[#A6523A] rounded-lg hover:bg-[#8E432E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add entry
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-[#F1E5DE]">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#A4887E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search description, customer, vendor, or notes..."
              aria-label="Search transactions"
              className="w-full pl-9 pr-3 py-2 text-sm text-[#3B2621] bg-[#FFFDFB] border border-[#E8D8D0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="w-full px-3 py-2 text-sm text-[#3B2621] bg-[#FFFDFB] border border-[#E8D8D0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
            >
              <option value="all">All categories</option>
              {availableCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | SettlementStatus)}
              aria-label="Filter by status"
              className="w-full px-3 py-2 text-sm text-[#3B2621] bg-[#FFFDFB] border border-[#E8D8D0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
            >
              <option value="all">All statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>
      </div>

      {/* Filtered Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-1 text-xs text-[#6E544C]">
        <span>
          Showing <span className="font-mono font-medium text-[#3B2621] tabular-nums">{filtered.length}</span>{' '}
          {filtered.length === 1 ? 'entry' : 'entries'} · {periodLabel}
        </span>
        <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
          <span className="text-[#3F6E52]">In {formatMoney(filteredTotals.income, currency)}</span>
          <span className="text-[#A84432]">Out {formatMoney(filteredTotals.expense, currency)}</span>
          <span className={`font-medium ${filteredTotals.net >= 0 ? 'text-[#3B2621]' : 'text-[#A84432]'}`}>
            Net {formatMoney(filteredTotals.net, currency, true)}
          </span>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3 animate-pulse">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-9 bg-[#F5EBE5] rounded" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#3B2621] mb-1">No matching transactions</p>
            <p className="text-xs text-[#8C6F65] mb-5">
              Adjust your filters or add a new income or expense record.
            </p>
            <button
              type="button"
              onClick={() => {
                setTypeFilter('all');
                setCategoryFilter('all');
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-xs font-medium text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg hover:bg-[#F5EBE5] transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8D8D0] bg-[#F5EBE5]/60 text-xs font-medium text-[#6E544C]">
                  <th className="py-3 px-5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-[#3B2621] cursor-pointer"
                    >
                      Date
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('title')}
                      className="inline-flex items-center gap-1 hover:text-[#3B2621] cursor-pointer"
                    >
                      Description
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3 px-4 whitespace-nowrap">Payment</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('amount')}
                      className="inline-flex items-center gap-1 hover:text-[#3B2621] cursor-pointer"
                    >
                      Amount
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1E5DE] text-sm">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAF2EE] transition-colors">
                    <td className="py-3 px-5 font-mono text-xs text-[#8C6F65] tabular-nums whitespace-nowrap">
                      {formatDateLabel(tx.date)}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-medium text-[#3B2621] truncate">{tx.title}</div>
                      {tx.counterparty && (
                        <div className="text-xs text-[#8C6F65] truncate">{tx.counterparty}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#6E544C] whitespace-nowrap">
                      {CATEGORY_LABELS[tx.category] || tx.category}
                      <span className="text-[#C8B2A8] mx-1.5" aria-hidden="true">·</span>
                      <span className={tx.type === 'income' ? 'text-[#3F6E52]' : 'text-[#A84432]'}>
                        {tx.type === 'income' ? 'Income' : 'Expense'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#6E544C] whitespace-nowrap">
                      {PAYMENT_METHOD_LABELS[tx.paymentMethod] || tx.paymentMethod}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleStatus(tx, tx.status === 'paid' ? 'pending' : 'paid')}
                        className={`text-xs font-medium cursor-pointer transition-colors ${
                          tx.status === 'paid'
                            ? 'text-[#6E544C] hover:text-[#3B2621]'
                            : 'text-[#A36824] hover:text-[#86541C] underline underline-offset-2'
                        }`}
                      >
                        {tx.status === 'paid' ? 'Paid' : 'Pending'}
                      </button>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono text-sm font-medium tabular-nums whitespace-nowrap ${
                        tx.type === 'income' ? 'text-[#3F6E52]' : 'text-[#A84432]'
                      }`}
                    >
                      {formatMoney(tx.type === 'income' ? tx.amount : -tx.amount, currency, true)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      {pendingDeleteId === tx.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteEntry(tx.id);
                              setPendingDeleteId(null);
                            }}
                            className="text-xs font-medium text-[#A84432] hover:underline cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="text-xs text-[#8C6F65] hover:text-[#3B2621] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditEntry(tx)}
                            className="p-1.5 text-[#8C6F65] hover:text-[#3B2621] hover:bg-[#F5EBE5] rounded-md transition-colors cursor-pointer"
                            aria-label={`Edit ${tx.title}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(tx.id)}
                            className="p-1.5 text-[#A4887E] hover:text-[#A84432] hover:bg-[#FBF0ED] rounded-md transition-colors cursor-pointer"
                            aria-label={`Delete ${tx.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
