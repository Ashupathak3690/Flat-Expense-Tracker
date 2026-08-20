import { Expense, HouseholdMember, MemberBalance, SimplifiedDebt, MonthlySummaryData } from '../types';

/**
 * Formats a number to Indian Rupee (INR) currency display without unnecessary decimals for integers
 */
export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return '₹' + rounded.toLocaleString('en-IN');
}

/**
 * Formats full timestamp or epoch to friendly format
 */
export function formatFriendlyDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  
  const isToday = 
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = 
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  const timeStr = date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

  if (isToday) {
    return `Today • ${timeStr}`;
  }
  if (isYesterday) {
    return `Yesterday • ${timeStr}`;
  }

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${date.getDate()} ${monthNames[date.getMonth()]} • ${timeStr}`;
}

export function formatMonthName(yearMonth: string): string {
  if (!yearMonth || !yearMonth.includes('-')) {
    const now = new Date();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${now.toLocaleString('en-US', { month: 'long' })} ${now.getFullYear()}`;
  }
  const [year, month] = yearMonth.split('-');
  const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
  return date.toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Calculates member balances and simplified minimum transactions (Debt Simplification)
 * Ignores soft-deleted expenses and strictly respects isPrivate rules
 */
export function calculateMonthBalancesAndSettlements(
  expenses: Expense[],
  members: HouseholdMember[],
  currentUserUid: string,
  targetMonth: string
): MonthlySummaryData {
  // Filter active expenses for this month that are not deleted
  const monthExpenses = expenses.filter(e => {
    if (e.deletedAt) return false;
    if (e.month !== targetMonth) return false;
    return true;
  });

  // Map to hold paid and share per user
  const memberMap: Record<string, { name: string; paid: number; share: number }> = {};
  
  // Initialize with known members
  members.forEach(m => {
    memberMap[m.uid] = { name: m.name, paid: 0, share: 0 };
  });

  let totalHouseholdSpending = 0;
  let mySpending = 0;
  let myShare = 0;
  const categoryTotals: Record<string, number> = {};

  for (const exp of monthExpenses) {
    // If it's a private expense:
    // IMPORTANT RULE: Private expenses DO NOT count toward shared household spending and do not affect settlement!
    if (exp.isPrivate) {
      if (exp.createdBy === currentUserUid) {
        mySpending += exp.amount;
      }
      continue;
    }

    // Shared expense:
    totalHouseholdSpending += exp.amount;
    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;

    if (!memberMap[exp.paidBy]) {
      memberMap[exp.paidBy] = { name: exp.paidByName || 'Member', paid: 0, share: 0 };
    }
    memberMap[exp.paidBy].paid += exp.amount;

    if (exp.paidBy === currentUserUid) {
      mySpending += exp.amount;
    }

    // Process participant shares
    if (exp.participantShares && Object.keys(exp.participantShares).length > 0) {
      for (const [pUid, shareAmt] of Object.entries(exp.participantShares)) {
        if (!memberMap[pUid]) {
          const mObj = members.find(m => m.uid === pUid);
          memberMap[pUid] = { name: mObj?.name || 'Member', paid: 0, share: 0 };
        }
        memberMap[pUid].share += shareAmt;
        if (pUid === currentUserUid) {
          myShare += shareAmt;
        }
      }
    } else if (exp.participants && exp.participants.length > 0) {
      // Fallback equal split
      const equalShare = exp.amount / exp.participants.length;
      for (const pUid of exp.participants) {
        if (!memberMap[pUid]) {
          const mObj = members.find(m => m.uid === pUid);
          memberMap[pUid] = { name: mObj?.name || 'Member', paid: 0, share: 0 };
        }
        memberMap[pUid].share += equalShare;
        if (pUid === currentUserUid) {
          myShare += equalShare;
        }
      }
    }
  }

  // Calculate Net Balances
  const memberBalances: MemberBalance[] = Object.entries(memberMap).map(([uid, data]) => ({
    uid,
    name: data.name,
    paid: data.paid,
    share: data.share,
    net: data.paid - data.share,
  }));

  const myNet = (memberMap[currentUserUid]?.paid || 0) - (memberMap[currentUserUid]?.share || 0);

  // Simplified Debt Algorithm
  // Creditors (net > 0) and Debtors (net < 0)
  const creditors: { uid: string; name: string; amount: number }[] = [];
  const debtors: { uid: string; name: string; amount: number }[] = [];

  for (const mb of memberBalances) {
    const net = Math.round(mb.net * 100) / 100;
    if (net > 0.5) {
      creditors.push({ uid: mb.uid, name: mb.name, amount: net });
    } else if (net < -0.5) {
      debtors.push({ uid: mb.uid, name: mb.name, amount: -net });
    }
  }

  // Sort descending by amount to minimize total transactions
  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const simplifiedDebts: SimplifiedDebt[] = [];
  let cIdx = 0;
  let dIdx = 0;

  while (cIdx < creditors.length && dIdx < debtors.length) {
    const creditor = creditors[cIdx];
    const debtor = debtors[dIdx];

    const settledAmount = Math.min(creditor.amount, debtor.amount);
    if (settledAmount > 0.5) {
      simplifiedDebts.push({
        fromUser: debtor.uid,
        fromUserName: debtor.name,
        toUser: creditor.uid,
        toUserName: creditor.name,
        amount: Math.round(settledAmount),
      });
    }

    creditor.amount -= settledAmount;
    debtor.amount -= settledAmount;

    if (creditor.amount < 0.5) cIdx++;
    if (debtor.amount < 0.5) dIdx++;
  }

  return {
    month: targetMonth,
    totalHouseholdSpending,
    mySpending,
    myShare,
    myNet,
    categoryTotals,
    memberBalances,
    simplifiedDebts,
    expenseCount: monthExpenses.length,
  };
}
