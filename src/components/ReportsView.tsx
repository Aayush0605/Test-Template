import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { t } from '../lib/i18n';
import { formatINR, todayISO } from '../lib/money';
import { Language, OutCategory, Payment, Person } from '../types/apnaFlow';

interface ReportsViewProps {
  lang: Language;
  people: Person[];
  payments: Payment[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ lang, people, payments }) => {
  const [month, setMonth] = useState(todayISO().slice(0, 7)); // YYYY-MM

  const personMap = useMemo(
    () => new Map<string, Person>(people.map((p) => [p.id, p])),
    [people]
  );

  const monthActive = useMemo(
    () => payments.filter((p) => !p.cancelled && p.date.startsWith(month)),
    [payments, month]
  );

  const totalIn = monthActive
    .filter((p) => p.direction === 'in')
    .reduce((s, p) => s + p.amountPaise, 0);
  const totalOut = monthActive
    .filter((p) => p.direction === 'out')
    .reduce((s, p) => s + p.amountPaise, 0);
  const net = totalIn - totalOut;

  const byCategory = useMemo(() => {
    const map = new Map<OutCategory, number>();
    for (const p of monthActive) {
      if (p.direction === 'out') {
        const cat = p.category ?? 'other';
        map.set(cat, (map.get(cat) ?? 0) + p.amountPaise);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [monthActive]);

  const byDay = useMemo(() => {
    const map = new Map<string, { inP: number; outP: number }>();
    for (const p of monthActive) {
      const row = map.get(p.date) ?? { inP: 0, outP: 0 };
      if (p.direction === 'in') row.inP += p.amountPaise;
      else row.outP += p.amountPaise;
      map.set(p.date, row);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [monthActive]);

  const handleExportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const header = ['Date', 'Person', 'Direction', 'Amount (INR)', 'Method', 'Category', 'Seen in bank', 'Cancelled', 'Note'];
    const rows = payments.map((p) =>
      [
        p.date,
        personMap.get(p.personId)?.name ?? '',
        p.direction === 'in' ? 'In' : 'Out',
        (p.amountPaise / 100).toFixed(2),
        p.method.toUpperCase(),
        p.category ?? '',
        p.seenInBank ? 'Yes' : 'No',
        p.cancelled ? 'Yes' : 'No',
        p.note,
      ]
        .map(esc)
        .join(',')
    );
    const csv = [header.map(esc).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apna-flow-ledger-${month}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
            {t(lang, 'navReports')}
          </h1>
          <p className="text-xs font-medium text-[#24202E]/65 dark:text-[#F5F3FA]/65">
            Monthly and daily totals (cancelled entries excluded)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            aria-label="Select month"
            className="min-h-[42px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3 text-sm font-semibold"
          />
          <button
            type="button"
            onClick={handleExportCsv}
            className="clay-mint min-h-[42px] px-4 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>{t(lang, 'exportCsv')}</span>
          </button>
        </div>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
        <div className="glass-card rounded-3xl p-5">
          <p className="text-xs font-bold text-[#11654E] dark:text-[#A8E6CF]">
            {t(lang, 'moneyIn')}
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
            {formatINR(totalIn)}
          </p>
        </div>
        <div className="glass-card rounded-3xl p-5">
          <p className="text-xs font-bold text-[#7A351E] dark:text-[#FBC4B0]">
            {t(lang, 'moneyOut')}
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
            {formatINR(totalOut)}
          </p>
        </div>
        <div className="glass-card rounded-3xl p-5">
          <p className="text-xs font-bold text-[#24202E]/70 dark:text-[#F5F3FA]/70">
            Net ({month})
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
            {net >= 0 ? '+' : ''}
            {formatINR(net)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Daily totals */}
        <section className="glass-card rounded-3xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#24202E]/10 dark:border-white/10">
            <h2 className="text-sm font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
              Daily Breakdown
            </h2>
          </div>
          {byDay.length === 0 ? (
            <p className="p-6 text-center text-xs font-semibold text-[#24202E]/65 dark:text-[#F5F3FA]/65">
              No entries in {month}.
            </p>
          ) : (
            <div className="divide-y divide-[#24202E]/8 dark:divide-white/8 text-sm tabular-nums">
              {byDay.map(([d, v]) => (
                <div key={d} className="px-5 py-3 flex items-center justify-between gap-3">
                  <span className="font-bold text-[#24202E] dark:text-[#F5F3FA]">{d}</span>
                  <div className="flex items-center gap-4 text-xs font-extrabold">
                    <span className="text-[#11654E] dark:text-[#A8E6CF]">
                      {t(lang, 'inLabel')} {formatINR(v.inP)}
                    </span>
                    <span className="text-[#7A351E] dark:text-[#FBC4B0]">
                      {t(lang, 'outLabel')} {formatINR(v.outP)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Expense category breakdown */}
        <section className="glass-card rounded-3xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#24202E]/10 dark:border-white/10">
            <h2 className="text-sm font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
              Expenses by Category
            </h2>
          </div>
          {byCategory.length === 0 ? (
            <p className="p-6 text-center text-xs font-semibold text-[#24202E]/65 dark:text-[#F5F3FA]/65">
              No expenses recorded in {month}.
            </p>
          ) : (
            <div className="p-5 space-y-3">
              {byCategory.map(([cat, amount]) => {
                const pct = totalOut > 0 ? Math.round((amount / totalOut) * 100) : 0;
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                      <span className="capitalize text-[#24202E] dark:text-[#F5F3FA]">{cat}</span>
                      <span className="text-[#24202E]/80 dark:text-[#F5F3FA]/80">
                        {formatINR(amount)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#24202E]/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#B8DDF8]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
