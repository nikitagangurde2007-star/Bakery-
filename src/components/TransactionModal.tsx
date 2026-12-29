import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  LIMITS,
  PAYMENT_METHODS,
  type CategoryId,
  type CurrencyCode,
  type PaymentMethod,
  type SettlementStatus,
  type TransactionInput,
  type TransactionRecord,
  type TransactionType,
} from '../types/ledger';
import { todayISO, validateTransactionInput } from '../lib/format';

interface TransactionModalProps {
  open: boolean;
  initialType?: TransactionType;
  editingTransaction: TransactionRecord | null;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (input: TransactionInput, editingId?: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function TransactionModal({
  open,
  initialType = 'income',
  editingTransaction,
  currency,
  onClose,
  onSave,
  onDelete,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<CategoryId>(
    initialType === 'income' ? 'counter_sales' : 'ingredients'
  );
  const [date, setDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [status, setStatus] = useState<SettlementStatus>('paid');
  const [counterparty, setCounterparty] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (editingTransaction) {
      setType(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmount(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setDate(editingTransaction.date);
      setPaymentMethod(editingTransaction.paymentMethod);
      setStatus(editingTransaction.status);
      setCounterparty(editingTransaction.counterparty || '');
      setNotes(editingTransaction.notes || '');
    } else {
      setType(initialType);
      setTitle('');
      setAmount('');
      setCategory(initialType === 'income' ? 'counter_sales' : 'ingredients');
      setDate(todayISO());
      setPaymentMethod('card');
      setStatus('paid');
      setCounterparty('');
      setNotes('');
    }
  }, [open, editingTransaction, initialType]);

  if (!open) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const list = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!list.some((c) => c.id === category)) {
      setCategory(list[0].id);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const numericAmount = Number(amount);
    const input: TransactionInput = {
      type,
      title,
      amount: numericAmount,
      category,
      date,
      paymentMethod,
      status,
      counterparty,
      notes,
    };
    const validationError = validateTransactionInput(input);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSubmitting(true);
    try {
      await onSave(input, editingTransaction?.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingTransaction || !onDelete) return;
    setSubmitting(true);
    setError(null);
    try {
      await onDelete(editingTransaction.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete entry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B2621]/35 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-modal-title"
    >
      <div className="w-full max-w-lg bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl shadow-lg max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D8D0]">
          <h2 id="transaction-modal-title" className="font-display text-lg font-semibold text-[#3B2621]">
            {editingTransaction ? 'Edit ledger entry' : 'Add ledger entry'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#8C6F65] hover:text-[#3B2621] hover:bg-[#F5EBE5] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Segmented Income / Expense Toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5EBE5] rounded-lg">
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                type === 'income'
                  ? 'bg-[#FFFDFB] text-[#3F6E52] shadow-sm'
                  : 'text-[#6E544C] hover:text-[#3B2621]'
              }`}
            >
              Income
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                type === 'expense'
                  ? 'bg-[#FFFDFB] text-[#A84432] shadow-sm'
                  : 'text-[#6E544C] hover:text-[#3B2621]'
              }`}
            >
              Expense
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-amount" className="block text-xs font-medium text-[#6E544C] mb-1.5">
                Amount ({currency === 'INR' ? '₹ INR' : currency})
              </label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                max={LIMITS.AMOUNT_MAX}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
              />
            </div>

            <div>
              <label htmlFor="tx-date" className="block text-xs font-medium text-[#6E544C] mb-1.5">
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tx-title" className="block text-xs font-medium text-[#6E544C] mb-1.5">
              Description
            </label>
            <input
              id="tx-title"
              type="text"
              required
              maxLength={LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'income'
                  ? 'e.g. Saturday counter sales & pastries'
                  : 'e.g. Organic bread flour (10 sacks)'
              }
              className="w-full px-3 py-2 text-sm text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-category" className="block text-xs font-medium text-[#6E544C] mb-1.5">
                Category
              </label>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className="w-full px-3 py-2 text-sm text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tx-payment" className="block text-xs font-medium text-[#6E544C] mb-1.5">
                Payment method
              </label>
              <select
                id="tx-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 text-sm text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-counterparty" className="block text-xs font-medium text-[#6E544C] mb-1.5">
                {type === 'income' ? 'Customer (optional)' : 'Vendor / supplier (optional)'}
              </label>
              <input
                id="tx-counterparty"
                type="text"
                maxLength={LIMITS.COUNTERPARTY_MAX}
                value={counterparty}
                onChange={(e) => setCounterparty(e.target.value)}
                placeholder={type === 'income' ? 'e.g. Harbor Coffee Co.' : 'e.g. Valley Grain Mill'}
                className="w-full px-3 py-2 text-sm text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
              />
            </div>

            <div>
              <label htmlFor="tx-status" className="block text-xs font-medium text-[#6E544C] mb-1.5">
                Status
              </label>
              <select
                id="tx-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as SettlementStatus)}
                className="w-full px-3 py-2 text-sm text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
              >
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tx-notes" className="block text-xs font-medium text-[#6E544C] mb-1.5">
              Notes / invoice reference (optional)
            </label>
            <textarea
              id="tx-notes"
              rows={2}
              maxLength={LIMITS.NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional batch details, invoice number, or memo"
              className="w-full px-3 py-2 text-sm text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A] resize-none"
            />
          </div>

          {error && (
            <div className="border border-[#E6B8AD] bg-[#FBF0ED] rounded-lg px-3.5 py-2.5 text-xs text-[#8F3727]">
              {error}
            </div>
          )}

          <div className="pt-2 border-t border-[#E8D8D0] flex items-center justify-between gap-3">
            <div>
              {editingTransaction && onDelete && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#A84432] hover:bg-[#FBF0ED] rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
              {editingTransaction && onDelete && confirmDelete && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={submitting}
                    className="px-3 py-2 text-xs font-medium text-[#FFFDFB] bg-[#A84432] hover:bg-[#8F3727] rounded-lg transition-colors cursor-pointer"
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-2 text-xs font-medium text-[#6E544C] hover:text-[#3B2621] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium text-[#6E544C] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg hover:bg-[#F5EBE5] transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-sm font-medium text-[#FFFDFB] bg-[#A6523A] rounded-lg hover:bg-[#8E432E] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {submitting ? 'Saving...' : editingTransaction ? 'Save changes' : 'Add entry'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
