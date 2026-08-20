import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';
import { formatINR, formatMonthName } from '../lib/calculations';
import { 
  Plus, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Receipt, 
  ChevronRight, 
  Wallet, 
  Users, 
  CheckCircle,
  Clock,
  Sparkles,
  Calendar
} from 'lucide-react';
import { ExpenseCard } from '../components/ExpenseCard';
import { Expense } from '../types';

interface HomeScreenProps {
  onOpenAdd: () => void;
  onSelectExpense: (exp: Expense) => void;
  onNavigateTab: (tab: 'home' | 'expenses' | 'settlement' | 'more') => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onOpenAdd,
  onSelectExpense,
  onNavigateTab,
}) => {
  const { user, profile, activeHousehold, members, isOffline } = useAuth();
  const { expenses, currentMonth, summary, setCurrentMonth, availableMonths } = useExpenses();

  // Filter 5 most recent expenses visible to current user
  const recentExpenses = expenses.slice(0, 5);

  const isOwed = summary.myNet > 0.5;
  const owes = summary.myNet < -0.5;
  const isSettled = Math.abs(summary.myNet) <= 0.5;

  return (
    <div className="pb-28 max-w-lg mx-auto px-4 pt-5 space-y-5">
      {/* Top App Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight font-display">
              {activeHousehold?.name || 'Flat Group'}
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            {formatMonthName(currentMonth)} • {members.length} Roommates
          </p>
        </div>

        {/* Month Picker / Switcher */}
        <div className="relative">
          <select
            value={currentMonth}
            onChange={(e) => setCurrentMonth(e.target.value)}
            className="appearance-none text-xs font-semibold text-slate-700 bg-white border border-slate-200/90 rounded-xl pl-3 pr-8 py-2 shadow-xs hover:border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer transition-all"
          >
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthName(m)}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400">
            <Calendar className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* Main Financial Balance Hero Card */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 text-white rounded-3xl p-5.5 shadow-xl shadow-slate-900/10 border border-slate-800/80 relative overflow-hidden">
        {/* Subtle background glows */}
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -top-10 w-36 h-36 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1.5 relative z-10">
          <span className="tracking-wide uppercase text-[10px] font-bold text-slate-400">Your Net Balance</span>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-slate-200 text-[11px] font-semibold backdrop-blur-xs">
            {formatMonthName(currentMonth).split(' ')[0]}
          </span>
        </div>

        {/* Big Balance */}
        <div className="flex flex-col mb-4 relative z-10">
          <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white font-display">
            {isSettled
              ? 'All Settled'
              : `${isOwed ? '+' : '-'}${formatINR(Math.abs(summary.myNet))}`}
          </div>
          <span className="text-xs font-medium text-slate-300 mt-1">
            {isSettled
              ? 'No balances pending for this month'
              : isOwed
              ? 'you will receive from roommates'
              : 'you owe to flatmates'}
          </span>
        </div>

        {/* 3-Column Breakdown */}
        <div className="grid grid-cols-3 gap-2 pt-3.5 border-t border-white/10 text-center relative z-10">
          <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-2.5 border border-white/5">
            <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
              Total Flat
            </span>
            <span className="text-xs font-bold text-white mt-0.5 block truncate">
              {formatINR(summary.totalHouseholdSpending)}
            </span>
          </div>

          <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-2.5 border border-white/5">
            <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
              You Paid
            </span>
            <span className="text-xs font-bold text-emerald-400 mt-0.5 block truncate">
              {formatINR(summary.mySpending)}
            </span>
          </div>

          <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-2.5 border border-white/5">
            <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
              Your Share
            </span>
            <span className="text-xs font-bold text-amber-300 mt-0.5 block truncate">
              {formatINR(summary.myShare)}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Action Navigation Grid */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onOpenAdd}
          className="p-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.99] text-white rounded-2xl font-bold text-xs shadow-md shadow-emerald-600/20 flex items-center justify-between transition-all duration-200"
        >
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <span className="font-display text-sm tracking-tight">Add Expense</span>
          </div>
          <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-md font-semibold">Quick</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('settlement')}
          className="p-4 bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-800 rounded-2xl font-bold text-xs shadow-xs hover:shadow-sm active:scale-[0.99] flex items-center justify-between transition-all duration-200"
        >
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="font-display text-sm tracking-tight text-slate-800">Settlements</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>
      </div>

      {/* Roommates Net Summary Section */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Roommates This Month
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('settlement')}
            className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700"
          >
            View Details
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {summary.memberBalances.map((mb) => {
            const isMe = mb.uid === user?.uid;
            return (
              <div
                key={mb.uid}
                className={`p-3.5 rounded-2xl border text-xs transition-all duration-200 ${
                  isMe
                    ? 'bg-emerald-50/70 border-emerald-200/90 shadow-xs'
                    : 'bg-white border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 truncate mb-1.5">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                    isMe ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 border border-slate-200'
                  }`}>
                    {mb.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-bold text-slate-900 truncate">
                    {mb.name} {isMe ? '(You)' : ''}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">Paid: {formatINR(mb.paid)}</div>
                <div
                  className={`text-xs font-black mt-1 ${
                    mb.net > 0.5
                      ? 'text-emerald-600'
                      : mb.net < -0.5
                      ? 'text-rose-600'
                      : 'text-slate-500'
                  }`}
                >
                  {mb.net > 0.5
                    ? `+${formatINR(mb.net)}`
                    : mb.net < -0.5
                    ? `-${formatINR(Math.abs(mb.net))}`
                    : 'Settled'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Expenses List */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Recent Expenses
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('expenses')}
            className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700"
          >
            See All ({expenses.length})
          </button>
        </div>

        {recentExpenses.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-3 border border-slate-100">
              <Receipt className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-slate-800">No expenses recorded yet</p>
            <p className="text-[11px] text-slate-400 mt-1 mb-4 max-w-xs mx-auto">
              Tap below to record your first grocery, rent, or WiFi expense for {formatMonthName(currentMonth)}.
            </p>
            <button
              type="button"
              onClick={onOpenAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Expense
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {recentExpenses.map((exp) => (
              <ExpenseCard
                key={exp.expenseId}
                expense={exp}
                currentUserId={user?.uid || ''}
                onClick={() => onSelectExpense(exp)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
