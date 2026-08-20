import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ExpenseProvider, useExpenses } from './context/ExpenseContext';
import { AuthScreen } from './pages/AuthScreen';
import { HouseholdSetup } from './pages/HouseholdSetup';
import { HomeScreen } from './pages/HomeScreen';
import { ExpensesScreen } from './pages/ExpensesScreen';
import { SettlementScreen } from './pages/SettlementScreen';
import { MoreScreen } from './pages/MoreScreen';
import { BottomNav } from './components/BottomNav';
import { AddExpenseModal } from './components/AddExpenseModal';
import { ExpenseDetailModal } from './components/ExpenseDetailModal';
import { Expense } from './types';
import { WifiOff, Bell, X } from 'lucide-react';

const AppContent: React.FC = () => {
  const { user, profile, activeHousehold, loading, isOffline } = useAuth();
  const { recentNotification, clearNotification } = useExpenses();
  const [currentTab, setCurrentTab] = useState<'home' | 'expenses' | 'settlement' | 'more'>('home');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-semibold text-slate-500">Loading Flat Tracker...</p>
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return <AuthScreen />;
  }

  // Logged in but no flat group joined/created yet
  if (!activeHousehold || !profile?.activeHouseholdId) {
    return <HouseholdSetup />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
      {/* Offline banner */}
      {isOffline && (
        <div className="bg-amber-500 text-slate-950 px-4 py-1.5 text-xs font-bold text-center flex items-center justify-center gap-2 sticky top-0 z-50 shadow-xs">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline mode active. Expenses are saved locally and will auto-sync when connected.</span>
        </div>
      )}

      {/* Realtime Toast notification when flatmate adds an expense */}
      {recentNotification && (
        <div className="fixed top-4 left-4 right-4 z-50 max-w-md mx-auto bg-slate-900/95 backdrop-blur-md text-white rounded-2xl p-3.5 shadow-2xl border border-slate-800 flex items-center justify-between gap-3 animate-in slide-in-from-top-4 duration-200">
          <div className="flex items-center gap-2.5 text-xs">
            <div className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
              <Bell className="w-4 h-4" />
            </div>
            <span className="font-medium text-slate-200">{recentNotification}</span>
          </div>
          <button
            onClick={clearNotification}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Tab Screen */}
      <main className="flex-1">
        {currentTab === 'home' && (
          <HomeScreen
            onOpenAdd={() => setIsAddOpen(true)}
            onSelectExpense={(exp) => setSelectedExpense(exp)}
            onNavigateTab={(tab) => setCurrentTab(tab)}
          />
        )}
        {currentTab === 'expenses' && (
          <ExpensesScreen
            onOpenAdd={() => setIsAddOpen(true)}
            onSelectExpense={(exp) => setSelectedExpense(exp)}
          />
        )}
        {currentTab === 'settlement' && <SettlementScreen />}
        {currentTab === 'more' && <MoreScreen />}
      </main>

      {/* Persistent Bottom Mobile Navigation with Center Quick Add FAB */}
      <BottomNav
        currentTab={currentTab}
        onChangeTab={setCurrentTab}
        onOpenAdd={() => setIsAddOpen(true)}
      />

      {/* Add Expense Modal */}
      {isAddOpen && <AddExpenseModal onClose={() => setIsAddOpen(false)} />}

      {/* Expense Details and Editing Modal */}
      {selectedExpense && (
        <ExpenseDetailModal
          expense={selectedExpense}
          onClose={() => setSelectedExpense(null)}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <ExpenseProvider>
        <AppContent />
      </ExpenseProvider>
    </AuthProvider>
  );
}
