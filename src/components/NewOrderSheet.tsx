import React, { useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { t } from '../lib/i18n';
import { addDaysISO, rupeesToPaise, todayISO } from '../lib/money';
import { Language, PaymentMethod, Person, PersonType } from '../types/apnaFlow';

interface NewOrderSheetProps {
  lang: Language;
  people: Person[];
  onClose: () => void;
  onQuickAddPerson: (input: { name: string; phone: string; type: PersonType }) => Promise<Person>;
  onSave: (input: {
    personId: string;
    item: string;
    designNotes?: string;
    totalPaise: number;
    advancePaise?: number;
    advanceMethod?: PaymentMethod;
    deliveryDate: string;
    dueDate: string;
    photoDataUrl?: string;
  }) => Promise<void>;
}

export const NewOrderSheet: React.FC<NewOrderSheetProps> = ({
  lang,
  people,
  onClose,
  onQuickAddPerson,
  onSave,
}) => {
  const customers = people.filter((p) => p.type === 'customer');
  const [personId, setPersonId] = useState(customers[0]?.id ?? '');
  const [creatingCustomer, setCreatingCustomer] = useState(customers.length === 0);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [item, setItem] = useState('');
  const [totalText, setTotalText] = useState('');
  const [advanceText, setAdvanceText] = useState('');
  const [advanceMethod, setAdvanceMethod] = useState<PaymentMethod>('cash');
  const [deliveryDate, setDeliveryDate] = useState(addDaysISO(todayISO(), 5));
  const [dueDate, setDueDate] = useState(addDaysISO(todayISO(), 5));
  const [designNotes, setDesignNotes] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalPaise = rupeesToPaise(totalText);
    if (!item.trim() || totalPaise <= 0) return;

    setSaving(true);
    try {
      let targetPersonId = personId;
      if (creatingCustomer && newCustomerName.trim()) {
        const created = await onQuickAddPerson({
          name: newCustomerName.trim(),
          phone: newCustomerPhone.trim(),
          type: 'customer',
        });
        targetPersonId = created.id;
      }
      if (!targetPersonId) {
        setSaving(false);
        return;
      }

      await onSave({
        personId: targetPersonId,
        item: item.trim(),
        designNotes,
        totalPaise,
        advancePaise: rupeesToPaise(advanceText),
        advanceMethod,
        deliveryDate,
        dueDate,
        photoDataUrl,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F2029]/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'newOrder')}
    >
      <form
        onSubmit={handleSubmit}
        className="glass-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-h-[92vh] overflow-y-auto space-y-4 bg-[#F4FBFA]/95 dark:bg-[#132630]/95"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
            {t(lang, 'newOrder')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="clay-neutral h-11 w-11 rounded-2xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Customer picker or quick-create */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75">
              {t(lang, 'customer')}
            </label>
            <button
              type="button"
              onClick={() => setCreatingCustomer((v) => !v)}
              className="text-xs font-extrabold text-[#11654E] dark:text-[#A8E6CF] hover:underline cursor-pointer"
            >
              {creatingCustomer ? 'Pick existing' : '+ New customer'}
            </button>
          </div>
          {creatingCustomer ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={newCustomerName}
                onChange={(e) => setNewCustomerName(e.target.value)}
                placeholder="Customer name"
                className="min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3 text-sm font-semibold"
              />
              <input
                type="tel"
                value={newCustomerPhone}
                onChange={(e) => setNewCustomerPhone(e.target.value)}
                placeholder="Phone (WhatsApp)"
                className="min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3 text-sm font-semibold"
              />
            </div>
          ) : (
            <select
              value={personId}
              onChange={(e) => setPersonId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3 text-sm font-semibold"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.phone ? `· ${c.phone}` : ''}
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75 mb-1.5">
            Item
          </label>
          <input
            type="text"
            required
            value={item}
            onChange={(e) => setItem(e.target.value)}
            placeholder="e.g., Silk Saree Blouse, Bridal Lehenga"
            className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-semibold"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75 mb-1.5">
              Total (₹)
            </label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={totalText}
              onChange={(e) => setTotalText(e.target.value)}
              placeholder="3500"
              className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75 mb-1.5">
              {t(lang, 'advance')} (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={advanceText}
              onChange={(e) => setAdvanceText(e.target.value)}
              placeholder="0"
              className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-bold tabular-nums"
            />
          </div>
        </div>

        {rupeesToPaise(advanceText) > 0 && (
          <div className="flex items-center gap-2">
            {(['cash', 'upi', 'card', 'bank'] as PaymentMethod[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setAdvanceMethod(m)}
                className={`flex-1 min-h-[40px] rounded-xl text-xs font-extrabold uppercase cursor-pointer ${
                  advanceMethod === m ? 'clay-mint' : 'clay-neutral'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75 mb-1.5">
              {t(lang, 'delivery')}
            </label>
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75 mb-1.5">
              {t(lang, 'paymentDue')}
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3 text-sm font-semibold"
            />
          </div>
        </div>

        <textarea
          rows={2}
          value={designNotes}
          onChange={(e) => setDesignNotes(e.target.value)}
          placeholder="Design notes (optional)"
          className="w-full rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 py-2.5 text-sm font-medium"
        />

        <label className="clay-neutral w-full min-h-[44px] rounded-xl px-3 flex items-center justify-center gap-2 text-xs font-bold cursor-pointer">
          <Camera className="w-4 h-4 shrink-0" />
          <span>{photoDataUrl ? 'Order slip photo attached' : 'Attach order slip photo (optional)'}</span>
          <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
        </label>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="clay-neutral min-h-[50px] px-5 rounded-2xl text-sm font-bold cursor-pointer"
          >
            {t(lang, 'cancel')}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="clay-mint flex-1 min-h-[50px] rounded-2xl text-base font-extrabold disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : t(lang, 'save')}
          </button>
        </div>
      </form>
    </div>
  );
};
