import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { t } from '../lib/i18n';
import { formatINR, formatShortDate, rupeesToPaise, todayISO } from '../lib/money';
import { DayCheck, Language, Payment, Person } from '../types/apnaFlow';

interface CashCheckViewProps {
  lang: Language;
  defaultOpeningCashPaise: number;
  people: Person[];
  payments: Payment[];
  dayChecks: DayCheck[];
  onToggleSeenInBank: (paymentId: string) => void;
  onSaveDayCheck: (input: {
    date: string;
    openingCashPaise: number;
    expectedCashPaise: number;
    countedCashPaise: number;
    unverifiedUpiCount: number;
    note: string;
  }) => Promise<DayCheck>;
}

export const CashCheckView: React.FC<CashCheckViewProps> = ({
  lang,
  defaultOpeningCashPaise,
  people,
  payments,
  dayChecks,
  onToggleSeenInBank,
  onSaveDayCheck,
}) => {
  const [date, setDate] = useState(todayISO());
  const [openingText, setOpeningText] = useState(
    String((defaultOpeningCashPaise / 100).toFixed(0))
  );
  const [countedText, setCountedText] = useState('');
  const [note, setNote] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  const personMap = useMemo(
    () => new Map<string, Person>(people.map((p) => [p.id, p])),
    [people]
  );

  const activeDay = useMemo(
    () => payments.filter((p) => !p.cancelled && p.date === date),
    [payments, date]
  );

  const cashInPaise = activeDay
    .filter((p) => p.direction === 'in' && p.method === 'cash')
    .reduce((s, p) => s + p.amountPaise, 0);
  const cashOutPaise = activeDay
    .filter((p) => p.direction === 'out' && p.method === 'cash')
    .reduce((s, p) => s + p.amountPaise, 0);

  const openingPaise = rupeesToPaise(openingText);
  const expectedPaise = openingPaise + cashInPaise - cashOutPaise;
  const hasCount = countedText.trim() !== '';
  const countedPaise = rupeesToPaise(countedText);
  const diffPaise = countedPaise - expectedPaise;

  const unverifiedUpi = useMemo(
    () => payments.filter((p) => !p.cancelled && p.method === 'upi' && !p.seenInBank),
    [payments]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasCount) return;
    await onSaveDayCheck({
      date,
      openingCashPaise: openingPaise,
      expectedCashPaise: expectedPaise,
      countedCashPaise: countedPaise,
      unverifiedUpiCount: unverifiedUpi.length,
      note,
    });
    setSavedBanner(true);
    setNote('');
    setTimeout(() => setSavedBanner(false), 2500);
  };

  return (
    <div className="space-y-5">
      {/* Evening Cash Drawer Check */}
      <form onSubmit={handleSave} className="glass-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
              {t(lang, 'eveningCashCheck')}
            </h1>
            <p className="text-xs font-medium text-[#24202E]/65 dark:text-[#F5F3FA]/65">
              Expected = Opening Cash + Cash In − Cash Out
            </p>
          </div>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Check date"
            className="min-h-[42px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3 text-sm font-semibold"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75 mb-1.5">
              {t(lang, 'openingCash')} (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={openingText}
              onChange={(e) => setOpeningText(e.target.value)}
              className="w-full min-h-[48px] rounded-2xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-4 text-lg font-extrabold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75 mb-1.5">
              {t(lang, 'countedCash')} (₹)
            </label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={countedText}
              onChange={(e) => setCountedText(e.target.value)}
              placeholder="Type drawer total"
              className="w-full min-h-[48px] rounded-2xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-4 text-lg font-extrabold tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl bg-white/65 dark:bg-[#0F2029]/45 p-4 border border-white/70 dark:border-white/10 text-center tabular-nums">
          <div>
            <p className="text-[11px] font-bold text-[#24202E]/60 dark:text-[#F5F3FA]/60">
              Cash {t(lang, 'inLabel')}
            </p>
            <p className="text-base font-extrabold text-[#11654E] dark:text-[#A8E6CF]">
              +{formatINR(cashInPaise)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#24202E]/60 dark:text-[#F5F3FA]/60">
              Cash {t(lang, 'outLabel')}
            </p>
            <p className="text-base font-extrabold text-[#7A351E] dark:text-[#FBC4B0]">
              −{formatINR(cashOutPaise)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#24202E]/60 dark:text-[#F5F3FA]/60">
              {t(lang, 'expectedCash')}
            </p>
            <p className="text-base font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
              {formatINR(expectedPaise)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#24202E]/60 dark:text-[#F5F3FA]/60">
              {t(lang, 'difference')}
            </p>
            <p
              className={`text-base font-extrabold ${
                !hasCount
                  ? 'text-[#24202E]/45 dark:text-[#F5F3FA]/45'
                  : diffPaise === 0
                  ? 'text-[#11654E] dark:text-[#A8E6CF]'
                  : 'text-[#8E2A2A] dark:text-[#FCA5A5]'
              }`}
            >
              {hasCount ? `${diffPaise > 0 ? '+' : ''}${formatINR(diffPaise)}` : '—'}
            </p>
          </div>
        </div>

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional note (e.g., ₹200 loose change left)"
          className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-semibold"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          {savedBanner ? (
            <span className="text-sm font-extrabold text-[#11654E] dark:text-[#A8E6CF]">
              Cash check saved for {formatShortDate(date)}
            </span>
          ) : (
            <span className="text-xs font-semibold text-[#24202E]/65 dark:text-[#F5F3FA]/65">
              {unverifiedUpi.length} {t(lang, 'unverifiedUpi')}
            </span>
          )}
          <button
            type="submit"
            className="clay-mint min-h-[48px] px-6 rounded-2xl text-sm font-extrabold cursor-pointer whitespace-nowrap"
          >
            {t(lang, 'saveDayCheck')}
          </button>
        </div>
      </form>

      {/* Flagged UPI entries waiting bank confirmation */}
      <section className="glass-card rounded-3xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#24202E]/10 dark:border-white/10 flex items-center gap-2.5">
          <Clock className="w-4 h-4 text-[#8C5200] dark:text-[#FDE68A]" />
          <h2 className="text-base font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
            {t(lang, 'unverifiedUpi')} ({unverifiedUpi.length})
          </h2>
        </div>

        {unverifiedUpi.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm font-bold text-[#11654E] dark:text-[#A8E6CF]">
            All UPI entries are confirmed in bank.
          </div>
        ) : (
          <div className="divide-y divide-[#24202E]/8 dark:divide-white/8">
            {unverifiedUpi.map((p) => (
              <div
                key={p.id}
                className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
                    {personMap.get(p.personId)?.name ?? 'Customer'} ·{' '}
                    <span className="tabular-nums">{formatINR(p.amountPaise)}</span>
                  </p>
                  <p className="text-xs font-medium text-[#24202E]/65 dark:text-[#F5F3FA]/65">
                    {formatShortDate(p.date)} · {p.direction === 'in' ? t(lang, 'inLabel') : t(lang, 'outLabel')} · UPI {p.note ? `· ${p.note}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSeenInBank(p.id)}
                  className="clay-mint min-h-[42px] px-4 rounded-2xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t(lang, 'markSeen')}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Past checks */}
      {dayChecks.length > 0 && (
        <section className="glass-card rounded-3xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-[#24202E]/10 dark:border-white/10">
            <h2 className="text-base font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
              Saved Checks
            </h2>
          </div>
          <div className="divide-y divide-[#24202E]/8 dark:divide-white/8">
            {dayChecks.map((dc) => (
              <div
                key={dc.id}
                className="px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold tabular-nums"
              >
                <div>
                  <span className="font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
                    {formatShortDate(dc.date)}
                  </span>
                  <span className="text-[#24202E]/65 dark:text-[#F5F3FA]/65">
                    {' '}· Expected {formatINR(dc.expectedCashPaise)} · Counted {formatINR(dc.countedCashPaise)}
                  </span>
                </div>
                <span
                  className={
                    dc.differencePaise === 0
                      ? 'font-extrabold text-[#11654E] dark:text-[#A8E6CF]'
                      : 'font-extrabold text-[#8E2A2A] dark:text-[#FCA5A5]'
                  }
                >
                  {dc.differencePaise === 0
                    ? 'Matched'
                    : `${t(lang, 'difference')} ${dc.differencePaise > 0 ? '+' : ''}${formatINR(dc.differencePaise)}`}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
