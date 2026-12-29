import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, X } from 'lucide-react';
import {
  buildUpiUri,
  computeOrderMetrics,
  formatINR,
  formatShortDate,
} from '../lib/money';
import { Business, Order, Payment, Person } from '../types/apnaFlow';

interface BillQrModalProps {
  business: Business;
  order: Order;
  person: Person | undefined;
  payments: Payment[];
  onClose: () => void;
}

export const BillQrModal: React.FC<BillQrModalProps> = ({
  business,
  order,
  person,
  payments,
  onClose,
}) => {
  const metrics = computeOrderMetrics(order, payments);
  const orderPayments = payments.filter(
    (p) => !p.cancelled && p.orderId === order.id && p.direction === 'in'
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    const trimmedUpi = business.upiId.trim();
    if (!trimmedUpi || metrics.balancePaise <= 0) {
      setQrDataUrl('');
      return;
    }
    const uri = buildUpiUri(
      trimmedUpi,
      business.name || 'Apna Flow',
      Math.max(0, metrics.balancePaise),
      order.item
    );
    QRCode.toDataURL(uri, { width: 220, margin: 1 })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [business.upiId, business.name, metrics.balancePaise, order.item]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2029]/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bill and UPI QR"
    >
      <div className="bg-white text-[#24202E] w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-black overflow-hidden shrink-0">
              <img
                src="/assets/aistudio/file_00000000b41c92118d21bbdbcec8fbb6_1adc304b.gif"
                alt={business.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-lg font-extrabold">{business.name}</h2>
              <p className="text-xs font-semibold text-[#24202E]/65">
                {[business.phone, business.upiId ? `UPI: ${business.upiId}` : '']
                  .filter(Boolean)
                  .join(' · ') || 'Add shop phone & UPI ID in Settings'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bill"
            className="no-print h-10 w-10 rounded-xl bg-[#E8F6F4] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="border-t border-b border-dashed border-[#24202E]/20 py-3 space-y-1 text-sm">
          <p className="font-extrabold">{person?.name ?? 'Customer'}</p>
          <p className="text-xs font-semibold text-[#24202E]/70">
            {order.item} · Delivery {formatShortDate(order.deliveryDate)}
          </p>
          {order.designNotes && (
            <p className="text-xs text-[#24202E]/65">{order.designNotes}</p>
          )}
        </div>

        <div className="space-y-2 text-sm tabular-nums">
          <div className="flex justify-between font-bold">
            <span>Order Total</span>
            <span>{formatINR(order.totalPaise)}</span>
          </div>
          {orderPayments.map((p) => (
            <div key={p.id} className="flex justify-between text-xs text-[#24202E]/75">
              <span>
                Paid ({formatShortDate(p.date)} · {p.method.toUpperCase()})
              </span>
              <span>−{formatINR(p.amountPaise)}</span>
            </div>
          ))}
          <div className="pt-2 border-t border-[#24202E]/15 flex justify-between text-lg font-extrabold">
            <span>Balance Due</span>
            <span>{formatINR(Math.max(0, metrics.balancePaise))}</span>
          </div>
        </div>

        {metrics.balancePaise > 0 && qrDataUrl && (
          <div className="flex flex-col items-center rounded-2xl bg-[#E8F6F4] p-4 space-y-2">
            <img
              src={qrDataUrl}
              alt="UPI payment QR code"
              className="h-44 w-44 rounded-xl bg-white p-2"
            />
            <p className="text-xs font-bold text-[#24202E]">
              Scan with any UPI app to pay {formatINR(metrics.balancePaise)}
            </p>
            <p className="text-[11px] font-mono text-[#24202E]/70">{business.upiId}</p>
          </div>
        )}

        {metrics.balancePaise > 0 && !business.upiId.trim() && (
          <div className="rounded-2xl bg-[#E8F6F4] p-4 text-center text-xs font-semibold text-[#24202E]/80">
            Add your shop UPI ID in Settings to generate a scannable payment QR code.
          </div>
        )}

        <div className="no-print flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="clay-neutral flex-1 min-h-[48px] rounded-2xl text-sm font-bold cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="clay-mint flex-1 min-h-[48px] rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
