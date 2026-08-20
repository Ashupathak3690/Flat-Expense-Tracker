import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';
import { Expense } from '../types';
import { formatINR, formatFriendlyDate } from '../lib/calculations';
import { 
  X, 
  Trash2, 
  Edit3, 
  Lock, 
  Users, 
  Receipt, 
  Calendar, 
  Check, 
  AlertTriangle 
} from 'lucide-react';

interface ExpenseDetailModalProps {
  expense: Expense;
  onClose: () => void;
}

export const ExpenseDetailModal: React.FC<ExpenseDetailModalProps> = ({ expense, onClose }) => {
  const { user, members } = useAuth();
  const { deleteExpense, updateExpense } = useExpenses();

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(expense.itemName);
  const [editAmount, setEditAmount] = useState(String(expense.amount));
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

  const handleSaveEdit = async () => {
    const num = parseFloat(editAmount);
    if (isNaN(num) || num <= 0 || !editName.trim()) return;

    try {
      setLoading(true);
      await updateExpense(expense.expenseId, {
        itemName: editName.trim(),
        amount: num,
      });
      setIsEditing(false);
      onClose();
    } catch (err) {
      console.error('Update failed:', err);
    } finally {
      setLoading(false);
    }
  };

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
          {isEditing ? (
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Item Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-base font-black text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 active:scale-95 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  disabled={loading}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 active:scale-95 transition-all"
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Title & Big Amount */}
              <div className="text-center py-2">
                <h3 className="text-xl font-extrabold text-slate-900 font-display">{expense.itemName}</h3>
                <div className="text-3xl font-black text-slate-900 mt-1 tracking-tight font-display">
                  {formatINR(expense.amount)}
                </div>
                <div className="text-xs text-slate-500 mt-1 font-medium">
                  Category: <span className="font-bold text-slate-800">{expense.category}</span>
                </div>
              </div>

              {/* Payer & Date Details */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2.5 text-xs">
                <div className="flex justify-between items-center text-slate-600">
                  <span className="font-medium">Paid By</span>
                  <span className="font-bold text-slate-900">
                    {expense.paidByName} {expense.paidBy === user?.uid ? '(You)' : ''}
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span className="font-medium">Date & Time</span>
                  <span className="font-bold text-slate-900">
                    {formatFriendlyDate(expense.createdAt)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span className="font-medium">Split Type</span>
                  <span className="font-bold text-slate-900 capitalize">
                    {expense.isPrivate ? 'Personal Only' : `${expense.splitType || 'Equal'} Split`}
                  </span>
                </div>
              </div>

              {/* Participants Breakup */}
              {!expense.isPrivate && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Participants & Shares
                  </h4>
                  <div className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 overflow-hidden shadow-xs">
                    {expense.participants?.map((pUid) => {
                      const m = members.find((x) => x.uid === pUid);
                      const share = expense.participantShares?.[pUid] ||
                        Math.round((expense.amount / (expense.participants?.length || 1)) * 100) / 100;
                      return (
                        <div
                          key={pUid}
                          className="px-4 py-3 flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center text-[10px] font-bold border border-slate-200">
                              {(m?.name || 'R').charAt(0).toUpperCase()}
                            </div>
                            <span className="font-bold text-slate-800">
                              {m?.name || (pUid === user?.uid ? 'You' : 'Roommate')}
                            </span>
                          </div>
                          <span className="font-extrabold text-slate-900">{formatINR(share)}</span>
                        </div>
                      );
                    })}
                  </div>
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
            </>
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
