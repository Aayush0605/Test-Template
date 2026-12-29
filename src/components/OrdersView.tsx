import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  MessageCircle,
  Plus,
  QrCode,
} from 'lucide-react';
import { buildReminderMessage, t } from '../lib/i18n';
import {
  buildWhatsAppUrl,
  computeOrderMetrics,
  formatINR,
  formatShortDate,
} from '../lib/money';
import {
  Language,
  Order,
  OrderStatus,
  Payment,
  Person,
  ReminderRecord,
} from '../types/apnaFlow';

interface OrdersViewProps {
  lang: Language;
  people: Person[];
  orders: Order[];
  payments: Payment[];
  reminders: ReminderRecord[];
  onNewOrder: () => void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onTakePayment: (order: Order) => void;
  onAddExpense: (order: Order) => void;
  onOpenBill: (order: Order) => void;
  onLogReminder: (orderId: string, message: string) => void;
}

const STAGES: OrderStatus[] = ['pending', 'stitching', 'ready', 'delivered'];

export const OrdersView: React.FC<OrdersViewProps> = ({
  lang,
  people,
  orders,
  payments,
  reminders,
  onNewOrder,
  onUpdateStatus,
  onTakePayment,
  onAddExpense,
  onOpenBill,
  onLogReminder,
}) => {
  const [stageFilter, setStageFilter] = useState<OrderStatus | 'all'>('all');

  const personMap = useMemo(
    () => new Map<string, Person>(people.map((p) => [p.id, p])),
    [people]
  );

  const lastReminderByOrder = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of reminders) {
      const prev = map.get(r.orderId);
      if (!prev || r.date > prev) map.set(r.orderId, r.date);
    }
    return map;
  }, [reminders]);

  const filtered = useMemo(() => {
    if (stageFilter === 'all') return orders;
    return orders.filter((o) => o.status === stageFilter);
  }, [orders, stageFilter]);

  return (
    <div className="space-y-5">
      {/* Header & Stage filter bar */}
      <div className="glass-card rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-2xl text-xs font-extrabold cursor-pointer whitespace-nowrap ${
              stageFilter === 'all' ? 'clay-mint' : 'clay-neutral'
            }`}
          >
            {t(lang, 'allOrders')} ({orders.length})
          </button>
          {STAGES.map((st) => {
            const count = orders.filter((o) => o.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-2xl text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                  stageFilter === st ? 'clay-sky' : 'clay-neutral'
                }`}
              >
                {t(lang, st)} ({count})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onNewOrder}
          className="clay-mint min-h-[44px] px-4 py-2 rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{t(lang, 'newOrder')}</span>
        </button>
      </div>

      {/* Order cards */}
      {filtered.length === 0 ? (
        <div className="glass-card rounded-3xl px-6 py-12 text-center">
          <p className="text-base font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
            No orders here yet
          </p>
          <p className="mt-1 text-sm text-[#24202E]/65 dark:text-[#F5F3FA]/65">
            Tap {t(lang, 'newOrder')} to start tracking stitching, expenses, and balance.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((order) => {
            const person = personMap.get(order.personId);
            const metrics = computeOrderMetrics(order, payments);
            const lastRem = lastReminderByOrder.get(order.id);
            const waMessage = buildReminderMessage(
              lang,
              person?.name ?? 'Customer',
              formatINR(metrics.balancePaise),
              order.item
            );

            return (
              <article key={order.id} className="glass-card rounded-3xl p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#24202E]/65 dark:text-[#F5F3FA]/65">
                      {person?.name ?? 'Customer'} · {t(lang, 'delivery')}{' '}
                      {formatShortDate(order.deliveryDate)}
                    </p>
                    <h3 className="mt-0.5 text-lg font-extrabold text-[#24202E] dark:text-[#F5F3FA] leading-snug">
                      {order.item}
                    </h3>
                    {order.designNotes && (
                      <p className="mt-1 text-xs font-medium text-[#24202E]/70 dark:text-[#F5F3FA]/70">
                        {order.designNotes}
                      </p>
                    )}
                  </div>

                  <select
                    value={order.status}
                    onChange={(e) => onUpdateStatus(order.id, e.target.value as OrderStatus)}
                    aria-label={`Order status for ${order.item}`}
                    className="clay-neutral min-h-[38px] px-3 py-1 rounded-xl text-xs font-extrabold text-[#24202E] dark:text-[#F5F3FA] cursor-pointer shrink-0"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {t(lang, st)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Calculated numbers — never stored */}
                <div className="grid grid-cols-4 gap-2 rounded-2xl bg-white/60 dark:bg-[#0F2029]/45 p-3 border border-white/70 dark:border-white/10 text-center tabular-nums">
                  <div>
                    <p className="text-[11px] font-bold text-[#24202E]/60 dark:text-[#F5F3FA]/60">
                      Total
                    </p>
                    <p className="text-sm font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
                      {formatINR(order.totalPaise)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#24202E]/60 dark:text-[#F5F3FA]/60">
                      {t(lang, 'paid')}
                    </p>
                    <p className="text-sm font-extrabold text-[#11654E] dark:text-[#A8E6CF]">
                      {formatINR(metrics.paidPaise)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#24202E]/60 dark:text-[#F5F3FA]/60">
                      {t(lang, 'balance')}
                    </p>
                    <p
                      className={`text-sm font-extrabold ${
                        metrics.balancePaise > 0
                          ? 'text-[#8E2A2A] dark:text-[#FCA5A5]'
                          : 'text-[#11654E] dark:text-[#A8E6CF]'
                      }`}
                    >
                      {formatINR(metrics.balancePaise)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#24202E]/60 dark:text-[#F5F3FA]/60">
                      {t(lang, 'profit')}
                    </p>
                    <p className="text-sm font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
                      {formatINR(metrics.profitPaise)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-[#24202E]/65 dark:text-[#F5F3FA]/65 tabular-nums">
                  <span>
                    {t(lang, 'expenses')}: {formatINR(metrics.expensesPaise)}
                  </span>
                  <span>
                    {t(lang, 'paymentDue')}: {formatShortDate(order.dueDate)}
                  </span>
                </div>

                {lastRem && (
                  <p className="text-xs font-semibold text-[#11654E] dark:text-[#A8E6CF] tabular-nums">
                    {t(lang, 'lastReminded')}: {formatShortDate(lastRem)}
                  </p>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {metrics.balancePaise > 0 && (
                    <button
                      type="button"
                      onClick={() => onTakePayment(order)}
                      className="clay-mint min-h-[42px] px-3.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                      <span>{t(lang, 'takePayment')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onAddExpense(order)}
                    className="clay-sky min-h-[42px] px-3.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>{t(lang, 'addExpense')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenBill(order)}
                    className="clay-neutral min-h-[42px] px-3.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>{t(lang, 'billQr')}</span>
                  </button>

                  {metrics.balancePaise > 0 && person?.phone && (
                    <a
                      href={buildWhatsAppUrl(person.phone, waMessage)}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => onLogReminder(order.id, waMessage)}
                      className="clay-neutral min-h-[42px] px-3.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#11654E] dark:text-[#A8E6CF]" />
                      <span>{t(lang, 'remind')}</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
