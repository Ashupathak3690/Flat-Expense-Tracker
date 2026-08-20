import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';
import { compressImage, uploadToCloudinary } from '../services/cloudinary';
import { ExpenseCategory, SplitType } from '../types';
import { 
  ArrowLeft, 
  Camera, 
  Check, 
  Lock, 
  Users, 
  Receipt, 
  Sparkles, 
  X, 
  AlertCircle,
  HelpCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';

const CATEGORIES: ExpenseCategory[] = [
  'Groceries',
  'Food & Dining',
  'Electricity',
  'Water',
  'Gas',
  'Internet / Wi-Fi',
  'Rent',
  'Cleaning & Maid',
  'Household',
  'Transport',
  'Entertainment',
  'Other',
];

interface AddExpenseProps {
  onClose: () => void;
}

export const AddExpenseModal: React.FC<AddExpenseProps> = ({ onClose }) => {
  const { user, profile, members } = useAuth();
  const { addExpense, currentMonth } = useExpenses();

  // Core fields
  const [itemName, setItemName] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(user?.uid || '');
  const [category, setCategory] = useState<ExpenseCategory>('Groceries');
  const [isPrivate, setIsPrivate] = useState(false);
  const [description, setDescription] = useState('');

  // Splitting
  // Default to all flat members selected
  const allMemberUids = members.length > 0 ? members.map((m) => m.uid) : (user ? [user.uid] : []);
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(allMemberUids);
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [customShares, setCustomShares] = useState<Record<string, string>>({});

  // Image attachment
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Toggle participant
  const toggleParticipant = (uid: string) => {
    if (selectedParticipants.includes(uid)) {
      if (selectedParticipants.length === 1) {
        return; // At least one participant required
      }
      setSelectedParticipants(selectedParticipants.filter((id) => id !== uid));
    } else {
      setSelectedParticipants([...selectedParticipants, uid]);
    }
  };

  const handleCustomShareChange = (uid: string, value: string) => {
    setCustomShares((prev) => ({
      ...prev,
      [uid]: value,
    }));
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressedBlob = await compressImage(file);
        const previewUrl = URL.createObjectURL(compressedBlob);
        setImageFile(file);
        setImagePreview(previewUrl);
      } catch (err) {
        console.warn('Image compression fallback:', err);
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid expense amount greater than ₹0');
      return;
    }
    if (!itemName.trim()) {
      setError('Please enter an item name');
      return;
    }

    if (!isPrivate && selectedParticipants.length === 0) {
      setError('Please select at least one person sharing this expense');
      return;
    }

    // Validate custom split sum
    let finalShares: Record<string, number> | undefined = undefined;
    if (!isPrivate && splitType === 'custom') {
      finalShares = {};
      let customSum = 0;
      for (const pUid of selectedParticipants) {
        const shareVal = parseFloat(customShares[pUid] || '0');
        if (isNaN(shareVal) || shareVal < 0) {
          setError('Custom split shares must be positive numbers');
          return;
        }
        finalShares[pUid] = shareVal;
        customSum += shareVal;
      }

      if (Math.abs(customSum - numAmount) > 1) {
        setError(`Custom shares total ₹${customSum}, but the expense is ₹${numAmount}. They must match.`);
        return;
      }
    }

    setLoading(true);

    try {
      let imageUrl = '';
      let imagePublicId = '';

      if (imageFile) {
        setUploadingImage(true);
        const uploadRes = await uploadToCloudinary(imageFile);
        imageUrl = uploadRes.url;
        imagePublicId = uploadRes.publicId;
      }

      const payerObj = members.find((m) => m.uid === paidBy);
      const payerName = payerObj?.name || profile?.name || 'Roommate';

      await addExpense({
        itemName: itemName.trim(),
        amount: numAmount,
        paidBy: paidBy || user!.uid,
        paidByName: payerName,
        participants: isPrivate ? [user!.uid] : selectedParticipants,
        participantShares: isPrivate ? { [user!.uid]: numAmount } : finalShares,
        category,
        splitType: isPrivate ? 'equal' : splitType,
        isPrivate,
        description,
        imageUrl,
        imagePublicId,
        customMonth: currentMonth,
      });

      // Quick celebratory micro-haptic / confetti
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.85 },
        colors: ['#10b981', '#059669', '#34d399'],
      });

      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save expense. Please try again.');
    } finally {
      setLoading(false);
      setUploadingImage(false);
    }
  };

  const parsedAmount = parseFloat(amount) || 0;
  const perPersonEqualShare =
    selectedParticipants.length > 0
      ? Math.round((parsedAmount / selectedParticipants.length) * 100) / 100
      : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex flex-col justify-end sm:justify-center p-0 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div 
        className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full mx-auto shadow-2xl border border-slate-200/90 flex flex-col max-h-[92vh] animate-in slide-in-from-bottom-6 duration-200"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md rounded-t-3xl z-10">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-slate-900 font-display tracking-tight">Add Expense</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4.5 overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-start gap-2.5 shadow-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick Visibility Selector */}
          <div className="flex rounded-2xl bg-slate-100 p-1 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setIsPrivate(false)}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-200 ${
                !isPrivate
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-emerald-600" />
              Shared with Flat
            </button>
            <button
              type="button"
              onClick={() => setIsPrivate(true)}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-200 ${
                isPrivate
                  ? 'bg-white text-indigo-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Lock className="w-3.5 h-3.5 text-indigo-600" />
              Private (Only Me)
            </button>
          </div>

          {/* Item Name & Amount */}
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                What did you buy?
              </label>
              <input
                type="text"
                required
                autoFocus
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Groceries, WiFi Bill, Cook Wages..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Amount (₹ INR)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-extrabold text-base">
                  ₹
                </span>
                <input
                  type="number"
                  step="any"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-base font-black text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs transition-all"
                />
              </div>
            </div>
          </div>

          {/* Paid By */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Who paid for this?
            </label>
            <select
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs transition-all"
            >
              {members.map((m) => (
                <option key={m.uid} value={m.uid}>
                  {m.name} {m.uid === user?.uid ? '(You)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Category */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs transition-all"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Participants & Split (Only if Shared) */}
          {!isPrivate && (
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800">
                  Split between ({selectedParticipants.length} people)
                </label>
                <div className="flex items-center gap-1.5 bg-slate-200/70 p-0.5 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setSplitType('equal')}
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition-all ${
                      splitType === 'equal'
                        ? 'bg-white text-emerald-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Equal
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitType('custom')}
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition-all ${
                      splitType === 'custom'
                        ? 'bg-white text-emerald-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Custom
                  </button>
                </div>
              </div>

              {/* Participant chips */}
              <div className="grid grid-cols-2 gap-2">
                {members.map((m) => {
                  const isSelected = selectedParticipants.includes(m.uid);
                  return (
                    <button
                      key={m.uid}
                      type="button"
                      onClick={() => toggleParticipant(m.uid)}
                      className={`p-2.5 rounded-xl text-left border flex items-center justify-between transition-all duration-150 ${
                        isSelected
                          ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 font-bold shadow-xs'
                          : 'bg-white border-slate-200/90 text-slate-400 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {m.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-xs truncate">{m.name}</span>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Split Summary / Custom Inputs */}
              {splitType === 'equal' ? (
                <div className="text-xs text-slate-500 bg-white p-3 rounded-xl border border-slate-200/80 flex items-center justify-between shadow-xs">
                  <span className="font-medium">Each person owes:</span>
                  <span className="font-extrabold text-slate-900 font-display">
                    ₹{perPersonEqualShare.toLocaleString('en-IN')}
                  </span>
                </div>
              ) : (
                <div className="space-y-2 pt-1">
                  <span className="text-[11px] text-slate-500 font-medium">
                    Enter individual shares (must total ₹{parsedAmount || 0}):
                  </span>
                  {selectedParticipants.map((pUid) => {
                    const m = members.find((x) => x.uid === pUid);
                    return (
                      <div key={pUid} className="flex items-center justify-between gap-2 bg-white p-2 rounded-xl border border-slate-200/80">
                        <span className="text-xs text-slate-800 font-bold truncate pl-1">
                          {m?.name || 'Roommate'}
                        </span>
                        <div className="relative w-28">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">
                            ₹
                          </span>
                          <input
                            type="number"
                            step="any"
                            value={customShares[pUid] || ''}
                            onChange={(e) => handleCustomShareChange(pUid, e.target.value)}
                            placeholder="0"
                            className="w-full pl-6 pr-2 py-1.5 text-xs rounded-lg border border-slate-200 font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Optional Bill / Receipt Photo */}
          <div>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              ref={fileInputRef}
              onChange={handleImageSelect}
              className="hidden"
            />
            {imagePreview ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 p-2.5 flex items-center gap-3 shadow-xs">
                <img
                  src={imagePreview}
                  alt="Receipt preview"
                  className="w-16 h-16 object-cover rounded-xl border border-slate-200"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    Receipt attached
                  </p>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Ready to upload with expense
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(null);
                  }}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3 px-3 rounded-2xl border border-dashed border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/40 text-slate-600 font-semibold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
              >
                <Camera className="w-4 h-4 text-emerald-600" />
                <span>Attach bill / receipt photo (optional)</span>
              </button>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || uploadingImage}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.99] text-white font-extrabold text-sm transition-all shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 disabled:opacity-50 font-display"
            >
              {loading ? (
                <>
                  <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>{uploadingImage ? 'Uploading receipt...' : 'Saving...'}</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Save Expense</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
