import React from 'react';
import { Home, Receipt, Wallet, MoreHorizontal, Plus } from 'lucide-react';

interface BottomNavProps {
  currentTab: 'home' | 'expenses' | 'settlement' | 'more';
  onChangeTab: (tab: 'home' | 'expenses' | 'settlement' | 'more') => void;
  onOpenAdd: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onChangeTab,
  onOpenAdd,
}) => {
  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'expenses', label: 'Expenses', icon: Receipt },
    { id: 'settlement', label: 'Settlement', icon: Wallet },
    { id: 'more', label: 'More', icon: MoreHorizontal },
  ] as const;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-xl border-t border-slate-200/80 safe-area-pb shadow-lg shadow-slate-900/5">
      <div className="max-w-lg mx-auto px-3 h-16 flex items-center justify-around relative">
        {/* Home */}
        <button
          type="button"
          onClick={() => onChangeTab('home')}
          className={`flex flex-col items-center justify-center flex-1 py-1.5 transition-all duration-200 relative group ${
            currentTab === 'home' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Home className={`w-5 h-5 transition-transform duration-200 ${currentTab === 'home' ? 'scale-110 stroke-[2.5]' : 'group-hover:scale-105'}`} />
          <span className={`text-[10px] mt-1 font-medium transition-all ${currentTab === 'home' ? 'font-bold text-emerald-700' : 'text-slate-500'}`}>
            Home
          </span>
          {currentTab === 'home' && (
            <span className="w-1 h-1 rounded-full bg-emerald-600 absolute bottom-0.5" />
          )}
        </button>

        {/* Expenses */}
        <button
          type="button"
          onClick={() => onChangeTab('expenses')}
          className={`flex flex-col items-center justify-center flex-1 py-1.5 transition-all duration-200 relative group ${
            currentTab === 'expenses' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Receipt className={`w-5 h-5 transition-transform duration-200 ${currentTab === 'expenses' ? 'scale-110 stroke-[2.5]' : 'group-hover:scale-105'}`} />
          <span className={`text-[10px] mt-1 font-medium transition-all ${currentTab === 'expenses' ? 'font-bold text-emerald-700' : 'text-slate-500'}`}>
            Expenses
          </span>
          {currentTab === 'expenses' && (
            <span className="w-1 h-1 rounded-full bg-emerald-600 absolute bottom-0.5" />
          )}
        </button>

        {/* Floating Center Add Button */}
        <div className="flex-1 flex justify-center -mt-6">
          <button
            type="button"
            onClick={onOpenAdd}
            aria-label="Add Expense"
            className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 transition-all duration-200 border-[3px] border-white ring-1 ring-slate-200/50"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        </div>

        {/* Settlement */}
        <button
          type="button"
          onClick={() => onChangeTab('settlement')}
          className={`flex flex-col items-center justify-center flex-1 py-1.5 transition-all duration-200 relative group ${
            currentTab === 'settlement' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Wallet className={`w-5 h-5 transition-transform duration-200 ${currentTab === 'settlement' ? 'scale-110 stroke-[2.5]' : 'group-hover:scale-105'}`} />
          <span className={`text-[10px] mt-1 font-medium transition-all ${currentTab === 'settlement' ? 'font-bold text-emerald-700' : 'text-slate-500'}`}>
            Settlement
          </span>
          {currentTab === 'settlement' && (
            <span className="w-1 h-1 rounded-full bg-emerald-600 absolute bottom-0.5" />
          )}
        </button>

        {/* More */}
        <button
          type="button"
          onClick={() => onChangeTab('more')}
          className={`flex flex-col items-center justify-center flex-1 py-1.5 transition-all duration-200 relative group ${
            currentTab === 'more' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <MoreHorizontal className={`w-5 h-5 transition-transform duration-200 ${currentTab === 'more' ? 'scale-110 stroke-[2.5]' : 'group-hover:scale-105'}`} />
          <span className={`text-[10px] mt-1 font-medium transition-all ${currentTab === 'more' ? 'font-bold text-emerald-700' : 'text-slate-500'}`}>
            More
          </span>
          {currentTab === 'more' && (
            <span className="w-1 h-1 rounded-full bg-emerald-600 absolute bottom-0.5" />
          )}
        </button>
      </div>
    </div>
  );
};
