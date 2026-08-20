import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Home, KeyRound, PlusCircle, ArrowRight, CheckCircle2 } from 'lucide-react';

export const HouseholdSetup: React.FC = () => {
  const { profile, createHousehold, joinHouseholdByCode, signOut } = useAuth();
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [flatName, setFlatName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [successCode, setSuccessCode] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flatName.trim()) return;
    setError(null);
    setLoading(true);
    try {
      await createHousehold(flatName.trim());
    } catch (err: any) {
      setError(err.message || 'Failed to create flat group');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setError(null);
    setLoading(true);
    try {
      await joinHouseholdByCode(inviteCode.trim());
    } catch (err: any) {
      setError(err.message || 'Failed to join flat group. Check the invite code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-8 max-w-md mx-auto">
      {/* Header */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-15 h-15 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-600/20 mb-3.5">
          <Home className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 font-display tracking-tight">
          Welcome, {profile?.name || 'Roommate'}!
        </h1>
        <p className="text-xs text-slate-500 font-medium mt-1">
          Create a flat group for your roommates or join an existing flat.
        </p>
      </div>

      {/* Tabs */}
      <div className="bg-slate-200/70 p-1 rounded-2xl flex mb-5 border border-slate-200/90">
        <button
          type="button"
          onClick={() => {
            setTab('create');
            setError(null);
          }}
          className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            tab === 'create'
              ? 'bg-white text-emerald-950 shadow-xs'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
          Create Flat
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('join');
            setError(null);
          }}
          className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            tab === 'join'
              ? 'bg-white text-emerald-950 shadow-xs'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
          Join Flat
        </button>
      </div>

      {/* Card */}
      <div className="bg-white rounded-3xl p-6.5 shadow-xl shadow-slate-900/5 border border-slate-200/90">
        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 shadow-xs">
            {error}
          </div>
        )}

        {tab === 'create' ? (
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Flat / Apartment Name
              </label>
              <input
                type="text"
                required
                value={flatName}
                onChange={(e) => setFlatName(e.target.value)}
                placeholder="e.g. Flat 402 - Green Valley"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200/90 bg-white text-xs font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
              />
              <p className="text-[11px] text-slate-400 font-medium mt-1.5">
                You will get an invite code (like FLAT-7K2P) to share with your roommates.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.99] text-white font-extrabold text-xs transition-all shadow-md shadow-emerald-600/25 disabled:opacity-50 flex items-center justify-center gap-2 font-display"
            >
              {loading ? 'Creating flat...' : 'Create & Get Invite Code'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Enter Invite Code
              </label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="e.g. FLAT-7K2P"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200/90 bg-white text-xs font-black text-slate-900 tracking-wider font-mono uppercase focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
              />
              <p className="text-[11px] text-slate-400 font-medium mt-1.5">
                Ask your flatmate who created the flat for the 8-character code.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.99] text-white font-extrabold text-xs transition-all shadow-md shadow-emerald-600/25 disabled:opacity-50 flex items-center justify-center gap-2 font-display"
            >
              {loading ? 'Joining flat...' : 'Join Household'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>

      {/* Logout button */}
      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={signOut}
          className="text-xs font-bold text-slate-400 hover:text-slate-600"
        >
          Sign out and switch account
        </button>
      </div>
    </div>
  );
};
