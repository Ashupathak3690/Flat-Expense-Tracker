export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
  createdAt: number;
  householdIds: string[];
  activeHouseholdId?: string;
}

export interface HouseholdMember {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
  role: 'owner' | 'member';
  joinedAt: number;
  color?: string;
}

export interface Household {
  id: string;
  name: string;
  inviteCode: string;
  createdBy: string;
  createdAt: number;
  memberCount: number;
  currency?: string;
}

export type ExpenseCategory = 
  | 'Groceries'
  | 'Food & Dining'
  | 'Electricity'
  | 'Water'
  | 'Gas'
  | 'Internet / Wi-Fi'
  | 'Rent'
  | 'Cleaning & Maid'
  | 'Household'
  | 'Transport'
  | 'Entertainment'
  | 'Other';

export type SplitType = 'equal' | 'custom';

export interface ParticipantShare {
  uid: string;
  name: string;
  amount: number;
  percentage?: number;
}

export interface Expense {
  expenseId: string;
  householdId: string;
  createdBy: string;
  paidBy: string;
  paidByName: string;
  itemName: string;
  amount: number; // Total expense amount
  payerAmount?: number; // Amount paid currently by paidBy (Total - sum(contributions))
  contributions?: Record<string, number>; // Member UID -> already contributed amount
  expenseDate?: string; // YYYY-MM-DD format (actual date of expense)
  shopName?: string; // Optional shop / merchant name
  category: ExpenseCategory;
  description?: string;
  createdAt: number;
  updatedAt: number;
  participants: string[]; // List of member UIDs
  participantShares: Record<string, number>; // UID -> amount
  splitType: SplitType;
  isPrivate: boolean;
  imageUrl?: string;
  imagePublicId?: string;
  month: string; // YYYY-MM (derived from expenseDate)
  status?: 'synced' | 'pending';
  deletedAt?: number | null;
  deletedBy?: string | null;
}

export interface SettlementRecord {
  settlementId: string;
  householdId: string;
  fromUser: string;
  fromUserName: string;
  toUser: string;
  toUserName: string;
  amount: number;
  month: string;
  status: 'pending' | 'completed';
  createdAt: number;
  settledAt?: number | null;
  notes?: string;
}

export interface SimplifiedDebt {
  fromUser: string;
  fromUserName: string;
  toUser: string;
  toUserName: string;
  amount: number;
}

export interface MemberBalance {
  uid: string;
  name: string;
  paid: number;
  share: number;
  net: number; // paid - share
}

export interface MonthlySummaryData {
  month: string;
  totalHouseholdSpending: number;
  mySpending: number;
  myShare: number;
  myNet: number;
  categoryTotals: Record<string, number>;
  memberBalances: MemberBalance[];
  simplifiedDebts: SimplifiedDebt[];
  expenseCount: number;
}
