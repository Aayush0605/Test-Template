import { Order, Payment } from '../types/apnaFlow';

/**
 * Convert user rupee string (e.g. "1250" or "1250.50") to exact whole paise.
 */
export function rupeesToPaise(input: string | number): number {
  const clean = String(input).replace(/[^0-9.]/g, '');
  if (!clean) return 0;
  const parsed = Number.parseFloat(clean);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100);
}

/**
 * Format whole paise into crisp Indian Rupee notation.
 * Omits .00 when exact whole rupees.
 */
export function formatINR(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const absPaise = Math.abs(Math.round(paise));
  const hasDecimals = absPaise % 100 !== 0;
  const rupees = absPaise / 100;
  return `${sign}₹${rupees.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  })}`;
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysISO(baseDate: string, days: number): string {
  const d = new Date(`${baseDate}T00:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const datePart = iso.slice(0, 10);
  const d = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function daysDiffFromToday(iso: string): number {
  const today = new Date(`${todayISO()}T00:00:00`).getTime();
  const target = new Date(`${iso.slice(0, 10)}T00:00:00`).getTime();
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

/**
 * Calculated order figures — NEVER stored on the Order record.
 */
export function computeOrderMetrics(order: Order, allPayments: Payment[]) {
  const active = allPayments.filter((p) => !p.cancelled && p.orderId === order.id);
  const paidPaise = active
    .filter((p) => p.direction === 'in')
    .reduce((sum, p) => sum + p.amountPaise, 0);
  const expensesPaise = active
    .filter((p) => p.direction === 'out')
    .reduce((sum, p) => sum + p.amountPaise, 0);
  const balancePaise = order.totalPaise - paidPaise;
  const profitPaise = order.totalPaise - expensesPaise;

  return { paidPaise, expensesPaise, balancePaise, profitPaise };
}

export function computePersonBalancePaise(
  personId: string,
  personType: 'customer' | 'supplier' | 'tailor',
  orders: Order[],
  payments: Payment[]
): number {
  const activePayments = payments.filter((p) => !p.cancelled && p.personId === personId);
  if (personType === 'customer') {
    const totalOrders = orders
      .filter((o) => o.personId === personId)
      .reduce((sum, o) => sum + o.totalPaise, 0);
    const totalPaid = activePayments
      .filter((p) => p.direction === 'in')
      .reduce((sum, p) => sum + p.amountPaise, 0);
    return Math.max(0, totalOrders - totalPaid);
  }
  // For suppliers and tailors: unpaid payable balance if tracked via general ledger
  const paidOut = activePayments
    .filter((p) => p.direction === 'out')
    .reduce((sum, p) => sum + p.amountPaise, 0);
  const billedIn = activePayments
    .filter((p) => p.direction === 'in')
    .reduce((sum, p) => sum + p.amountPaise, 0);
  return Math.max(0, billedIn - paidOut);
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function buildUpiUri(upiId: string, name: string, amountPaise: number, note: string): string {
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: name.trim(),
    cu: 'INR',
    tn: note.trim().slice(0, 40),
  });
  if (amountPaise > 0) {
    params.set('am', (amountPaise / 100).toFixed(2));
  }
  return `upi://pay?${params.toString()}`;
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
