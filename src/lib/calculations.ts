import { Expense, HouseholdMember, MemberBalance, SimplifiedDebt, MonthlySummaryData } from '../types';

/**
 * Formats a number to Indian Rupee (INR) currency display without unnecessary decimals for integers
 */
export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return '₹' + rounded.toLocaleString('en-IN');
}

/**
 * Returns today's date formatted as YYYY-MM-DD in local time
 */
export function getTodayDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns yesterday's date formatted as YYYY-MM-DD in local time
 */
export function getYesterdayDateKey(): string {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns month key (YYYY-MM) from expenseDate (YYYY-MM-DD) or fallback
 */
export function getMonthKeyFromDate(dateStr?: string, fallbackTimestamp?: number): string {
  if (dateStr && dateStr.length >= 7) {
    return dateStr.substring(0, 7);
  }
  if (fallbackTimestamp) {
    const d = new Date(fallbackTimestamp);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }
  return getCurrentMonthKey();
}

/**
 * Formats expense date (YYYY-MM-DD or timestamp) to a clean, user-friendly badge like "15 Aug", "Today", or "Yesterday"
 */
export function formatExpenseDateDisplay(expenseDate?: string, createdAtTimestamp?: number): string {
  if (expenseDate && expenseDate.includes('-')) {
    const parts = expenseDate.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const expDate = new Date(year, month, day);

      const now = new Date();
      const isToday = 
        expDate.getDate() === now.getDate() &&
        expDate.getMonth() === now.getMonth() &&
        expDate.getFullYear() === now.getFullYear();

      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const isYesterday = 
        expDate.getDate() === yesterday.getDate() &&
        expDate.getMonth() === yesterday.getMonth() &&
        expDate.getFullYear() === yesterday.getFullYear();

      if (isToday) return 'Today';
      if (isYesterday) return 'Yesterday';

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${day} ${monthNames[month]}`;
    }
  }

  // Fallback to createdAt timestamp
  if (createdAtTimestamp) {
    const date = new Date(createdAtTimestamp);
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${date.getDate()} ${monthNames[date.getMonth()]}`;
  }

  return 'Today';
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

export interface SingleExpenseBreakdown {
  totalAmount: number;
  payerUid: string;
  payerName: string;
  payerCurrentPayment: number;
  contributionsList: { uid: string; name: string; amount: number }[];
  totalAlreadyContributed: number;
  participantsBreakdown: {
    uid: string;
    name: string;
    share: number;
    paidTotal: number;
    alreadyContributed: number;
    currentPayment: number;
    net: number; // positive = receives, negative = owes
    reason: string;
  }[];
}

/**
 * Calculates complete breakdown of a single expense including contributions and shares
 */
export function calculateSingleExpenseBreakdown(
  expense: {
    amount: number;
    paidBy: string;
    paidByName?: string;
    participants: string[];
    participantShares?: Record<string, number>;
    contributions?: Record<string, number>;
    payerAmount?: number;
    splitType?: string;
  },
  members: HouseholdMember[]
): SingleExpenseBreakdown {
  const totalAmount = Number(expense.amount) || 0;
  const contributions = expense.contributions || {};
  
  // Calculate total already contributed
  let totalAlreadyContributed = 0;
  const contributionsList: { uid: string; name: string; amount: number }[] = [];

  for (const [cUid, cAmt] of Object.entries(contributions)) {
    const numAmt = Number(cAmt) || 0;
    if (numAmt > 0) {
      totalAlreadyContributed += numAmt;
      const mObj = members.find(m => m.uid === cUid);
      contributionsList.push({
        uid: cUid,
        name: mObj?.name || 'Roommate',
        amount: numAmt,
      });
    }
  }

  // Calculate current payment made by payer
  const payerCurrentPayment = expense.payerAmount !== undefined
    ? Number(expense.payerAmount)
    : Math.max(0, totalAmount - totalAlreadyContributed);

  const payerMember = members.find(m => m.uid === expense.paidBy);
  const payerName = expense.paidByName || payerMember?.name || 'Roommate';

  // Calculate shares
  const participants = expense.participants || [];
  const participantShares = expense.participantShares || {};
  const equalShare = participants.length > 0 ? Math.round((totalAmount / participants.length) * 100) / 100 : 0;

  // Build combined list of all involved members (participants + payer + contributors)
  const allInvolvedUids = new Set<string>();
  participants.forEach(p => allInvolvedUids.add(p));
  if (expense.paidBy) allInvolvedUids.add(expense.paidBy);
  Object.keys(contributions).forEach(c => allInvolvedUids.add(c));

  const participantsBreakdown = Array.from(allInvolvedUids).map(uid => {
    const mObj = members.find(m => m.uid === uid);
    const name = mObj?.name || (uid === expense.paidBy ? payerName : 'Roommate');
    
    // Share calculation
    let share = 0;
    if (participants.includes(uid)) {
      if (participantShares[uid] !== undefined) {
        share = Number(participantShares[uid]) || 0;
      } else {
        share = equalShare;
      }
    }

    const alreadyContributed = Number(contributions[uid]) || 0;
    const currentPayment = uid === expense.paidBy ? payerCurrentPayment : 0;
    const paidTotal = currentPayment + alreadyContributed;
    const net = Math.round((paidTotal - share) * 100) / 100;

    let reason = '';
    if (net === 0) {
      reason = 'Fully settled for this expense';
    } else if (net < 0) {
      const owesAmt = Math.abs(net);
      if (alreadyContributed > 0) {
        reason = `Share is ${formatINR(share)}, already contributed ${formatINR(alreadyContributed)} → Still owes ${formatINR(owesAmt)}`;
      } else {
        reason = `Share is ${formatINR(share)} → Owes ${formatINR(owesAmt)}`;
      }
    } else {
      if (alreadyContributed > 0 && currentPayment > 0) {
        reason = `Paid ${formatINR(currentPayment)} + contributed ${formatINR(alreadyContributed)} (Share: ${formatINR(share)}) → Receives ${formatINR(net)}`;
      } else if (currentPayment > 0) {
        reason = `Paid ${formatINR(currentPayment)} (Share: ${formatINR(share)}) → Receives ${formatINR(net)}`;
      } else {
        reason = `Contributed ${formatINR(alreadyContributed)} (Share: ${formatINR(share)}) → Receives ${formatINR(net)}`;
      }
    }

    return {
      uid,
      name,
      share,
      paidTotal,
      alreadyContributed,
      currentPayment,
      net,
      reason,
    };
  });

  return {
    totalAmount,
    payerUid: expense.paidBy,
    payerName,
    payerCurrentPayment,
    contributionsList,
    totalAlreadyContributed,
    participantsBreakdown,
  };
}

/**
 * Calculates member balances and simplified minimum transactions (Debt Simplification)
 * Uses expenseDate month (with fallback to month field or createdAt),
 * supports multiple contributors per expense, and strictly respects isPrivate rules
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
    const expMonth = e.month || getMonthKeyFromDate(e.expenseDate, e.createdAt);
    if (expMonth !== targetMonth) return false;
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

    // Process Payments: Current payment by primary payer + any contributions by other members
    const contributions = exp.contributions || {};
    let totalContributed = 0;
    
    // 1. Process all contributed amounts
    for (const [contribUid, contribAmt] of Object.entries(contributions)) {
      const numAmt = Number(contribAmt) || 0;
      if (numAmt > 0) {
        totalContributed += numAmt;
        if (!memberMap[contribUid]) {
          const mObj = members.find(m => m.uid === contribUid);
          memberMap[contribUid] = { name: mObj?.name || 'Member', paid: 0, share: 0 };
        }
        memberMap[contribUid].paid += numAmt;
        if (contribUid === currentUserUid) {
          mySpending += numAmt;
        }
      }
    }

    // 2. Process primary payer's payment (Total amount - sum(contributions))
    const payerPayment = exp.payerAmount !== undefined 
      ? Number(exp.payerAmount)
      : Math.max(0, exp.amount - totalContributed);

    if (!memberMap[exp.paidBy]) {
      memberMap[exp.paidBy] = { name: exp.paidByName || 'Member', paid: 0, share: 0 };
    }
    memberMap[exp.paidBy].paid += payerPayment;

    if (exp.paidBy === currentUserUid) {
      mySpending += payerPayment;
    }

    // 3. Process participant shares
    if (exp.participantShares && Object.keys(exp.participantShares).length > 0) {
      for (const [pUid, shareAmt] of Object.entries(exp.participantShares)) {
        const numShare = Number(shareAmt) || 0;
        if (!memberMap[pUid]) {
          const mObj = members.find(m => m.uid === pUid);
          memberMap[pUid] = { name: mObj?.name || 'Member', paid: 0, share: 0 };
        }
        memberMap[pUid].share += numShare;
        if (pUid === currentUserUid) {
          myShare += numShare;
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
    paid: Math.round(data.paid * 100) / 100,
    share: Math.round(data.share * 100) / 100,
    net: Math.round((data.paid - data.share) * 100) / 100,
  }));

  const myNet = Math.round(((memberMap[currentUserUid]?.paid || 0) - (memberMap[currentUserUid]?.share || 0)) * 100) / 100;

  // Simplified Debt Algorithm
  // Creditors (net > 0) and Debtors (net < 0)
  const creditors: { uid: string; name: string; amount: number }[] = [];
  const debtors: { uid: string; name: string; amount: number }[] = [];

  for (const mb of memberBalances) {
    const net = mb.net;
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

