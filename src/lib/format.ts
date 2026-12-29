import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  LIMITS,
  PAYMENT_METHOD_LABELS,
  type CategoryId,
  type CurrencyCode,
  type ExpenseCategory,
  type PeriodFilter,
  type TransactionInput,
  type TransactionRecord,
} from '../types/ledger';

export function formatMoney(amount: number, currency: CurrencyCode, signed = false): string {
  const absVal = Math.abs(amount);
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(absVal);

  if (signed) {
    if (amount > 0) return `+${formatted}`;
    if (amount < 0) return `-${formatted}`;
    return formatted;
  }
  return amount < 0 ? `-${formatted}` : formatted;
}

export function formatCompactMoney(amount: number, currency: CurrencyCode): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    notation: Math.abs(amount) >= 100000 ? 'compact' : 'standard',
    maximumFractionDigits: Math.abs(amount) >= 100000 ? 1 : 0,
  }).format(amount);
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function offsetDateISO(daysOffset: number): string {
  const now = new Date();
  now.setDate(now.getDate() + daysOffset);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateLabel(dateStr: string): string {
  if (!LIMITS.DATE_PATTERN.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatShortDate(dateStr: string): string {
  if (!LIMITS.DATE_PATTERN.test(dateStr)) return dateStr;
  const [, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(2026, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function filterByPeriod(transactions: TransactionRecord[], period: PeriodFilter): TransactionRecord[] {
  if (period === 'all_time') return transactions;

  const now = new Date();
  const todayStr = todayISO();

  if (period === 'this_month') {
    const monthPrefix = todayStr.slice(0, 7);
    return transactions.filter((t) => t.date.startsWith(monthPrefix));
  }

  if (period === 'last_30_days') {
    const start = offsetDateISO(-30);
    return transactions.filter((t) => t.date >= start && t.date <= todayStr);
  }

  if (period === 'this_quarter') {
    const quarterStartMonth = Math.floor(now.getMonth() / 3) * 3;
    const startStr = `${now.getFullYear()}-${String(quarterStartMonth + 1).padStart(2, '0')}-01`;
    return transactions.filter((t) => t.date >= startStr && t.date <= todayStr);
  }

  return transactions;
}

export function validateTransactionInput(input: TransactionInput): string | null {
  const title = input.title.trim();
  if (title.length < LIMITS.TITLE_MIN || title.length > LIMITS.TITLE_MAX) {
    return `Title must be between ${LIMITS.TITLE_MIN} and ${LIMITS.TITLE_MAX} characters.`;
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > LIMITS.AMOUNT_MAX) {
    return `Amount must be a positive number up to ${LIMITS.AMOUNT_MAX.toLocaleString()}.`;
  }
  if (!LIMITS.DATE_PATTERN.test(input.date)) {
    return 'Please select a valid date (YYYY-MM-DD).';
  }
  const validCategories =
    input.type === 'income'
      ? INCOME_CATEGORIES.map((c) => c.id as CategoryId)
      : EXPENSE_CATEGORIES.map((c) => c.id as CategoryId);
  if (!validCategories.includes(input.category)) {
    return 'Selected category does not match the entry type.';
  }
  if (input.counterparty.trim().length > LIMITS.COUNTERPARTY_MAX) {
    return `Vendor / customer name cannot exceed ${LIMITS.COUNTERPARTY_MAX} characters.`;
  }
  if (input.notes.trim().length > LIMITS.NOTES_MAX) {
    return `Notes cannot exceed ${LIMITS.NOTES_MAX} characters.`;
  }
  return null;
}

export function sanitizeTransactionInput(input: TransactionInput): TransactionInput {
  return {
    type: input.type,
    title: input.title.trim().slice(0, LIMITS.TITLE_MAX),
    amount: Math.round(input.amount * 100) / 100,
    category: input.category,
    date: input.date.trim(),
    paymentMethod: input.paymentMethod,
    status: input.status,
    counterparty: input.counterparty.trim().slice(0, LIMITS.COUNTERPARTY_MAX),
    notes: input.notes.trim().slice(0, LIMITS.NOTES_MAX),
  };
}

export function isExpenseCategory(category: CategoryId): category is ExpenseCategory {
  return EXPENSE_CATEGORIES.some((c) => c.id === category);
}

export function exportTransactionsToCsv(
  transactions: TransactionRecord[],
  bakeryName: string
): void {
  const headers = ['Date', 'Type', 'Title', 'Category', 'Amount', 'Payment Method', 'Status', 'Vendor / Customer', 'Notes'];
  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const rows = transactions.map((t) => [
    t.date,
    t.type === 'income' ? 'Income' : 'Expense',
    t.title,
    CATEGORY_LABELS[t.category] || t.category,
    t.type === 'income' ? t.amount.toFixed(2) : (-t.amount).toFixed(2),
    PAYMENT_METHOD_LABELS[t.paymentMethod] || t.paymentMethod,
    t.status === 'paid' ? 'Paid' : 'Pending',
    t.counterparty,
    t.notes,
  ]);
  const csvContent = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = bakeryName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'bakery';
  link.href = url;
  link.setAttribute('download', `${safeName}-ledger-${todayISO()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Exactly 10 realistic bakery sample transactions in INR (compliant with <= 10 docs seeding rule)
export function buildSampleTransactions(): TransactionInput[] {
  return [
    {
      type: 'income',
      title: 'Weekend counter sales & viennoiserie',
      amount: 48500.0,
      category: 'counter_sales',
      date: offsetDateISO(-1),
      paymentMethod: 'card',
      status: 'paid',
      counterparty: 'Walk-in customers',
      notes: 'Croissants, pain au chocolat, and 64 sourdough boules sold.',
    },
    {
      type: 'income',
      title: 'Three-tier lemon elderflower wedding cake',
      amount: 18500.0,
      category: 'custom_cakes',
      date: offsetDateISO(-3),
      paymentMethod: 'bank_transfer',
      status: 'paid',
      counterparty: 'Aarav & Meera Kulkarni',
      notes: 'Final balance settled prior to Saturday morning delivery.',
    },
    {
      type: 'income',
      title: 'Weekly wholesale loaves — Harbor Coffee Co.',
      amount: 14200.0,
      category: 'wholesale',
      date: offsetDateISO(-4),
      paymentMethod: 'bank_transfer',
      status: 'pending',
      counterparty: 'Harbor Coffee Co.',
      notes: 'Invoice #1042 — net 7 terms for country loaves and brioche buns.',
    },
    {
      type: 'income',
      title: 'Morning espresso bar & cold brew sales',
      amount: 22800.0,
      category: 'coffee_drinks',
      date: offsetDateISO(-6),
      paymentMethod: 'card',
      status: 'paid',
      counterparty: 'Counter register',
      notes: 'Mon–Fri beverage revenue summary.',
    },
    {
      type: 'income',
      title: 'Office pastry catering tray (45 guests)',
      amount: 12600.0,
      category: 'catering',
      date: offsetDateISO(-9),
      paymentMethod: 'card',
      status: 'paid',
      counterparty: 'Oakwood Architecture Studio',
      notes: 'Assorted savory galettes, cardamom buns, and filter coffee totes.',
    },
    {
      type: 'expense',
      title: 'Stone-ground organic bread flour (20 sacks)',
      amount: 16400.0,
      category: 'ingredients',
      date: offsetDateISO(-2),
      paymentMethod: 'bank_transfer',
      status: 'paid',
      counterparty: 'Valley Grain Mill',
      notes: '12 sacks high-extraction wheat, 5 spelt, 3 dark rye.',
    },
    {
      type: 'expense',
      title: 'Cultured butter & free-range farm eggs',
      amount: 9850.0,
      category: 'dairy_eggs',
      date: offsetDateISO(-5),
      paymentMethod: 'card',
      status: 'paid',
      counterparty: 'Meadowbrook Creamery',
      notes: 'Lamination butter blocks (84% fat) and 15 dozen pasture eggs.',
    },
    {
      type: 'expense',
      title: 'Bakers & counter team weekly payroll',
      amount: 32000.0,
      category: 'wages',
      date: offsetDateISO(-7),
      paymentMethod: 'bank_transfer',
      status: 'paid',
      counterparty: 'Bakery staff payroll',
      notes: 'Two morning bakers and weekend front-of-house shifts.',
    },
    {
      type: 'expense',
      title: 'Bakery lease & commercial deck oven power',
      amount: 28500.0,
      category: 'rent_utilities',
      date: offsetDateISO(-11),
      paymentMethod: 'bank_transfer',
      status: 'paid',
      counterparty: 'Maple Street Properties',
      notes: 'Monthly rent allocation and gas/electricity bill.',
    },
    {
      type: 'expense',
      title: 'Stamped kraft bread bags & pastry boxes',
      amount: 4750.0,
      category: 'packaging',
      date: offsetDateISO(-13),
      paymentMethod: 'card',
      status: 'pending',
      counterparty: 'Northstar Paper Supply',
      notes: '500 windowed cake boxes and 1,000 greaseproof loaf bags.',
    },
  ];
}
