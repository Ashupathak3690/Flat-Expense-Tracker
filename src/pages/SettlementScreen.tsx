import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';
import { formatINR, formatMonthName } from '../lib/calculations';
import { 
  ArrowRight, 
  CheckCircle2, 
  Wallet, 
  History, 
  Sparkles, 
  Check, 
  ShieldCheck, 
  Info,
  Clock
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const SettlementScreen: React.FC = () => {
  const { user, members } = useAuth();
  const { summary, settlements, currentMonth, createSettlement } = useExpenses();
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [selectedTab, setSelectedTab] = useState<'pending' | 'history'>('pending');

  const myDebtsToPay = summary.simplifiedDebts.filter((d) => d.fromUser === user?.uid);
  const myDebtsToReceive = summary.simplifiedDebts.filter((d) => d.toUser === user?.uid);
  const otherRoommateDebts = summary.simplifiedDebts.filter(
    (d) => d.fromUser !== user?.uid && d.toUser !== user?.uid
  );

  const completedSettlements = settlements.filter(
    (s) => s.month === currentMonth && s.status === 'completed'
  );

  const handleMarkAsPaid = async (
    fromUser: string,
    fromUserName: string,
    toUser: string,
    toUserName: string,
    amount: number
  ) => {
    const key = `${fromUser}_${toUser}_${amount}`;
    setLoadingMap((prev) => ({ ...prev, [key]: true }));

    try {
      await createSettlement(fromUser, fromUserName, toUser, toUserName, amount, 'Settled directly via app');
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10b981', '#3b82f6', '#f59e0b'],
      });
    } catch (err) {
      console.error('Failed to mark settlement as completed:', err);
    } finally {
      setLoadingMap((prev) => ({ ...prev, [key]: false }));
    }
  };

  return (
    <div className="pb-28 max-w-lg mx-auto px-4 pt-5 space-y-4.5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight font-display">Settlement</h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">
          Simplified debt minimization algorithm for {formatMonthName(currentMonth)}
        </p>
      </div>

      {/* Tabs */}
      <div className="bg-slate-200/80 p-1 rounded-2xl flex text-xs font-bold border border-slate-200/80">
        <button
          type="button"
          onClick={() => setSelectedTab('pending')}
          className={`flex-1 py-2.5 rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5 ${
            selectedTab === 'pending'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Wallet className="w-3.5 h-3.5 text-emerald-600" />
          Pending ({summary.simplifiedDebts.length})
        </button>
        <button
          type="button"
          onClick={() => setSelectedTab('history')}
          className={`flex-1 py-2.5 rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5 ${
            selectedTab === 'history'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <History className="w-3.5 h-3.5 text-indigo-600" />
          History ({completedSettlements.length})
        </button>
      </div>

      {selectedTab === 'pending' ? (
        <div className="space-y-4">
          {/* Personal Settlement Card */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 text-white rounded-3xl p-5 shadow-xl shadow-slate-900/10 border border-slate-800 space-y-3.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="uppercase text-[10px] font-bold tracking-wider">Your Position Summary</span>
              <span className={`font-bold px-2.5 py-0.5 rounded-full text-xs ${summary.myNet >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                {summary.myNet >= 0 ? `+${formatINR(summary.myNet)}` : `-${formatINR(Math.abs(summary.myNet))}`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-3 border border-white/5">
                <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
                  Total You Paid
                </span>
                <span className="text-base font-extrabold text-white mt-1 block truncate">
                  {formatINR(summary.mySpending)}
                </span>
              </div>
              <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-3 border border-white/5">
                <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
                  Your Actual Share
                </span>
                <span className="text-base font-extrabold text-amber-300 mt-1 block truncate">
                  {formatINR(summary.myShare)}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-slate-300 bg-white/5 rounded-xl p-3 flex items-center gap-2.5 border border-white/5">
              <Info className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="leading-relaxed">
                {summary.myNet > 0.5
                  ? `Roommates owe you a total of ${formatINR(summary.myNet)}.`
                  : summary.myNet < -0.5
                  ? `You owe roommates a total of ${formatINR(Math.abs(summary.myNet))}.`
                  : 'You have zero balance — all your contributions match your shares!'}
              </span>
            </div>
          </div>

          {/* Actionable Settlements */}
          {summary.simplifiedDebts.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-slate-200/90 shadow-xs space-y-2.5">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 font-display">You're All Settled!</h3>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                No debts or balances pending for {formatMonthName(currentMonth)}. Everything is squared away.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Direct Transfers Needed ({summary.simplifiedDebts.length})
              </h2>

              {summary.simplifiedDebts.map((debt, idx) => {
                const isMePayer = debt.fromUser === user?.uid;
                const isMeReceiver = debt.toUser === user?.uid;
                const key = `${debt.fromUser}_${debt.toUser}_${debt.amount}`;
                const isItemLoading = loadingMap[key];

                return (
                  <div
                    key={idx}
                    className={`rounded-2xl p-4 border transition-all duration-200 ${
                      isMePayer
                        ? 'bg-rose-50/60 border-rose-200 shadow-xs'
                        : isMeReceiver
                        ? 'bg-emerald-50/60 border-emerald-200 shadow-xs'
                        : 'bg-white border-slate-200/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      {/* From -> To */}
                      <div className="flex items-center gap-2.5 text-xs min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`font-bold truncate ${isMePayer ? 'text-rose-700' : 'text-slate-900'}`}>
                            {debt.fromUserName} {isMePayer ? '(You)' : ''}
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`font-bold truncate ${isMeReceiver ? 'text-emerald-700' : 'text-slate-900'}`}>
                            {debt.toUserName} {isMeReceiver ? '(You)' : ''}
                          </span>
                        </div>
                      </div>

                      {/* Amount */}
                      <div className="text-base font-black text-slate-900 shrink-0 font-display">
                        {formatINR(debt.amount)}
                      </div>
                    </div>

                    {/* Mark as Paid Action */}
                    <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-500">
                        {isMePayer
                          ? 'You owe this transfer'
                          : isMeReceiver
                          ? 'You receive this transfer'
                          : 'Roommate direct transfer'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleMarkAsPaid(
                            debt.fromUser,
                            debt.fromUserName,
                            debt.toUser,
                            debt.toUserName,
                            debt.amount
                          )
                        }
                        disabled={isItemLoading}
                        className="py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs disabled:opacity-50 active:scale-95 transition-all"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {isItemLoading ? 'Saving...' : 'Mark Paid'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Completed Settlements Tab */
        <div className="space-y-2.5">
          {completedSettlements.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-slate-200">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-3 border border-slate-100">
                <Clock className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-slate-800">No settled transactions yet</p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-xs mx-auto">
                When roommates complete direct transfers and mark them as paid, the records will appear here.
              </p>
            </div>
          ) : (
            completedSettlements.map((s) => (
              <div
                key={s.settlementId}
                className="bg-white rounded-2xl p-3.5 border border-slate-200/90 flex items-center justify-between text-xs shadow-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">
                      {s.fromUserName} paid {s.toUserName}
                    </div>
                    <div className="text-[11px] text-slate-400 font-medium mt-0.5">
                      {s.settledAt ? new Date(s.settledAt).toLocaleDateString() : 'Settled'}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-extrabold text-emerald-700 block">{formatINR(s.amount)}</span>
                  <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">Settled</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
