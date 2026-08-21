import React, { useState, useRef, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';
import { compressImage, uploadToCloudinary } from '../services/cloudinary';
import { Expense, ExpenseCategory, SplitType } from '../types';
import { 
  getTodayDateKey, 
  getYesterdayDateKey, 
  formatINR, 
  calculateSingleExpenseBreakdown,
  formatExpenseDateDisplay
} from '../lib/calculations';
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
  Plus,
  Trash2,
  Calendar,
  Store,
  FileText,
  Calculator,
  ChevronDown,
  ChevronUp,
  Info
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
  expenseToEdit?: Expense;
}

interface ContributionEntry {
  id: string;
  uid: string;
  amount: string;
}

export const AddExpenseModal: React.FC<AddExpenseProps> = ({ onClose, expenseToEdit }) => {
  const { user, profile, members } = useAuth();
  const { addExpense, updateExpense, currentMonth } = useExpenses();

  const isEditMode = Boolean(expenseToEdit);

  // Core fields
  const [itemName, setItemName] = useState(expenseToEdit?.itemName || '');
  const [amount, setAmount] = useState(expenseToEdit ? String(expenseToEdit.amount) : '');
  const [paidBy, setPaidBy] = useState(expenseToEdit?.paidBy || user?.uid || '');
  const [category, setCategory] = useState<ExpenseCategory>(expenseToEdit?.category || 'Groceries');
  const [isPrivate, setIsPrivate] = useState(expenseToEdit?.isPrivate || false);
  const [description, setDescription] = useState(expenseToEdit?.description || '');
  const [shopName, setShopName] = useState(expenseToEdit?.shopName || '');

  // Date selection
  const [expenseDate, setExpenseDate] = useState<string>(
    expenseToEdit?.expenseDate || getTodayDateKey()
  );
  const [isCustomDatePickerOpen, setIsCustomDatePickerOpen] = useState(false);

  // Already Paid / Contributed by other members
  const initialContributions: ContributionEntry[] = useMemo(() => {
    if (expenseToEdit?.contributions && Object.keys(expenseToEdit.contributions).length > 0) {
      return Object.entries(expenseToEdit.contributions).map(([uid, amt], idx) => ({
        id: `contrib_${idx}_${uid}`,
        uid,
        amount: String(amt),
      }));
    }
    return [];
  }, [expenseToEdit]);

  const [contributions, setContributions] = useState<ContributionEntry[]>(initialContributions);
  const [showContributionsSection, setShowContributionsSection] = useState(initialContributions.length > 0);

  // Splitting
  const allMemberUids = members.length > 0 ? members.map((m) => m.uid) : (user ? [user.uid] : []);
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(
    expenseToEdit?.participants || allMemberUids
  );
  const [splitType, setSplitType] = useState<SplitType>(expenseToEdit?.splitType || 'equal');
  const [customShares, setCustomShares] = useState<Record<string, string>>(() => {
    if (expenseToEdit?.participantShares) {
      const res: Record<string, string> = {};
      for (const [k, v] of Object.entries(expenseToEdit.participantShares)) {
        res[k] = String(v);
      }
      return res;
    }
    return {};
  });

  // Image attachment
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(expenseToEdit?.imageUrl || null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPreviewSection, setShowPreviewSection] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Date preset handlers
  const todayKey = getTodayDateKey();
  const yesterdayKey = getYesterdayDateKey();

  const handleSelectDatePreset = (preset: 'today' | 'yesterday') => {
    if (preset === 'today') {
      setExpenseDate(todayKey);
    } else {
      setExpenseDate(yesterdayKey);
    }
    setIsCustomDatePickerOpen(false);
  };

  // Contributions handlers
  const handleAddContribution = () => {
    setShowContributionsSection(true);
    // Pick first available member who is not the primary payer or already listed
    const existingUids = new Set(contributions.map((c) => c.uid));
    const availableMember = members.find((m) => m.uid !== paidBy && !existingUids.has(m.uid)) || members[0];
    
    setContributions((prev) => [
      ...prev,
      {
        id: `contrib_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
        uid: availableMember?.uid || '',
        amount: '',
      },
    ]);
  };

  const handleUpdateContribution = (id: string, field: 'uid' | 'amount', value: string) => {
    setContributions((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const handleRemoveContribution = (id: string) => {
    setContributions((prev) => prev.filter((c) => c.id !== id));
  };

  // Total calculation
  const parsedTotalAmount = parseFloat(amount) || 0;
  
  const totalContributionsAmount = useMemo(() => {
    return contributions.reduce((acc, c) => {
      const a = parseFloat(c.amount) || 0;
      return acc + a;
    }, 0);
  }, [contributions]);

  const payerRemainingAmount = Math.max(0, parsedTotalAmount - totalContributionsAmount);
  const isContributionOverTotal = totalContributionsAmount > parsedTotalAmount && parsedTotalAmount > 0;

  // Toggle participant
  const toggleParticipant = (uid: string) => {
    if (selectedParticipants.includes(uid)) {
      if (selectedParticipants.length === 1) return; // At least one participant required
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

  // Live breakdown calculation
  const liveBreakdown = useMemo(() => {
    if (parsedTotalAmount <= 0) return null;

    const contribMap: Record<string, number> = {};
    contributions.forEach((c) => {
      const amt = parseFloat(c.amount) || 0;
      if (c.uid && amt > 0) {
        contribMap[c.uid] = (contribMap[c.uid] || 0) + amt;
      }
    });

    const customShareNums: Record<string, number> = {};
    if (splitType === 'custom') {
      selectedParticipants.forEach((p) => {
        customShareNums[p] = parseFloat(customShares[p] || '0') || 0;
      });
    }

    const payerMember = members.find((m) => m.uid === paidBy);

    return calculateSingleExpenseBreakdown(
      {
        amount: parsedTotalAmount,
        paidBy,
        paidByName: payerMember?.name || profile?.name || 'Roommate',
        participants: isPrivate ? [user?.uid || ''] : selectedParticipants,
        participantShares: splitType === 'custom' && !isPrivate ? customShareNums : undefined,
        contributions: contribMap,
        payerAmount: isContributionOverTotal ? 0 : payerRemainingAmount,
        splitType: isPrivate ? 'equal' : splitType,
      },
      members
    );
  }, [
    parsedTotalAmount,
    paidBy,
    isPrivate,
    selectedParticipants,
    splitType,
    customShares,
    contributions,
    payerRemainingAmount,
    isContributionOverTotal,
    members,
    profile?.name,
    user?.uid,
  ]);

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

    if (totalContributionsAmount > numAmount) {
      setError(`Total already contributed (${formatINR(totalContributionsAmount)}) cannot exceed total expense (${formatINR(numAmount)})`);
      return;
    }

    // Clean contributions map
    const cleanContributionsMap: Record<string, number> = {};
    for (const c of contributions) {
      const contribAmt = parseFloat(c.amount);
      if (c.uid && !isNaN(contribAmt) && contribAmt > 0) {
        cleanContributionsMap[c.uid] = (cleanContributionsMap[c.uid] || 0) + contribAmt;
      }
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
      let imageUrl = expenseToEdit?.imageUrl || '';
      let imagePublicId = expenseToEdit?.imagePublicId || '';

      if (imageFile) {
        setUploadingImage(true);
        const uploadRes = await uploadToCloudinary(imageFile);
        imageUrl = uploadRes.url;
        imagePublicId = uploadRes.publicId;
      }

      const payerObj = members.find((m) => m.uid === paidBy);
      const payerName = payerObj?.name || profile?.name || 'Roommate';
      const payerFinalPayment = Math.max(0, numAmount - totalContributionsAmount);

      if (isEditMode && expenseToEdit) {
        await updateExpense(expenseToEdit.expenseId, {
          itemName: itemName.trim(),
          amount: numAmount,
          payerAmount: payerFinalPayment,
          contributions: cleanContributionsMap,
          expenseDate,
          shopName: shopName.trim(),
          paidBy: paidBy || user!.uid,
          paidByName: payerName,
          participants: isPrivate ? [user!.uid] : selectedParticipants,
          participantShares: isPrivate ? { [user!.uid]: numAmount } : (finalShares || {}),
          category,
          splitType: isPrivate ? 'equal' : splitType,
          isPrivate,
          description: description.trim(),
          imageUrl,
          imagePublicId,
        });
      } else {
        await addExpense({
          itemName: itemName.trim(),
          amount: numAmount,
          payerAmount: payerFinalPayment,
          contributions: cleanContributionsMap,
          expenseDate,
          shopName: shopName.trim(),
          paidBy: paidBy || user!.uid,
          paidByName: payerName,
          participants: isPrivate ? [user!.uid] : selectedParticipants,
          participantShares: isPrivate ? { [user!.uid]: numAmount } : finalShares,
          category,
          splitType: isPrivate ? 'equal' : splitType,
          isPrivate,
          description: description.trim(),
          imageUrl,
          imagePublicId,
        });
      }

      // Confetti celebration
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

  const payerMember = members.find((m) => m.uid === paidBy);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex flex-col justify-end sm:justify-center p-0 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div 
        className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full mx-auto shadow-2xl border border-slate-200/90 flex flex-col max-h-[92vh] animate-in slide-in-from-bottom-6 duration-200"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md rounded-t-3xl z-10">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-slate-900 font-display tracking-tight">
              {isEditMode ? 'Edit Expense' : 'Add Expense'}
            </h2>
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

          {/* Expense Date Picker */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Expense Date
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectDatePreset('today')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                  expenseDate === todayKey && !isCustomDatePickerOpen
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => handleSelectDatePreset('yesterday')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                  expenseDate === yesterdayKey && !isCustomDatePickerOpen
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Yesterday
              </button>
              <button
                type="button"
                onClick={() => setIsCustomDatePickerOpen(!isCustomDatePickerOpen)}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all border flex items-center justify-between ${
                  isCustomDatePickerOpen || (expenseDate !== todayKey && expenseDate !== yesterdayKey)
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">{formatExpenseDateDisplay(expenseDate)}</span>
                </div>
                <span className="text-[10px] text-slate-400 font-normal">Change</span>
              </button>
            </div>

            {/* Custom Date Input expander */}
            {(isCustomDatePickerOpen || (expenseDate !== todayKey && expenseDate !== yesterdayKey)) && (
              <div className="pt-1 animate-in fade-in">
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => {
                    setExpenseDate(e.target.value);
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
                />
              </div>
            )}
          </div>

          {/* Item Name & Total Amount */}
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                What was purchased?
              </label>
              <input
                type="text"
                required
                autoFocus={!isEditMode}
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Weekly Groceries, Milk, WiFi Bill, Cook Salary..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Total Amount (₹ INR)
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

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Store / Merchant (Optional)
                </label>
                <div className="relative">
                  <Store className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. DMart, Blinkit, Amazon"
                    className="w-full pl-8.5 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Primary Payer Selector */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Who paid the remaining/main amount?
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

          {/* ========================================================================= */}
          {/* ALREADY PAID / CONTRIBUTED SECTION (FEATURE REQUIREMENT) */}
          {/* ========================================================================= */}
          {!isPrivate && (
            <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/90 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <span>Already Contributed by Roommates?</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                    Record money already paid beforehand by other members for this expense.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddContribution}
                  className="py-1.5 px-2.5 rounded-xl bg-emerald-100/70 hover:bg-emerald-200/70 text-emerald-800 text-xs font-bold flex items-center gap-1 shadow-2xs active:scale-95 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>

              {contributions.length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  {contributions.map((contrib) => (
                    <div
                      key={contrib.id}
                      className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center gap-2 shadow-2xs animate-in fade-in"
                    >
                      {/* Contributor member select */}
                      <select
                        value={contrib.uid}
                        onChange={(e) => handleUpdateContribution(contrib.id, 'uid', e.target.value)}
                        className="flex-1 p-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                      >
                        {members.map((m) => (
                          <option key={m.uid} value={m.uid}>
                            {m.name} {m.uid === user?.uid ? '(You)' : ''}
                          </option>
                        ))}
                      </select>

                      {/* Contribution Amount */}
                      <div className="relative w-28 shrink-0">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">
                          ₹
                        </span>
                        <input
                          type="number"
                          step="any"
                          value={contrib.amount}
                          onChange={(e) => handleUpdateContribution(contrib.id, 'amount', e.target.value)}
                          placeholder="Amount"
                          className="w-full pl-6 pr-2 py-2 text-xs font-bold rounded-lg border border-slate-200 text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => handleRemoveContribution(contrib.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}

                  {/* Payment Breakdown helper */}
                  <div className="p-3 rounded-xl bg-white border border-slate-200/90 space-y-1.5 text-xs">
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Total Expense:</span>
                      <span className="font-bold text-slate-900">{formatINR(parsedTotalAmount)}</span>
                    </div>
                    <div className="flex justify-between items-center text-emerald-700 font-medium">
                      <span>Already Contributed:</span>
                      <span className="font-bold">{formatINR(totalContributionsAmount)}</span>
                    </div>
                    <div className="flex justify-between items-center pt-1.5 border-t border-slate-100 font-bold">
                      <span className="text-slate-700">Remaining to be paid by {payerMember?.name || 'Payer'}:</span>
                      <span className={isContributionOverTotal ? 'text-rose-600' : 'text-emerald-700'}>
                        {isContributionOverTotal ? 'Over total amount!' : formatINR(payerRemainingAmount)}
                      </span>
                    </div>
                  </div>

                  {isContributionOverTotal && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-bold text-rose-700 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Total contributions cannot exceed the total expense amount!</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-white border border-dashed border-slate-200 text-center">
                  <p className="text-[11px] text-slate-400">
                    If someone already gave ₹100 or ₹200 towards this bill, tap <span className="font-bold text-emerald-700">+ Add</span> above to log it.
                  </p>
                </div>
              )}
            </div>
          )}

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

              {/* Custom shares inputs if custom */}
              {splitType === 'custom' && (
                <div className="space-y-2 pt-1">
                  <span className="text-[11px] text-slate-500 font-medium">
                    Enter individual shares (must total {formatINR(parsedTotalAmount || 0)}):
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

          {/* ========================================================================= */}
          {/* LIVE CALCULATION PREVIEW BOX (FEATURE REQUIREMENT) */}
          {/* ========================================================================= */}
          {liveBreakdown && !isPrivate && parsedTotalAmount > 0 && (
            <div className="bg-slate-900 text-white rounded-2xl p-4 border border-slate-800 space-y-3 shadow-md">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold text-slate-200">Live Balance Preview</span>
                </div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  Result on Save
                </span>
              </div>

              {/* Summary overview */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                  <span className="text-[10px] text-slate-400 block">Total Expense</span>
                  <span className="font-extrabold text-white">{formatINR(liveBreakdown.totalAmount)}</span>
                </div>
                <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                  <span className="text-[10px] text-slate-400 block">Current Payer ({liveBreakdown.payerName})</span>
                  <span className="font-extrabold text-emerald-400">{formatINR(liveBreakdown.payerCurrentPayment)}</span>
                </div>
              </div>

              {/* Breakdown per person */}
              <div className="space-y-1.5 pt-1">
                {liveBreakdown.participantsBreakdown.map((item) => (
                  <div
                    key={item.uid}
                    className="flex items-center justify-between text-[11px] p-2 rounded-xl bg-white/5 border border-white/5"
                  >
                    <div>
                      <span className="font-bold text-slate-200">{item.name}</span>
                      <p className="text-[10px] text-slate-400">{item.reason}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`font-black text-xs block ${
                          item.net > 0.5
                            ? 'text-emerald-400'
                            : item.net < -0.5
                            ? 'text-rose-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {item.net > 0.5
                          ? `+${formatINR(item.net)}`
                          : item.net < -0.5
                          ? `-${formatINR(Math.abs(item.net))}`
                          : 'Settled'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Optional Notes / Description */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Description / Notes (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Bought from local market on discount"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
            />
          </div>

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
              disabled={loading || uploadingImage || isContributionOverTotal}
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
                  <span>{isEditMode ? 'Update Expense' : 'Save Expense'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

