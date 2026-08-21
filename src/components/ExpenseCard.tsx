import React from 'react';
import { Expense } from '../types';
import { formatINR, formatExpenseDateDisplay } from '../lib/calculations';
import { 
  Lock, 
  Users, 
  Receipt, 
  ChevronRight, 
  ShoppingBag, 
  Utensils, 
  Zap, 
  Droplets, 
  Flame, 
  Wifi, 
  Home, 
  Sparkles, 
  Car, 
  Film, 
  Tag,
  HandCoins,
  Store
} from 'lucide-react';

interface ExpenseCardProps {
  expense: Expense;
  currentUserId: string;
  onClick: () => void;
}

const CATEGORY_CONFIG: Record<string, { icon: React.ReactNode; bg: string; text: string }> = {
  Groceries: { icon: <ShoppingBag className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-500/10', text: 'text-emerald-700' },
  'Food & Dining': { icon: <Utensils className="w-4 h-4 text-amber-600" />, bg: 'bg-amber-500/10', text: 'text-amber-700' },
  Electricity: { icon: <Zap className="w-4 h-4 text-yellow-600" />, bg: 'bg-yellow-500/10', text: 'text-yellow-700' },
  Water: { icon: <Droplets className="w-4 h-4 text-blue-600" />, bg: 'bg-blue-500/10', text: 'text-blue-700' },
  Gas: { icon: <Flame className="w-4 h-4 text-orange-600" />, bg: 'bg-orange-500/10', text: 'text-orange-700' },
  'Internet / Wi-Fi': { icon: <Wifi className="w-4 h-4 text-cyan-600" />, bg: 'bg-cyan-500/10', text: 'text-cyan-700' },
  Rent: { icon: <Home className="w-4 h-4 text-purple-600" />, bg: 'bg-purple-500/10', text: 'text-purple-700' },
  'Cleaning & Maid': { icon: <Sparkles className="w-4 h-4 text-pink-600" />, bg: 'bg-pink-500/10', text: 'text-pink-700' },
  Household: { icon: <Home className="w-4 h-4 text-indigo-600" />, bg: 'bg-indigo-500/10', text: 'text-indigo-700' },
  Transport: { icon: <Car className="w-4 h-4 text-sky-600" />, bg: 'bg-sky-500/10', text: 'text-sky-700' },
  Entertainment: { icon: <Film className="w-4 h-4 text-rose-600" />, bg: 'bg-rose-500/10', text: 'text-rose-700' },
  Other: { icon: <Tag className="w-4 h-4 text-slate-600" />, bg: 'bg-slate-500/10', text: 'text-slate-700' },
};

export const ExpenseCard: React.FC<ExpenseCardProps> = ({ expense, currentUserId, onClick }) => {
  const isPayer = expense.paidBy === currentUserId;
  const catConfig = CATEGORY_CONFIG[expense.category] || { 
    icon: <Tag className="w-4 h-4 text-slate-600" />, 
    bg: 'bg-slate-100', 
    text: 'text-slate-700' 
  };

  const hasContributions = expense.contributions && Object.keys(expense.contributions).length > 0;

  return (
    <div
      onClick={onClick}
      className="group bg-white rounded-2xl p-3.5 border border-slate-200/80 hover:border-emerald-300/80 hover:shadow-md hover:shadow-slate-900/5 transition-all duration-200 active:scale-[0.99] cursor-pointer flex items-center justify-between gap-3"
    >
      {/* Category Icon & Info */}
      <div className="flex items-center gap-3 min-w-0">
        <div className={`w-11 h-11 rounded-xl ${catConfig.bg} border border-slate-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-200`}>
          {catConfig.icon}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="text-sm font-bold text-slate-900 truncate tracking-tight">
              {expense.itemName}
            </h4>
            {expense.isPrivate && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-indigo-50 border border-indigo-100 text-[10px] font-bold text-indigo-700">
                <Lock className="w-2.5 h-2.5" />
                Private
              </span>
            )}
            {hasContributions && !expense.isPrivate && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-100 text-[10px] font-bold text-emerald-700">
                <HandCoins className="w-2.5 h-2.5" />
                Contrib
              </span>
            )}
            {expense.imageUrl && (
              <span className="inline-flex items-center p-0.5 rounded-md bg-emerald-50 border border-emerald-100 text-emerald-600 text-[10px]" title="Receipt attached">
                <Receipt className="w-3 h-3" />
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5 truncate">
            <span className={isPayer ? 'font-medium text-emerald-700' : 'text-slate-600'}>
              {isPayer ? 'You paid' : `${expense.paidByName || 'Roommate'}`}
            </span>
            {expense.shopName && (
              <>
                <span className="text-slate-300">•</span>
                <span className="text-slate-600 font-medium truncate max-w-[100px]">
                  {expense.shopName}
                </span>
              </>
            )}
            <span className="text-slate-300">•</span>
            <span className="text-slate-400 text-[11px]">
              {formatExpenseDateDisplay(expense.expenseDate)}
            </span>
          </div>
        </div>
      </div>

      {/* Amount & Shared Pill */}
      <div className="text-right shrink-0">
        <div className="text-sm font-extrabold text-slate-900 tracking-tight">
          {formatINR(expense.amount)}
        </div>
        <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
          {expense.isPrivate ? 'Personal' : `Split (${expense.participants?.length || 1})`}
        </div>
      </div>
    </div>
  );
};

