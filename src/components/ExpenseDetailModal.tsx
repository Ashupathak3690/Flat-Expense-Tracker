import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';
import { Expense } from '../types';
import { 
  formatINR, 
  formatExpenseDateDisplay, 
  calculateSingleExpenseBreakdown 
} from '../lib/calculations';
import { AddExpenseModal } from './AddExpenseModal';
import { 
  X, 
  Trash2, 
  Edit3, 
  Lock, 
  Users, 
  Receipt, 
  Calendar, 
  Check, 
  AlertTriangle,
  Store,
  FileText,
  HandCoins,
  Calculator
} from 'lucide-react';

interface ExpenseDetailModalProps {
  expense: Expense;
  onClose: () => void;
}

export const ExpenseDetailModal: React.FC<ExpenseDetailModalProps> = ({ expense, onClose }) => {
  const { user, members } = useAuth();
  const { deleteExpense } = useExpenses();

  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showImageFull, setShowImageFull] = useState(false);

  const isOwner = expense.createdBy === user?.uid || expense.paidBy === user?.uid;

  const handleDelete = async () => {
    try {
      setLoading(true);
      await deleteExpense(expense.expenseId);
      onClose();
    } catch (err) {
      console.error('Delete failed:', err);
    } finally {
      setLoading(false);
    }
  };

  if (isEditing) {
    return (
      <AddExpenseModal
        expenseToEdit={expense}
        onClose={() => {
          setIsEditing(false);
          onClose();
        }}
      />
    );
  }

  // Calculate detailed breakdown
  const breakdown = calculateSingleExpenseBreakdown(expense, members);
  const contributionsEntries = expense.contributions
    ? Object.entries(expense.contributions).filter(([_, amt]) => typeof amt === 'number' && amt > 0)
    : [];
  const hasContributions = contributionsEntries.length > 0;
  const totalContributions = hasContributions
    ? contributionsEntries.reduce((sum, [_, amt]) => sum + Number(amt), 0)
    : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex flex-col justify-end sm:justify-center p-0 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full mx-auto shadow-2xl border border-slate-200/90 flex flex-col max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom-6 duration-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-2">
            {expense.isPrivate ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold">
                <Lock className="w-3 h-3" />
                Private Expense
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-bold">
                <Users className="w-3 h-3" />
                Shared Expense
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Title & Big Amount */}
          <div className="text-center py-1">
            <h3 className="text-xl font-extrabold text-slate-900 font-display">{expense.itemName}</h3>
            <div className="text-3xl font-black text-slate-900 mt-1 tracking-tight font-display">
              {formatINR(expense.amount)}
            </div>
            <div className="flex items-center justify-center gap-2 mt-2">
              <span className="inline-block px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">
                {expense.category}
              </span>
              {expense.shopName && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-50 border border-amber-100 text-amber-800 text-xs font-bold">
                  <Store className="w-3 h-3 text-amber-600" />
                  {expense.shopName}
                </span>
              )}
            </div>
          </div>

          {/* Key Details Card */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2.5 text-xs">
            <div className="flex justify-between items-center text-slate-600">
              <span className="font-medium">Expense Date</span>
              <span className="font-bold text-slate-900 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                {formatExpenseDateDisplay(expense.expenseDate)}
              </span>
            </div>

            <div className="flex justify-between items-center text-slate-600">
              <span className="font-medium">Main Payer</span>
              <span className="font-bold text-slate-900">
                {expense.paidByName} {expense.paidBy === user?.uid ? '(You)' : ''}
              </span>
            </div>

            {hasContributions && (
              <div className="flex justify-between items-center text-slate-600">
                <span className="font-medium">Main Payer Paid</span>
                <span className="font-extrabold text-emerald-700">
                  {formatINR(breakdown.payerCurrentPayment)}
                </span>
              </div>
            )}

            <div className="flex justify-between items-center text-slate-600">
              <span className="font-medium">Split Method</span>
              <span className="font-bold text-slate-900 capitalize">
                {expense.isPrivate ? 'Personal Only' : `${expense.splitType || 'Equal'} Split`}
              </span>
            </div>
          </div>

          {/* Already Contributed Section */}
          {hasContributions && !expense.isPrivate && (
            <div className="bg-emerald-50/60 rounded-2xl p-4 border border-emerald-100 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                <HandCoins className="w-4 h-4 text-emerald-600" />
                <span>Pre-payments & Contributions</span>
              </div>
              <div className="space-y-1.5">
                {contributionsEntries.map(([cUid, cAmt]) => {
                  const contributor = members.find((m) => m.uid === cUid);
                  return (
                    <div
                      key={cUid}
                      className="flex items-center justify-between text-xs bg-white p-2.5 rounded-xl border border-emerald-100"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-[10px] font-bold">
                          {(contributor?.name || 'R').charAt(0).toUpperCase()}
                        </div>
                        <span className="font-bold text-slate-800">
                          {contributor?.name || 'Roommate'} {cUid === user?.uid ? '(You)' : ''}
                        </span>
                      </div>
                      <span className="font-extrabold text-emerald-700">
                        Contributed {formatINR(Number(cAmt))}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Participants & Breakdown */}
          {!expense.isPrivate && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Calculator className="w-3.5 h-3.5 text-slate-400" />
                <span>Final Balances For This Expense</span>
              </h4>
              <div className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 overflow-hidden shadow-xs">
                {breakdown.participantsBreakdown.map((item) => (
                  <div
                    key={item.uid}
                    className="px-4 py-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center text-[10px] font-bold border border-slate-200">
                          {item.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-bold text-slate-800">
                          {item.name} {item.uid === user?.uid ? '(You)' : ''}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5 ml-8">{item.reason}</p>
                    </div>
                    <div className="text-right">
                      <span
                        className={`font-black text-xs block ${
                          item.net > 0.5
                            ? 'text-emerald-600'
                            : item.net < -0.5
                            ? 'text-rose-600'
                            : 'text-slate-500'
                        }`}
                      >
                        {item.net > 0.5
                          ? `Gets back ${formatINR(item.net)}`
                          : item.net < -0.5
                          ? `Owes ${formatINR(Math.abs(item.net))}`
                          : 'Settled'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Description / Notes if available */}
          {expense.description && (
            <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 text-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Notes
              </span>
              <p className="text-slate-700 font-medium whitespace-pre-wrap">{expense.description}</p>
            </div>
          )}

          {/* Receipt Image if available */}
          {expense.imageUrl && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Attached Receipt
              </h4>
              <div
                onClick={() => setShowImageFull(true)}
                className="relative rounded-2xl overflow-hidden border border-slate-200/90 cursor-pointer group bg-slate-100 max-h-48 flex items-center justify-center shadow-xs"
              >
                <img
                  src={expense.imageUrl}
                  alt="Bill receipt"
                  className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1.5 backdrop-blur-2xs">
                  <Receipt className="w-4 h-4" /> View Full Image
                </div>
              </div>
            </div>
          )}

          {/* Delete confirmation alert */}
          {showDeleteConfirm && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-3 animate-in fade-in">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Delete this expense?</p>
                  <p className="text-rose-600 mt-0.5">
                    This will remove it from the flat balances and debt settlement calculations.
                  </p>
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-rose-300 text-rose-800 font-bold bg-white text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={loading}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs"
                >
                  {loading ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </div>
          )}

          {/* Action buttons */}
          {isOwner && !showDeleteConfirm && (
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200/90 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-slate-50 shadow-xs active:scale-95 transition-all"
              >
                <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                Edit Expense
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="py-2.5 px-4 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Full screen receipt viewer modal */}
      {showImageFull && (
        <div
          className="fixed inset-0 z-60 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setShowImageFull(false)}
        >
          <div className="relative max-w-2xl w-full max-h-[90vh]">
            <img
              src={expense.imageUrl}
              alt="Receipt full view"
              className="max-h-[85vh] w-auto mx-auto object-contain rounded-2xl shadow-2xl border border-white/10"
            />
            <button
              onClick={() => setShowImageFull(false)}
              className="absolute top-3 right-3 p-2.5 rounded-full bg-black/70 text-white hover:bg-black/90 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

