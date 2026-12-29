import React, { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import { t } from '../lib/i18n';
import {
  computeOrderMetrics,
  daysDiffFromToday,
  formatINR,
  formatShortDate,
  todayISO,
} from '../lib/money';
import {
  AppRoute,
  Language,
  Order,
  Payment,
  Person,
  PhotoRecord,
} from '../types/apnaFlow';

interface HomeViewProps {
  lang: Language;
  people: Person[];
  orders: Order[];
  payments: Payment[];
  photos: PhotoRecord[];
  onAddMoney: (direction: 'in' | 'out') => void;
  onNewOrder: () => void;
  onNavigate: (route: AppRoute) => void;
  onToggleSeenInBank: (paymentId: string) => void;
  onCancelPayment: (paymentId: string) => void;
  onRestorePayment: (paymentId: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  lang,
  people,
  orders,
  payments,
  photos,
  onAddMoney,
  onNewOrder,
  onNavigate,
  onToggleSeenInBank,
  onCancelPayment,
  onRestorePayment,
}) => {
  const today = todayISO();

  const personMap = useMemo(
    () => new Map<string, Person>(people.map((p) => [p.id, p])),
    [people]
  );

  const photoMap = useMemo(() => {
    const m = new Map<string, PhotoRecord>();
    for (const ph of photos) {
      if (ph.targetType === 'payment' && !m.has(ph.targetId)) {
        m.set(ph.targetId, ph);
      }
    }
    return m;
  }, [photos]);

  const stats = useMemo(() => {
    const active = payments.filter((p) => !p.cancelled);
    const todayInPaise = active
      .filter((p) => p.date === today && p.direction === 'in')
      .reduce((s, p) => s + p.amountPaise, 0);
    const todayOutPaise = active
      .filter((p) => p.date === today && p.direction === 'out')
      .reduce((s, p) => s + p.amountPaise, 0);

    let theyOwePaise = 0;
    let lateCount = 0;
    for (const order of orders) {
      const { balancePaise } = computeOrderMetrics(order, payments);
      if (balancePaise > 0) {
        theyOwePaise += balancePaise;
        if (daysDiffFromToday(order.dueDate) < 0) lateCount += 1;
      }
    }

    // Track unverified UPI payments waiting bank check
    const waitingUpi = active.filter((p) => p.method === 'upi' && !p.seenInBank);

    // Payable marker (sum of unpaid supplier/tailor general orders if negative or explicit out-pending; show recent supplier/tailor out balance)
    const weOwePaise = payments
      .filter(
        (p) =>
          !p.cancelled &&
          p.direction === 'in' &&
          (personMap.get(p.personId)?.type === 'supplier' ||
            personMap.get(p.personId)?.type === 'tailor')
      )
      .reduce((s, p) => s + p.amountPaise, 0);

    return { todayInPaise, todayOutPaise, theyOwePaise, lateCount, waitingUpi, weOwePaise };
  }, [payments, orders, today, personMap]);

  const recent = payments.slice(0, 8);

  return (
    <div className="space-y-5">
      {/* Main Today glass summary — mirrors UI-DESIGN.md cleanly */}
      <section className="glass-card rounded-3xl p-5 sm:p-7 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#24202E] dark:text-[#F5F3FA]">
            {t(lang, 'today')}
          </h1>
          <span className="text-sm font-semibold text-[#24202E]/65 dark:text-[#F5F3FA]/70 tabular-nums">
            {formatShortDate(today)}
          </span>
        </div>

        {/* In & Out */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white/65 dark:bg-[#0F2029]/45 p-4 border border-white/75 dark:border-white/10">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#11654E] dark:text-[#A8E6CF]">
              <ArrowDownLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t(lang, 'inLabel')}</span>
            </div>
            <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#24202E] dark:text-[#F5F3FA] tabular-nums">
              {formatINR(stats.todayInPaise)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/65 dark:bg-[#0F2029]/45 p-4 border border-white/75 dark:border-white/10">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#7A351E] dark:text-[#FBC4B0]">
              <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t(lang, 'outLabel')}</span>
            </div>
            <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#24202E] dark:text-[#F5F3FA] tabular-nums">
              {formatINR(stats.todayOutPaise)}
            </p>
          </div>
        </div>

        {/* They owe us / We owe */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('dues')}
            className="flex items-center justify-between gap-3 rounded-2xl bg-white/60 dark:bg-[#0F2029]/40 px-4 py-3.5 text-left border border-white/70 dark:border-white/10 hover:bg-white/85 dark:hover:bg-[#0F2029]/65 transition-colors cursor-pointer"
          >
            <div>
              <p className="text-sm font-semibold text-[#24202E]/75 dark:text-[#F5F3FA]/75">
                {t(lang, 'theyOweUs')}
              </p>
              <p className="text-xl font-extrabold text-[#24202E] dark:text-[#F5F3FA] tabular-nums">
                {formatINR(stats.theyOwePaise)}
              </p>
            </div>
            <span className="text-xs font-bold text-[#8E2A2A] dark:text-[#FCA5A5] tabular-nums whitespace-nowrap">
              {t(lang, 'late')}: {stats.lateCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dues')}
            className="flex items-center justify-between gap-3 rounded-2xl bg-white/60 dark:bg-[#0F2029]/40 px-4 py-3.5 text-left border border-white/70 dark:border-white/10 hover:bg-white/85 dark:hover:bg-[#0F2029]/65 transition-colors cursor-pointer"
          >
            <div>
              <p className="text-sm font-semibold text-[#24202E]/75 dark:text-[#F5F3FA]/75">
                {t(lang, 'weOwe')}
              </p>
              <p className="text-xl font-extrabold text-[#24202E] dark:text-[#F5F3FA] tabular-nums">
                {formatINR(stats.weOwePaise)}
              </p>
            </div>
            <span className="text-xs font-bold text-[#24202E]/65 dark:text-[#F5F3FA]/65 whitespace-nowrap">
              {t(lang, 'supplier')} · {t(lang, 'tailor')}
            </span>
          </button>
        </div>

        {/* Primary Big Clay Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <button
            type="button"
            onClick={() => onAddMoney('in')}
            className="clay-mint min-h-[54px] rounded-2xl px-4 py-3 flex items-center justify-center gap-2 text-base font-extrabold cursor-pointer whitespace-nowrap"
          >
            <ArrowDownLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>+ {t(lang, 'moneyIn')}</span>
          </button>

          <button
            type="button"
            onClick={() => onAddMoney('out')}
            className="clay-sky min-h-[54px] rounded-2xl px-4 py-3 flex items-center justify-center gap-2 text-base font-extrabold cursor-pointer whitespace-nowrap"
          >
            <ArrowUpRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>− {t(lang, 'moneyOut')}</span>
          </button>

          <button
            type="button"
            onClick={onNewOrder}
            className="clay-neutral min-h-[54px] rounded-2xl px-4 py-3 flex items-center justify-center gap-2 text-base font-extrabold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t(lang, 'newOrder')}</span>
          </button>
        </div>
      </section>

      {/* Bank verification alert row when unverified UPI screenshots exist */}
      {stats.waitingUpi.length > 0 && (
        <section className="glass-card rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#B8DDF8]/75 text-[#24202E] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
                {stats.waitingUpi.length} {t(lang, 'unverifiedUpi')}
              </p>
              <p className="text-xs font-medium text-[#24202E]/70 dark:text-[#F5F3FA]/70">
                A screenshot is not proof of payment — confirm inside bank app first.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('cash')}
            className="clay-sky min-h-[44px] px-4 py-2 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Wallet className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t(lang, 'navCash')}</span>
          </button>
        </section>
      )}

      {/* Recent Ledger Entries */}
      <section className="glass-card rounded-3xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 flex items-center justify-between border-b border-[#24202E]/10 dark:border-white/10">
          <h2 className="text-base font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
            {t(lang, 'recentEntries')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="text-xs font-bold text-[#24202E]/75 dark:text-[#A8E6CF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(lang, 'navReports')}
          </button>
        </div>

        {recent.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-bold text-[#24202E] dark:text-[#F5F3FA]">
              No entries yet
            </p>
            <p className="mt-1 text-xs text-[#24202E]/65 dark:text-[#F5F3FA]/65">
              Tap + Money In or − Money Out to record today&apos;s first payment.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#24202E]/8 dark:divide-white/8">
            {recent.map((pay) => {
              const person = personMap.get(pay.personId);
              const photo = photoMap.get(pay.id);
              const isIn = pay.direction === 'in';
              const needsBankCheck = pay.method === 'upi' && !pay.seenInBank && !pay.cancelled;

              return (
                <div
                  key={pay.id}
                  className={`px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    pay.cancelled ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        pay.cancelled
                          ? 'bg-slate-200 dark:bg-slate-700 text-[#24202E] dark:text-[#F5F3FA]'
                          : isIn
                          ? 'bg-[#A8E6CF] text-[#24202E]'
                          : 'bg-[#B8DDF8] text-[#24202E]'
                      }`}
                    >
                      {isIn ? (
                        <ArrowDownLeft className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5" aria-hidden="true" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p
                        className={`text-sm font-extrabold text-[#24202E] dark:text-[#F5F3FA] truncate ${
                          pay.cancelled ? 'line-through' : ''
                        }`}
                      >
                        {person?.name ?? 'Walk-in'}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-[#24202E]/70 dark:text-[#F5F3FA]/70 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span className="font-bold">
                          {pay.cancelled
                            ? t(lang, 'cancelled')
                            : isIn
                            ? t(lang, 'inLabel')
                            : t(lang, 'outLabel')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="uppercase">{pay.method}</span>
                        {pay.category && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize">{pay.category}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatShortDate(pay.date)}</span>
                        {photo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <ImageIcon className="w-3 h-3" aria-hidden="true" />
                              Photo
                            </span>
                          </>
                        )}
                      </p>
                      {pay.note && (
                        <p className="mt-0.5 text-xs text-[#24202E]/65 dark:text-[#F5F3FA]/65 truncate">
                          {pay.note}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0 shrink-0">
                    <div className="text-left sm:text-right">
                      <p
                        className={`text-base font-extrabold tabular-nums ${
                          pay.cancelled
                            ? 'line-through text-[#24202E]/60 dark:text-[#F5F3FA]/60'
                            : 'text-[#24202E] dark:text-[#F5F3FA]'
                        }`}
                      >
                        {isIn ? '+' : '−'}
                        {formatINR(pay.amountPaise)}
                      </p>
                      {!pay.cancelled && pay.method === 'upi' && (
                        <p
                          className={`text-[11px] font-bold ${
                            pay.seenInBank
                              ? 'text-[#11654E] dark:text-[#A8E6CF]'
                              : 'text-[#8C5200] dark:text-[#FDE68A]'
                          }`}
                        >
                          {pay.seenInBank ? t(lang, 'seenInBank') : t(lang, 'waitingBank')}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {needsBankCheck && (
                        <button
                          type="button"
                          onClick={() => onToggleSeenInBank(pay.id)}
                          className="clay-mint min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t(lang, 'markSeen')}</span>
                        </button>
                      )}

                      {pay.cancelled ? (
                        <button
                          type="button"
                          onClick={() => onRestorePayment(pay.id)}
                          className="clay-neutral min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t(lang, 'undo')}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onCancelPayment(pay.id)}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#24202E]/65 dark:text-[#F5F3FA]/65 hover:bg-[#24202E]/8 dark:hover:bg-white/10 cursor-pointer whitespace-nowrap"
                        >
                          {t(lang, 'cancel')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
