import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';
import { formatINR } from '../lib/calculations';
import { 
  User, 
  Home, 
  Copy, 
  Check, 
  LogOut, 
  Plus, 
  ShieldCheck, 
  Info,
  Users,
  Smartphone,
  ExternalLink
} from 'lucide-react';

export const MoreScreen: React.FC = () => {
  const { user, profile, activeHousehold, members, signOut, createHousehold, joinHouseholdByCode } = useAuth();
  const { summary } = useExpenses();
  const [copied, setCopied] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);

  const handleCopyCode = () => {
    if (activeHousehold?.inviteCode) {
      navigator.clipboard.writeText(activeHousehold.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleJoinFlat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setJoinError(null);
    try {
      await joinHouseholdByCode(joinCode.trim());
      setShowJoinModal(false);
      setJoinCode('');
    } catch (err: any) {
      setJoinError(err.message || 'Failed to join flat');
    }
  };

  return (
    <div className="pb-28 max-w-lg mx-auto px-4 pt-5 space-y-4.5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight font-display">Profile & Flat</h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">Manage roommates, invite code and your account</p>
      </div>

      {/* User Profile Card */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center text-xl font-bold shrink-0 shadow-md shadow-emerald-600/20 font-display">
          {(profile?.name || user?.displayName || 'U').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-slate-900 truncate">
            {profile?.name || user?.displayName || 'Roommate'}
          </h2>
          <p className="text-xs text-slate-500 truncate mt-0.5">{user?.email}</p>
          <div className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-100">
            <ShieldCheck className="w-3 h-3" />
            Verified Member
          </div>
        </div>
      </div>

      {/* Household Invite Code Card */}
      <div className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 text-white rounded-3xl p-5.5 shadow-xl shadow-emerald-900/10 relative overflow-hidden space-y-3.5 border border-emerald-500/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-white/15 backdrop-blur-xs flex items-center justify-center">
              <Home className="w-4 h-4 text-emerald-100" />
            </div>
            <h3 className="text-sm font-bold text-white font-display tracking-tight">{activeHousehold?.name}</h3>
          </div>
          <span className="text-[10px] bg-white/20 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
            {members.length} Roommates
          </span>
        </div>

        <p className="text-xs text-emerald-100 leading-relaxed font-medium">
          Share this invite code with flatmates so they can join and auto-sync expenses:
        </p>

        {/* Invite Code Box */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 flex items-center justify-between border border-white/20">
          <div className="font-mono text-base font-black tracking-widest text-white pl-1">
            {activeHousehold?.inviteCode || 'GENERATING...'}
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="py-1.5 px-3.5 rounded-xl bg-white text-emerald-900 text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-emerald-700" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Flat Members List */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Roommates ({members.length})
          </h3>
          <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">Live Sync</span>
        </div>

        <div className="divide-y divide-slate-100">
          {members.map((m) => {
            const isMe = m.uid === user?.uid;
            return (
              <div key={m.uid} className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs border border-slate-200">
                    {m.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">
                      {m.name} {isMe ? '(You)' : ''}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{m.email}</div>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-600 capitalize">
                  {m.role || 'Member'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category Spending Breakdown */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs space-y-3.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Category Spending Breakdown
        </h3>

        {Object.keys(summary.categoryTotals).length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-3">No category data recorded this month</p>
        ) : (
          <div className="space-y-3">
            {Object.entries(summary.categoryTotals).map(([cat, rawAmt]) => {
              const amt = Number(rawAmt) || 0;
              const pct = summary.totalHouseholdSpending > 0 
                ? Math.round((amt / summary.totalHouseholdSpending) * 100) 
                : 0;
              return (
                <div key={cat} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-700 font-semibold">{cat}</span>
                    <span className="font-bold text-slate-900">{formatINR(amt)} <span className="text-slate-400 font-normal">({pct}%)</span></span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Account Actions */}
      <div className="pt-2 space-y-2">
        <button
          type="button"
          onClick={() => signOut()}
          className="w-full py-3 px-4 rounded-2xl border border-rose-200 text-rose-600 bg-rose-50/60 hover:bg-rose-100/60 font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
        >
          <LogOut className="w-4 h-4" />
          Sign Out of Account
        </button>
      </div>
    </div>
  );
};
