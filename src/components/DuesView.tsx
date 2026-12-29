import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, MessageCircle } from 'lucide-react';
import { buildReminderMessage, t } from '../lib/i18n';
import {
  buildWhatsAppUrl,
  computeOrderMetrics,
  daysDiffFromToday,
  formatINR,
  formatShortDate,
} from '../lib/money';
import { Language, Order, Payment, Person, ReminderRecord } from '../types/apnaFlow';

interface DuesViewProps {
  lang: Language;
  people: Person[];
  orders: Order[];
  payments: Payment[];
  reminders: ReminderRecord[];
  onTakePayment: (order: Order) => void;
  onPayVendor: (person: Person) => void;
  onLogReminder: (orderId: string, message: string) => void;
}

export const DuesView: React.FC<DuesViewProps> = ({
  lang,
  people,
  orders,
  payments,
  reminders,
  onTakePayment,
  onPayVendor,
  onLogReminder,
}) => {
  const [tab, setTab] = useState<'collect' | 'pay'>('collect');

  const personMap = useMemo(
    () => new Map<string, Person>(people.map((p) => [p.id, p])),
    [people]
  );

  const lastReminderMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of reminders) {
      const prev = m.get(r.orderId);
      if (!prev || r.date > prev) m.set(r.orderId, r.date);
    }
    return m;
  }, [reminders]);

  const dueOrders = useMemo(() => {
    return orders
      .map((order) => ({
        order,
        ...computeOrderMetrics(order, payments),
        diffDays: daysDiffFromToday(order.dueDate),
      }))
      .filter((x) => x.balancePaise > 0)
      .sort((a, b) => a.order.dueDate.localeCompare(b.order.dueDate)); // Oldest first!
  }, [orders, payments]);

  const lateList = dueOrders.filter((x) => x.diffDays < 0);
  const todayList = dueOrders.filter((x) => x.diffDays === 0);
  const soonList = dueOrders.filter((x) => x.diffDays > 0);

  const vendors = people.filter((p) => p.type === 'supplier' || p.type === 'tailor');

  const renderGroup = (title: string, items: typeof dueOrders, toneClass: string) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2.5">
        <h3 className={`text-sm font-extrabold px-1 ${toneClass}`}>
          {title} ({items.length})
        </h3>
        <div className="space-y-3">
          {items.map(({ order, balancePaise, diffDays }) => {
            const person = personMap.get(order.personId);
            const lastRem = lastReminderMap.get(order.id);
            const msg = buildReminderMessage(
              lang,
              person?.name ?? 'Customer',
              formatINR(balancePaise),
              order.item
            );

            return (
              <div
                key={order.id}
                className="glass-card rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-base font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
                    {person?.name ?? 'Customer'}
                  </p>
                  <p className="text-xs font-semibold text-[#24202E]/70 dark:text-[#F5F3FA]/70">
                    {order.item} · {formatShortDate(order.dueDate)}{' '}
                    {diffDays < 0
                      ? `(${Math.abs(diffDays)}d late)`
                      : diffDays === 0
                      ? `(${t(lang, 'dueToday')})`
                      : `(in ${diffDays}d)`}
                  </p>
                  {lastRem && (
                    <p className="mt-1 text-xs font-semibold text-[#11654E] dark:text-[#A8E6CF]">
                      {t(lang, 'lastReminded')}: {formatShortDate(lastRem)}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span className="text-xl font-extrabold text-[#24202E] dark:text-[#F5F3FA] tabular-nums mr-1">
                    {formatINR(balancePaise)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onTakePayment(order)}
                    className="clay-mint min-h-[42px] px-3.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5" />
                    <span>{t(lang, 'moneyIn')}</span>
                  </button>

                  {person?.phone && (
                    <a
                      href={buildWhatsAppUrl(person.phone, msg)}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => onLogReminder(order.id, msg)}
                      className="clay-sky min-h-[42px] px-3.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{t(lang, 'remind')}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-3xl p-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('collect')}
          className={`flex-1 sm:flex-none min-h-[44px] px-5 rounded-2xl text-sm font-extrabold cursor-pointer whitespace-nowrap ${
            tab === 'collect' ? 'clay-mint' : 'clay-neutral'
          }`}
        >
          {t(lang, 'theyOweUs')} ({dueOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('pay')}
          className={`flex-1 sm:flex-none min-h-[44px] px-5 rounded-2xl text-sm font-extrabold cursor-pointer whitespace-nowrap ${
            tab === 'pay' ? 'clay-sky' : 'clay-neutral'
          }`}
        >
          {t(lang, 'weOwe')} ({vendors.length})
        </button>
      </div>

      {tab === 'collect' ? (
        dueOrders.length === 0 ? (
          <div className="glass-card rounded-3xl px-6 py-12 text-center">
            <p className="text-base font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
              All customer orders are paid
            </p>
            <p className="mt-1 text-xs text-[#24202E]/65 dark:text-[#F5F3FA]/65">
              Unpaid balances will appear here grouped by Late, Due today, and Due soon.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {renderGroup(t(lang, 'late'), lateList, 'text-[#8E2A2A] dark:text-[#FCA5A5]')}
            {renderGroup(t(lang, 'dueToday'), todayList, 'text-[#8C5200] dark:text-[#FDE68A]')}
            {renderGroup(t(lang, 'dueSoon'), soonList, 'text-[#24202E] dark:text-[#F5F3FA]')}
          </div>
        )
      ) : (
        <div className="space-y-3">
          <h3 className="text-sm font-extrabold px-1 text-[#24202E] dark:text-[#F5F3FA]">
            {t(lang, 'payablesTitle')}
          </h3>
          {vendors.length === 0 ? (
            <div className="glass-card rounded-3xl px-6 py-12 text-center text-sm font-semibold">
              No suppliers or tailors added yet.
            </div>
          ) : (
            vendors.map((v) => {
              const paidTotal = payments
                .filter((p) => !p.cancelled && p.personId === v.id && p.direction === 'out')
                .reduce((s, p) => s + p.amountPaise, 0);
              return (
                <div
                  key={v.id}
                  className="glass-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-base font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
                      {v.name}
                    </p>
                    <p className="text-xs font-semibold text-[#24202E]/70 dark:text-[#F5F3FA]/70 capitalize">
                      {t(lang, v.type)}
                      {v.phone ? ` · ${v.phone}` : ''} · Paid so far {formatINR(paidTotal)}
                    </p>
                    {v.notes && (
                      <p className="mt-1 text-xs text-[#24202E]/65 dark:text-[#F5F3FA]/65">
                        {v.notes}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onPayVendor(v)}
                    className="clay-sky min-h-[44px] px-4 rounded-2xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    <span>{t(lang, 'moneyOut')}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
