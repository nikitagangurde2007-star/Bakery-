import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { buildSampleTransactions, sanitizeTransactionInput, validateTransactionInput } from './format';
import {
  LIMITS,
  type CategoryBudgetRecord,
  type CurrencyCode,
  type ExpenseCategory,
  type SettlementStatus,
  type TransactionInput,
  type TransactionRecord,
  type UserProfile,
} from '../types/ledger';

export async function ensureUserProfile(
  uid: string,
  fallbackDisplayName: string
): Promise<UserProfile> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const cleanName = (fallbackDisplayName || 'Baker').trim().slice(0, LIMITS.DISPLAY_NAME_MAX) || 'Baker';
    const profile: UserProfile = {
      uid,
      displayName: cleanName,
      bakeryName: `${cleanName.split(' ')[0]}'s Bakery`.slice(0, LIMITS.BAKERY_NAME_MAX),
      currency: 'INR',
    };
    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: { displayName: string; bakeryName: string; currency: CurrencyCode }
): Promise<void> {
  const path = `users/${uid}`;
  const displayName = updates.displayName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX);
  const bakeryName = updates.bakeryName.trim().slice(0, LIMITS.BAKERY_NAME_MAX);
  if (!displayName || !bakeryName) {
    throw new Error('Bakery name and display name are required.');
  }
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName,
      bakeryName,
      currency: updates.currency,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeTransactions(
  uid: string,
  onData: (items: TransactionRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/transactions`;
  const q = query(
    collection(db, 'users', uid, 'transactions'),
    where('ownerId', '==', uid),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const records: TransactionRecord[] = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<TransactionRecord, 'id'>),
        id: d.id,
      }));
      records.sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        const aTime = a.createdAt?.toMillis?.() ?? 0;
        const bTime = b.createdAt?.toMillis?.() ?? 0;
        return bTime - aTime;
      });
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeCategoryBudgets(
  uid: string,
  onData: (items: CategoryBudgetRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/categoryBudgets`;
  const q = query(
    collection(db, 'users', uid, 'categoryBudgets'),
    where('ownerId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const records: CategoryBudgetRecord[] = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<CategoryBudgetRecord, 'id'>),
        id: d.id as ExpenseCategory,
      }));
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createTransaction(uid: string, rawInput: TransactionInput): Promise<void> {
  const validationError = validateTransactionInput(rawInput);
  if (validationError) throw new Error(validationError);
  const input = sanitizeTransactionInput(rawInput);
  const colRef = collection(db, 'users', uid, 'transactions');
  const docRef = doc(colRef);
  const path = `users/${uid}/transactions/${docRef.id}`;
  try {
    await setDoc(docRef, {
      ownerId: uid,
      ...input,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTransaction(
  uid: string,
  transactionId: string,
  rawInput: TransactionInput
): Promise<void> {
  const validationError = validateTransactionInput(rawInput);
  if (validationError) throw new Error(validationError);
  const input = sanitizeTransactionInput(rawInput);
  const path = `users/${uid}/transactions/${transactionId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'transactions', transactionId), {
      ...input,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleTransactionStatus(
  uid: string,
  transactionId: string,
  nextStatus: SettlementStatus
): Promise<void> {
  const path = `users/${uid}/transactions/${transactionId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'transactions', transactionId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTransaction(uid: string, transactionId: string): Promise<void> {
  const path = `users/${uid}/transactions/${transactionId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'transactions', transactionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCategoryBudget(
  uid: string,
  category: ExpenseCategory,
  monthlyLimit: number,
  exists: boolean
): Promise<void> {
  if (!Number.isFinite(monthlyLimit) || monthlyLimit <= 0 || monthlyLimit > LIMITS.AMOUNT_MAX) {
    throw new Error(`Budget must be a positive number up to ${LIMITS.AMOUNT_MAX.toLocaleString()}.`);
  }
  const cleanLimit = Math.round(monthlyLimit * 100) / 100;
  const path = `users/${uid}/categoryBudgets/${category}`;
  const ref = doc(db, 'users', uid, 'categoryBudgets', category);
  try {
    if (exists) {
      await updateDoc(ref, {
        monthlyLimit: cleanLimit,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        category,
        monthlyLimit: cleanLimit,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function seedSampleBakeryTransactions(uid: string): Promise<void> {
  const samples = buildSampleTransactions(); // 10 docs max
  const path = `users/${uid}/transactions`;
  try {
    const batch = writeBatch(db);
    samples.forEach((entry) => {
      const ref = doc(collection(db, 'users', uid, 'transactions'));
      batch.set(ref, {
        ownerId: uid,
        ...sanitizeTransactionInput(entry),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
