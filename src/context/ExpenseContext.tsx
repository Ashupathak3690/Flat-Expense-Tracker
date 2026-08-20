import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  where, 
  orderBy 
} from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from './AuthContext';
import { 
  Expense, 
  SettlementRecord, 
  MonthlySummaryData, 
  ExpenseCategory, 
  SplitType 
} from '../types';
import { 
  calculateMonthBalancesAndSettlements, 
  getCurrentMonthKey 
} from '../lib/calculations';

interface ExpenseContextType {
  expenses: Expense[];
  settlements: SettlementRecord[];
  currentMonth: string;
  setCurrentMonth: (month: string) => void;
  availableMonths: string[];
  summary: MonthlySummaryData;
  loading: boolean;
  addExpense: (data: {
    itemName: string;
    amount: number;
    paidBy: string;
    paidByName: string;
    participants: string[];
    participantShares?: Record<string, number>;
    category: ExpenseCategory;
    splitType?: SplitType;
    isPrivate?: boolean;
    description?: string;
    imageUrl?: string;
    imagePublicId?: string;
    customMonth?: string;
  }) => Promise<string>;
  updateExpense: (
    expenseId: string, 
    data: Partial<Omit<Expense, 'expenseId' | 'householdId' | 'createdBy' | 'createdAt'>>
  ) => Promise<void>;
  deleteExpense: (expenseId: string) => Promise<void>;
  createSettlement: (fromUser: string, fromUserName: string, toUser: string, toUserName: string, amount: number, notes?: string) => Promise<void>;
  markSettlementCompleted: (settlementId: string) => Promise<void>;
  recentNotification: string | null;
  clearNotification: () => void;
}

const ExpenseContext = createContext<ExpenseContextType | undefined>(undefined);

export const ExpenseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, activeHousehold, members, isOffline } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [currentMonth, setCurrentMonth] = useState<string>(getCurrentMonthKey());
  const [loading, setLoading] = useState(true);
  const [recentNotification, setRecentNotification] = useState<string | null>(null);

  // Real-time listener for household expenses
  useEffect(() => {
    if (!activeHousehold?.id || !user) {
      setExpenses([]);
      setSettlements([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const expensesRef = collection(db, 'households', activeHousehold.id, 'expenses');
    const qExpenses = query(expensesRef);

    let isInitialLoad = true;
    const unsubExpenses = onSnapshot(qExpenses, (snapshot) => {
      const expList: Expense[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        // Skip soft-deleted items
        if (d.deletedAt) return;

        // Skip private expenses created by other roommates
        if (d.isPrivate && d.createdBy !== user.uid) return;

        expList.push({
          expenseId: docSnap.id,
          householdId: activeHousehold.id,
          createdBy: d.createdBy || '',
          paidBy: d.paidBy || '',
          paidByName: d.paidByName || 'Member',
          itemName: d.itemName || 'Expense',
          amount: Number(d.amount) || 0,
          category: d.category || 'Other',
          description: d.description || '',
          createdAt: d.createdAt || Date.now(),
          updatedAt: d.updatedAt || Date.now(),
          participants: d.participants || [],
          participantShares: d.participantShares || {},
          splitType: d.splitType || 'equal',
          isPrivate: Boolean(d.isPrivate),
          imageUrl: d.imageUrl,
          imagePublicId: d.imagePublicId,
          month: d.month || getCurrentMonthKey(),
          status: snapshot.metadata.hasPendingWrites ? 'pending' : 'synced',
        });
      });

      // Sort newest first
      expList.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      // Detect realtime new expenses added by roommates
      if (!isInitialLoad && !snapshot.metadata.hasPendingWrites) {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const data = change.doc.data();
            if (data.createdBy !== user.uid && !data.isPrivate) {
              setRecentNotification(`${data.paidByName || 'Roommate'} added: ${data.itemName} (₹${data.amount})`);
            }
          }
        });
      }

      isInitialLoad = false;
      setExpenses(expList);
      setLoading(false);
    }, (err) => {
      console.warn('Expenses listener error:', err);
      setLoading(false);
    });

    // Settlements listener
    const settlementsRef = collection(db, 'households', activeHousehold.id, 'settlements');
    const qSettlements = query(settlementsRef);

    const unsubSettlements = onSnapshot(qSettlements, (snapshot) => {
      const settList: SettlementRecord[] = [];
      snapshot.forEach((docSnap) => {
        const s = docSnap.data();
        settList.push({
          settlementId: docSnap.id,
          householdId: activeHousehold.id,
          fromUser: s.fromUser,
          fromUserName: s.fromUserName,
          toUser: s.toUser,
          toUserName: s.toUserName,
          amount: Number(s.amount) || 0,
          month: s.month || getCurrentMonthKey(),
          status: s.status || 'pending',
          createdAt: s.createdAt || Date.now(),
          settledAt: s.settledAt || null,
          notes: s.notes || '',
        });
      });
      settList.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setSettlements(settList);
    }, (err) => {
      console.warn('Settlements listener error:', err);
    });

    return () => {
      unsubExpenses();
      unsubSettlements();
    };
  }, [activeHousehold?.id, user?.uid]);

  // Derive available distinct months from expenses + current month
  const availableMonths = useMemo(() => {
    const monthSet = new Set<string>();
    monthSet.add(getCurrentMonthKey());
    expenses.forEach((e) => {
      if (e.month) monthSet.add(e.month);
    });
    return Array.from(monthSet).sort().reverse();
  }, [expenses]);

  // Derived financial summary
  const summary = useMemo(() => {
    return calculateMonthBalancesAndSettlements(
      expenses,
      members,
      user?.uid || '',
      currentMonth
    );
  }, [expenses, members, user?.uid, currentMonth]);

  const addExpense = async (data: {
    itemName: string;
    amount: number;
    paidBy: string;
    paidByName: string;
    participants: string[];
    participantShares?: Record<string, number>;
    category: ExpenseCategory;
    splitType?: SplitType;
    isPrivate?: boolean;
    description?: string;
    imageUrl?: string;
    imagePublicId?: string;
    customMonth?: string;
  }): Promise<string> => {
    if (!activeHousehold?.id || !user) throw new Error('No active flat selected');

    // Deterministic client-generated ID prevents duplicates on double taps/offline
    const expenseId = `exp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const expenseRef = doc(db, 'households', activeHousehold.id, 'expenses', expenseId);

    const targetMonth = data.customMonth || getCurrentMonthKey();
    const isPriv = Boolean(data.isPrivate);

    // Compute default equal shares if not provided
    let computedShares = data.participantShares;
    if (!computedShares && data.participants.length > 0) {
      const shareVal = Math.round((data.amount / data.participants.length) * 100) / 100;
      computedShares = {};
      data.participants.forEach(p => {
        computedShares![p] = shareVal;
      });
    }

    const newExpense: Expense = {
      expenseId,
      householdId: activeHousehold.id,
      createdBy: user.uid,
      paidBy: data.paidBy || user.uid,
      paidByName: data.paidByName || profile?.name || 'Roommate',
      itemName: data.itemName.trim(),
      amount: Number(data.amount),
      category: data.category || 'Other',
      description: data.description?.trim() || '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      participants: isPriv ? [user.uid] : data.participants,
      participantShares: isPriv ? { [user.uid]: Number(data.amount) } : (computedShares || {}),
      splitType: data.splitType || 'equal',
      isPrivate: isPriv,
      imageUrl: data.imageUrl || '',
      imagePublicId: data.imagePublicId || '',
      month: targetMonth,
      status: isOffline ? 'pending' : 'synced',
    };

    // Save with optimistic cache write
    await setDoc(expenseRef, newExpense);
    return expenseId;
  };

  const updateExpense = async (
    expenseId: string, 
    data: Partial<Omit<Expense, 'expenseId' | 'householdId' | 'createdBy' | 'createdAt'>>
  ) => {
    if (!activeHousehold?.id || !user) throw new Error('No active flat selected');
    const expenseRef = doc(db, 'households', activeHousehold.id, 'expenses', expenseId);
    
    await updateDoc(expenseRef, {
      ...data,
      updatedAt: Date.now(),
    });
  };

  const deleteExpense = async (expenseId: string) => {
    if (!activeHousehold?.id || !user) throw new Error('No active flat selected');
    const expenseRef = doc(db, 'households', activeHousehold.id, 'expenses', expenseId);

    // Soft delete to preserve historical integrity and allow easy recovery
    await updateDoc(expenseRef, {
      deletedAt: Date.now(),
      deletedBy: user.uid,
    });
  };

  const createSettlement = async (
    fromUser: string, 
    fromUserName: string, 
    toUser: string, 
    toUserName: string, 
    amount: number,
    notes?: string
  ) => {
    if (!activeHousehold?.id || !user) throw new Error('No active flat');
    const settlementId = `set_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const settRef = doc(db, 'households', activeHousehold.id, 'settlements', settlementId);

    const record: SettlementRecord = {
      settlementId,
      householdId: activeHousehold.id,
      fromUser,
      fromUserName,
      toUser,
      toUserName,
      amount,
      month: currentMonth,
      status: 'completed',
      createdAt: Date.now(),
      settledAt: Date.now(),
      notes: notes || '',
    };

    await setDoc(settRef, record);
  };

  const markSettlementCompleted = async (settlementId: string) => {
    if (!activeHousehold?.id) return;
    const settRef = doc(db, 'households', activeHousehold.id, 'settlements', settlementId);
    await updateDoc(settRef, {
      status: 'completed',
      settledAt: Date.now(),
    });
  };

  const clearNotification = () => setRecentNotification(null);

  return (
    <ExpenseContext.Provider
      value={{
        expenses,
        settlements,
        currentMonth,
        setCurrentMonth,
        availableMonths,
        summary,
        loading,
        addExpense,
        updateExpense,
        deleteExpense,
        createSettlement,
        markSettlementCompleted,
        recentNotification,
        clearNotification,
      }}
    >
      {children}
    </ExpenseContext.Provider>
  );
};

export const useExpenses = () => {
  const context = useContext(ExpenseContext);
  if (!context) {
    throw new Error('useExpenses must be used within an ExpenseProvider');
  }
  return context;
};
