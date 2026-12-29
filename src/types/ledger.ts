import type { Timestamp } from 'firebase/firestore';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'INR';

export type TransactionType = 'income' | 'expense';

export type IncomeCategory =
  | 'counter_sales'
  | 'custom_cakes'
  | 'catering'
  | 'wholesale'
  | 'coffee_drinks'
  | 'subscriptions'
  | 'other_income';

export type ExpenseCategory =
  | 'ingredients'
  | 'dairy_eggs'
  | 'packaging'
  | 'wages'
  | 'rent_utilities'
  | 'equipment'
  | 'marketing'
  | 'delivery'
  | 'other_expense';

export type CategoryId = IncomeCategory | ExpenseCategory;

export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'check' | 'other';

export type SettlementStatus = 'paid' | 'pending';

export type PeriodFilter = 'this_month' | 'last_30_days' | 'this_quarter' | 'all_time';

export type NavSection = 'overview' | 'transactions' | 'categories' | 'reports' | 'settings';

export interface UserProfile {
  uid: string;
  displayName: string;
  bakeryName: string;
  currency: CurrencyCode;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TransactionRecord {
  id: string;
  ownerId: string;
  type: TransactionType;
  title: string;
  amount: number;
  category: CategoryId;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  status: SettlementStatus;
  counterparty: string;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TransactionInput {
  type: TransactionType;
  title: string;
  amount: number;
  category: CategoryId;
  date: string;
  paymentMethod: PaymentMethod;
  status: SettlementStatus;
  counterparty: string;
  notes: string;
}

export interface CategoryBudgetRecord {
  id: ExpenseCategory;
  ownerId: string;
  category: ExpenseCategory;
  monthlyLimit: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'INR', label: 'Indian Rupee (INR)', symbol: '₹' },
  { code: 'USD', label: 'US Dollar (USD)', symbol: '$' },
  { code: 'EUR', label: 'Euro (EUR)', symbol: '€' },
  { code: 'GBP', label: 'British Pound (GBP)', symbol: '£' },
  { code: 'CAD', label: 'Canadian Dollar (CAD)', symbol: 'CA$' },
  { code: 'AUD', label: 'Australian Dollar (AUD)', symbol: 'A$' },
];

export const INCOME_CATEGORIES: { id: IncomeCategory; label: string; description: string }[] = [
  { id: 'counter_sales', label: 'Counter Sales', description: 'Daily breads, viennoiserie, and walk-in pastries' },
  { id: 'custom_cakes', label: 'Custom Cakes', description: 'Wedding, birthday, and celebration pre-orders' },
  { id: 'catering', label: 'Catering & Events', description: 'Corporate breakfasts, pastry platters, and events' },
  { id: 'wholesale', label: 'Wholesale', description: 'Recurring loaf deliveries to cafés and grocers' },
  { id: 'coffee_drinks', label: 'Coffee & Drinks', description: 'Espresso bar, teas, and seasonal beverages' },
  { id: 'subscriptions', label: 'Bread Subscriptions', description: 'Weekly community sourdough share boxes' },
  { id: 'other_income', label: 'Other Income', description: 'Baking classes, gift cards, and merchandise' },
];

export const EXPENSE_CATEGORIES: { id: ExpenseCategory; label: string; description: string; defaultBudget: number }[] = [
  { id: 'ingredients', label: 'Ingredients & Flour', description: 'Wheat, rye, yeast, sugar, chocolate, and spices', defaultBudget: 45000 },
  { id: 'dairy_eggs', label: 'Dairy & Eggs', description: 'Cultured butter, cream, milk, and farm eggs', defaultBudget: 24000 },
  { id: 'packaging', label: 'Packaging & Boxes', description: 'Kraft bags, cake boxes, parchment, and stickers', defaultBudget: 9000 },
  { id: 'wages', label: 'Staff & Wages', description: 'Bakers, front-of-house shifts, and payroll', defaultBudget: 65000 },
  { id: 'rent_utilities', label: 'Rent & Utilities', description: 'Lease, oven electricity, gas, and water', defaultBudget: 40000 },
  { id: 'equipment', label: 'Equipment & Maintenance', description: 'Mixer service, deck oven upkeep, and pans', defaultBudget: 12000 },
  { id: 'marketing', label: 'Marketing & Signage', description: 'Menu printing, tasting events, and local ads', defaultBudget: 6000 },
  { id: 'delivery', label: 'Delivery & Fuel', description: 'Wholesale van fuel, couriers, and parking', defaultBudget: 7500 },
  { id: 'other_expense', label: 'Other Expense', description: 'Cleaning supplies, permits, and software', defaultBudget: 8000 },
];

export const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'card', label: 'Card' },
  { id: 'cash', label: 'Cash' },
  { id: 'bank_transfer', label: 'Bank Transfer' },
  { id: 'check', label: 'Check' },
  { id: 'other', label: 'Other' },
];

export const CATEGORY_LABELS: Record<CategoryId, string> = Object.fromEntries([
  ...INCOME_CATEGORIES.map((c) => [c.id, c.label]),
  ...EXPENSE_CATEGORIES.map((c) => [c.id, c.label]),
]) as Record<CategoryId, string>;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = Object.fromEntries(
  PAYMENT_METHODS.map((m) => [m.id, m.label])
) as Record<PaymentMethod, string>;

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 80,
  BAKERY_NAME_MIN: 1,
  BAKERY_NAME_MAX: 80,
  TITLE_MIN: 1,
  TITLE_MAX: 120,
  COUNTERPARTY_MAX: 100,
  NOTES_MAX: 500,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  AMOUNT_MIN: 0.01,
  AMOUNT_MAX: 10000000,
} as const;
