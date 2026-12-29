import React, { useMemo, useState } from 'react';
import { Phone, Plus, Search, X } from 'lucide-react';
import { t } from '../lib/i18n';
import { computeOrderMetrics, formatINR, formatShortDate } from '../lib/money';
import { Language, Order, Payment, Person, PersonType } from '../types/apnaFlow';

interface PeopleViewProps {
  lang: Language;
  people: Person[];
  orders: Order[];
  payments: Payment[];
  onAddPerson: (input: {
    name: string;
    phone: string;
    type: PersonType;
    measurements?: string;
    notes?: string;
  }) => Promise<Person>;
  onUpdatePerson: (id: string, patch: Partial<Person>) => Promise<void>;
}

export const PeopleView: React.FC<PeopleViewProps> = ({
  lang,
  people,
  orders,
  payments,
  onAddPerson,
  onUpdatePerson,
}) => {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<PersonType | 'all'>('all');
  const [editing, setEditing] = useState<Person | null>(null);
  const [creating, setCreating] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [type, setType] = useState<PersonType>('customer');
  const [measurements, setMeasurements] = useState('');
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return people.filter((p) => {
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      if (q && !`${p.name} ${p.phone} ${p.measurements}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [people, query, typeFilter]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setType('customer');
    setMeasurements('');
    setNotes('');
    setCreating(true);
  };

  const openEdit = (p: Person) => {
    setCreating(false);
    setEditing(p);
    setName(p.name);
    setPhone(p.phone);
    setType(p.type);
    setMeasurements(p.measurements);
    setNotes(p.notes);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      await onUpdatePerson(editing.id, { name, phone, type, measurements, notes });
      setEditing(null);
    } else {
      await onAddPerson({ name, phone, type, measurements, notes });
      setCreating(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#24202E]/45 dark:text-[#F5F3FA]/45 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, phone, measurements..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl border border-[#24202E]/15 dark:border-white/15 bg-white/85 dark:bg-[#0F2029]/70 text-sm font-semibold text-[#24202E] dark:text-[#F5F3FA]"
            />
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="clay-mint min-h-[44px] px-4 rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{t(lang, 'addPerson')}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'customer', 'supplier', 'tailor'] as const).map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => setTypeFilter(tp)}
              className={`min-h-[38px] px-3.5 rounded-2xl text-xs font-extrabold capitalize cursor-pointer whitespace-nowrap ${
                typeFilter === tp ? 'clay-sky' : 'clay-neutral'
              }`}
            >
              {tp === 'all' ? t(lang, 'allOrders') : t(lang, tp)}
            </button>
          ))}
        </div>
      </div>

      {/* People cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((p) => {
          const pOrders = orders.filter((o) => o.personId === p.id);
          const pendingBalance = pOrders.reduce(
            (sum, o) => sum + Math.max(0, computeOrderMetrics(o, payments).balancePaise),
            0
          );

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => openEdit(p)}
              className="glass-card rounded-3xl p-5 text-left space-y-2.5 hover:bg-white/85 dark:hover:bg-[#1a3442]/80 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
                    {p.name}
                  </h3>
                  <p className="text-xs font-bold text-[#24202E]/65 dark:text-[#F5F3FA]/65 capitalize flex items-center gap-1.5 mt-0.5">
                    <span>{t(lang, p.type)}</span>
                    {p.phone && (
                      <>
                        <span aria-hidden="true">·</span>
                        <Phone className="w-3 h-3" aria-hidden="true" />
                        <span className="tabular-nums">{p.phone}</span>
                      </>
                    )}
                  </p>
                </div>
                {p.type === 'customer' && (
                  <div className="text-right tabular-nums shrink-0">
                    <p className="text-[11px] font-bold text-[#24202E]/60 dark:text-[#F5F3FA]/60">
                      {t(lang, 'balance')}
                    </p>
                    <p
                      className={`text-sm font-extrabold ${
                        pendingBalance > 0
                          ? 'text-[#8E2A2A] dark:text-[#FCA5A5]'
                          : 'text-[#11654E] dark:text-[#A8E6CF]'
                      }`}
                    >
                      {formatINR(pendingBalance)}
                    </p>
                  </div>
                )}
              </div>

              {p.measurements && (
                <p className="text-xs font-medium text-[#24202E]/75 dark:text-[#F5F3FA]/75 rounded-2xl bg-white/60 dark:bg-[#0F2029]/45 px-3 py-2 border border-white/70 dark:border-white/10">
                  <strong className="font-extrabold">{t(lang, 'measurements')}:</strong>{' '}
                  {p.measurements}
                </p>
              )}

              {pOrders.length > 0 && (
                <p className="text-xs font-semibold text-[#24202E]/65 dark:text-[#F5F3FA]/65 tabular-nums">
                  {pOrders.length} order{pOrders.length === 1 ? '' : 's'} · Latest:{' '}
                  {pOrders[0].item} ({formatShortDate(pOrders[0].deliveryDate)})
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Add / Edit modal */}
      {(creating || editing) && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F2029]/55 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="glass-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 bg-[#F4FBFA]/95 dark:bg-[#132630]/95 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
                {editing ? editing.name : t(lang, 'addPerson')}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
                aria-label="Close"
                className="clay-neutral h-11 w-11 rounded-2xl flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['customer', 'supplier', 'tailor'] as PersonType[]).map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setType(tp)}
                  className={`min-h-[42px] rounded-xl text-xs font-extrabold capitalize cursor-pointer ${
                    type === tp ? 'clay-mint' : 'clay-neutral'
                  }`}
                >
                  {t(lang, tp)}
                </button>
              ))}
            </div>

            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-semibold"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone number (for WhatsApp)"
              className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-semibold"
            />
            <textarea
              rows={2}
              value={measurements}
              onChange={(e) => setMeasurements(e.target.value)}
              placeholder="Measurements (bust, waist, length, sleeve...)"
              className="w-full rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 py-2.5 text-sm font-medium"
            />
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes (optional)"
              className="w-full rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 py-2.5 text-sm font-medium"
            />

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
                className="clay-neutral min-h-[48px] px-5 rounded-2xl text-sm font-bold cursor-pointer"
              >
                {t(lang, 'cancel')}
              </button>
              <button
                type="submit"
                className="clay-mint flex-1 min-h-[48px] rounded-2xl text-base font-extrabold cursor-pointer"
              >
                {t(lang, 'save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
