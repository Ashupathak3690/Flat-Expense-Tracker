import React, { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';
import { Expense, ExpenseCategory } from '../types';
import { ExpenseCard } from '../components/ExpenseCard';
import { formatINR } from '../lib/calculations';
import { 
  Search, 
  Filter, 
  X, 
  Plus, 
  Download, 
  SlidersHorizontal, 
  Receipt,
  Users,
  Lock
} from 'lucide-react';

interface ExpensesScreenProps {
  onOpenAdd: () => void;
  onSelectExpense: (exp: Expense) => void;
}

export const ExpensesScreen: React.FC<ExpensesScreenProps> = ({
  onOpenAdd,
  onSelectExpense,
}) => {
  const { user, members } = useAuth();
  const { expenses, currentMonth } = useExpenses();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'shared' | 'private'>('all');
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);

  // Filter logic
  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = exp.itemName.toLowerCase().includes(q);
        const matchesCategory = exp.category.toLowerCase().includes(q);
        const matchesPayer = exp.paidByName.toLowerCase().includes(q);
        const matchesDesc = exp.description?.toLowerCase().includes(q);
        if (!matchesName && !matchesCategory && !matchesPayer && !matchesDesc) {
          return false;
        }
      }

      // Member filter (who paid or participates)
      if (selectedMember !== 'all') {
        const isPayer = exp.paidBy === selectedMember;
        const isParticipant = exp.participants?.includes(selectedMember);
        if (!isPayer && !isParticipant) return false;
      }

      // Category filter
      if (selectedCategory !== 'all' && exp.category !== selectedCategory) {
        return false;
      }

      // Visibility filter
      if (visibilityFilter === 'shared' && exp.isPrivate) return false;
      if (visibilityFilter === 'private' && !exp.isPrivate) return false;

      return true;
    });
  }, [expenses, searchQuery, selectedMember, selectedCategory, visibilityFilter]);

  // Export CSV feature
  const handleExportCSV = () => {
    if (filteredExpenses.length === 0) return;

    const headers = [
      'Item Name',
      'Amount (INR)',
      'Paid By',
      'Category',
      'Visibility',
      'Date',
      'Description',
    ];

    const rows = filteredExpenses.map((exp) => [
      `"${exp.itemName.replace(/"/g, '""')}"`,
      exp.amount,
      `"${exp.paidByName.replace(/"/g, '""')}"`,
      `"${exp.category}"`,
      exp.isPrivate ? 'Private' : 'Shared',
      `"${new Date(exp.createdAt).toLocaleDateString()}"`,
      `"${(exp.description || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Flat_Expenses_${currentMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalFilteredAmount = filteredExpenses.reduce((acc, e) => acc + e.amount, 0);

  return (
    <div className="pb-28 max-w-lg mx-auto px-4 pt-5 space-y-4.5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight font-display">Expenses</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            {filteredExpenses.length} entries • Total {formatINR(totalFilteredAmount)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            title="Export CSV Report"
            className="p-2.5 rounded-xl border border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 text-xs flex items-center gap-1 shadow-xs active:scale-95 transition-all"
          >
            <Download className="w-4 h-4 text-slate-600" />
          </button>
          <button
            type="button"
            onClick={onOpenAdd}
            className="py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </div>
      </div>

      {/* Search & Filter Trigger */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search groceries, wifi, milk..."
            className="w-full pl-9.5 pr-8 py-2.5 rounded-xl border border-slate-200/90 bg-white text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowFilterDrawer(!showFilterDrawer)}
          className={`p-2.5 rounded-xl border flex items-center justify-center transition-all duration-200 ${
            selectedMember !== 'all' || selectedCategory !== 'all' || visibilityFilter !== 'all'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-700 font-bold shadow-xs'
              : 'bg-white border-slate-200/90 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Filter Drawer */}
      {showFilterDrawer && (
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-md shadow-slate-900/5 space-y-3.5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span>Filter Expenses</span>
            <button
              onClick={() => {
                setSelectedMember('all');
                setSelectedCategory('all');
                setVisibilityFilter('all');
              }}
              className="text-[11px] text-emerald-600 hover:text-emerald-700 font-bold"
            >
              Reset Filters
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Member Filter */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Roommate
              </label>
              <select
                value={selectedMember}
                onChange={(e) => setSelectedMember(e.target.value)}
                className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
              >
                <option value="all">Everyone</option>
                {members.map((m) => (
                  <option key={m.uid} value={m.uid}>
                    {m.name} {m.uid === user?.uid ? '(You)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Visibility Filter */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Visibility
              </label>
              <select
                value={visibilityFilter}
                onChange={(e) => setVisibilityFilter(e.target.value as any)}
                className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
              >
                <option value="all">All (Shared + Private)</option>
                <option value="shared">Shared Only</option>
                <option value="private">Private (Only Me)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Expense List */}
      {filteredExpenses.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-slate-200 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-3 border border-slate-100">
            <Receipt className="w-6 h-6" />
          </div>
          <p className="text-xs font-bold text-slate-800">No matching expenses found</p>
          <p className="text-[11px] text-slate-400 mt-1">
            Try adjusting your search query or reset your active filters.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredExpenses.map((exp) => (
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
  );
};
