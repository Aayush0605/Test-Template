import React, { useEffect, useState } from 'react';
import {
  Camera,
  Delete,
  Plus,
  X,
} from 'lucide-react';
import { t } from '../lib/i18n';
import { formatINR, rupeesToPaise, todayISO } from '../lib/money';
import {
  Language,
  Order,
  OutCategory,
  PaymentDirection,
  PaymentMethod,
  Person,
  PersonType,
} from '../types/apnaFlow';

interface AddMoneySheetProps {
  lang: Language;
  direction: PaymentDirection;
  people: Person[];
  orders: Order[];
  presetPersonId?: string;
  presetOrderId?: string;
  onClose: () => void;
  onQuickAddPerson: (input: { name: string; phone: string; type: PersonType }) => Promise<Person>;
  onSave: (input: {
    personId: string;
    orderId?: string;
    direction: PaymentDirection;
    amountPaise: number;
    method: PaymentMethod;
    category?: OutCategory;
    note?: string;
    date?: string;
    photoDataUrl?: string;
  }) => Promise<void>;
}

const CATEGORIES: OutCategory[] = [
  'fabric',
  'lining',
  'tailor',
  'rent',
  'electricity',
  'other',
];

const METHODS: PaymentMethod[] = ['cash', 'upi', 'card', 'bank'];

export const AddMoneySheet: React.FC<AddMoneySheetProps> = ({
  lang,
  direction,
  people,
  orders,
  presetPersonId,
  presetOrderId,
  onClose,
  onQuickAddPerson,
  onSave,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [amountText, setAmountText] = useState('');
  const [personId, setPersonId] = useState(presetPersonId ?? '');
  const [orderId, setOrderId] = useState(presetOrderId ?? '');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [category, setCategory] = useState<OutCategory>('fabric');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayISO());
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>();
  const [addingPerson, setAddingPerson] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const amountPaise = rupeesToPaise(amountText);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const pressKey = (key: string) => {
    if (key === 'back') {
      setAmountText((prev) => prev.slice(0, -1));
      return;
    }
    if (key === '.') {
      if (amountText.includes('.')) return;
      setAmountText((prev) => (prev ? `${prev}.` : '0.'));
      return;
    }
    setAmountText((prev) => {
      const next = `${prev}${key}`;
      const [, dec] = next.split('.');
      if (dec && dec.length > 2) return prev;
      if (next.replace('.', '').length > 9) return prev;
      return next;
    });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleCreateQuickPerson = async () => {
    if (!newName.trim()) return;
    const type: PersonType = direction === 'in' ? 'customer' : 'supplier';
    const created = await onQuickAddPerson({
      name: newName.trim(),
      phone: newPhone.trim(),
      type,
    });
    setPersonId(created.id);
    setAddingPerson(false);
    setNewName('');
    setNewPhone('');
    setStep(3);
  };

  const handleSubmit = async () => {
    if (amountPaise <= 0 || !personId) return;
    setSaving(true);
    try {
      await onSave({
        personId,
        orderId: orderId || undefined,
        direction,
        amountPaise,
        method,
        category: direction === 'out' ? category : undefined,
        note,
        date,
        photoDataUrl,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const personOrders = orders.filter((o) => o.personId === personId);
  const selectedPerson = people.find((p) => p.id === personId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F2029]/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={direction === 'in' ? t(lang, 'moneyIn') : t(lang, 'moneyOut')}
    >
      <div className="glass-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-h-[92vh] overflow-y-auto space-y-5 bg-[#F4FBFA]/95 dark:bg-[#132630]/95">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#24202E]/65 dark:text-[#F5F3FA]/65">
              {direction === 'in' ? t(lang, 'moneyIn') : t(lang, 'moneyOut')} · Step {step}/3
            </p>
            <h2 className="text-xl font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
              {step === 1
                ? t(lang, 'stepAmount')
                : step === 2
                ? t(lang, 'stepPerson')
                : t(lang, 'stepMethod')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="clay-neutral h-11 w-11 rounded-2xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Amount readout always visible */}
        <div className="rounded-2xl bg-white/80 dark:bg-[#0F2029]/60 border border-white dark:border-white/10 px-5 py-4 text-center">
          <p className="text-xs font-bold text-[#24202E]/60 dark:text-[#F5F3FA]/60">
            {direction === 'in' ? t(lang, 'inLabel') : t(lang, 'outLabel')}
            {selectedPerson ? ` · ${selectedPerson.name}` : ''}
          </p>
          <p className="mt-1 text-4xl font-extrabold text-[#24202E] dark:text-[#F5F3FA] tabular-nums tracking-tight">
            {amountText ? `₹${amountText}` : '₹0'}
          </p>
        </div>

        {/* STEP 1: Big Number Keypad */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => pressKey(k)}
                  aria-label={k === 'back' ? 'Backspace' : k}
                  className="clay-neutral min-h-[58px] rounded-2xl text-2xl font-extrabold flex items-center justify-center cursor-pointer select-none"
                >
                  {k === 'back' ? <Delete className="w-6 h-6" /> : k}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={amountPaise <= 0}
              onClick={() => setStep(personId ? 3 : 2)}
              className={`${
                direction === 'in' ? 'clay-mint' : 'clay-sky'
              } w-full min-h-[52px] rounded-2xl text-base font-extrabold disabled:opacity-45 cursor-pointer`}
            >
              Next: {personId ? t(lang, 'method') : t(lang, 'person')}
            </button>
          </div>
        )}

        {/* STEP 2: Pick Person */}
        {step === 2 && (
          <div className="space-y-3">
            {addingPerson ? (
              <div className="rounded-2xl bg-white/75 dark:bg-[#0F2029]/50 p-4 space-y-3 border border-white dark:border-white/10">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Name"
                  className="w-full min-h-[46px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-semibold text-[#24202E] dark:text-[#F5F3FA]"
                />
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Phone (optional)"
                  className="w-full min-h-[46px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-semibold text-[#24202E] dark:text-[#F5F3FA]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleCreateQuickPerson}
                    className="clay-mint flex-1 min-h-[44px] rounded-xl text-sm font-bold cursor-pointer"
                  >
                    {t(lang, 'save')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingPerson(false)}
                    className="clay-neutral min-h-[44px] px-4 rounded-xl text-sm font-bold cursor-pointer"
                  >
                    {t(lang, 'cancel')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAddingPerson(true)}
                className="clay-sky w-full min-h-[46px] rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t(lang, 'addPerson')}</span>
              </button>
            )}

            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {people.map((p) => {
                const selected = p.id === personId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPersonId(p.id);
                      setOrderId('');
                      setStep(3);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#A8E6CF] text-[#24202E]'
                        : 'bg-white/75 dark:bg-[#0F2029]/45 text-[#24202E] dark:text-[#F5F3FA] hover:bg-white dark:hover:bg-[#0F2029]/75'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-extrabold">{p.name}</p>
                      <p className="text-xs opacity-75 capitalize">
                        {p.type}
                        {p.phone ? ` · ${p.phone}` : ''}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setStep(1)}
              className="clay-neutral w-full min-h-[46px] rounded-2xl text-sm font-bold cursor-pointer"
            >
              Back
            </button>
          </div>
        )}

        {/* STEP 3: Cash / UPI / Category / Optional Note & Photo */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-[#24202E]/70 dark:text-[#F5F3FA]/70 mb-2">
                {t(lang, 'method')}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`min-h-[48px] rounded-2xl text-sm font-extrabold uppercase cursor-pointer ${
                      method === m ? 'clay-mint' : 'clay-neutral'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {method === 'upi' && (
                <p className="mt-2 text-xs font-semibold text-[#8C5200] dark:text-[#FDE68A]">
                  Marked as &quot;{t(lang, 'waitingBank')}&quot; until you confirm it in your bank app.
                </p>
              )}
            </div>

            {direction === 'out' && (
              <div>
                <p className="text-xs font-bold text-[#24202E]/70 dark:text-[#F5F3FA]/70 mb-2">
                  {t(lang, 'category')}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`min-h-[42px] rounded-xl text-xs font-bold capitalize cursor-pointer ${
                        category === cat ? 'clay-sky' : 'clay-neutral'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {personOrders.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-[#24202E]/70 dark:text-[#F5F3FA]/70 mb-1.5">
                  Link to Order (optional)
                </label>
                <select
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3 text-sm font-semibold text-[#24202E] dark:text-[#F5F3FA]"
                >
                  <option value="">General entry (no order)</option>
                  {personOrders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.item} ({formatINR(o.totalPaise)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-label="Date"
                className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3 text-sm font-semibold text-[#24202E] dark:text-[#F5F3FA]"
              />
              <label className="clay-neutral min-h-[44px] rounded-xl px-3 flex items-center justify-center gap-2 text-xs font-bold cursor-pointer">
                <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{photoDataUrl ? 'Photo attached' : t(lang, 'photoOptional')}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
            </div>

            {photoDataUrl && (
              <div className="relative rounded-2xl overflow-hidden border border-[#24202E]/15 dark:border-white/15 max-h-36">
                <img
                  src={photoDataUrl}
                  alt="Attached receipt or UPI screenshot"
                  referrerPolicy="no-referrer"
                  className="w-full h-36 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl(undefined)}
                  className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                  aria-label="Remove photo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t(lang, 'noteOptional')}
              className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-semibold text-[#24202E] dark:text-[#F5F3FA]"
            />

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="clay-neutral min-h-[52px] px-4 rounded-2xl text-sm font-bold cursor-pointer"
              >
                {t(lang, 'person')}
              </button>
              <button
                type="button"
                disabled={saving || amountPaise <= 0 || !personId}
                onClick={handleSubmit}
                className={`${
                  direction === 'in' ? 'clay-mint' : 'clay-sky'
                } flex-1 min-h-[52px] rounded-2xl text-base font-extrabold disabled:opacity-45 cursor-pointer`}
              >
                {saving ? 'Saving...' : `${t(lang, 'save')} ${formatINR(amountPaise)}`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
