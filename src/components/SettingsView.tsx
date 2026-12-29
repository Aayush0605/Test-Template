import React, { useRef, useState } from 'react';
import { Download, Lock, RotateCcw, Upload } from 'lucide-react';
import { t } from '../lib/i18n';
import { rupeesToPaise } from '../lib/money';
import { BackupPayload, Business } from '../types/apnaFlow';

interface SettingsViewProps {
  business: Business;
  onUpdateBusiness: (patch: Partial<Business>) => Promise<void>;
  onExportBackup: () => Promise<BackupPayload>;
  onRestoreBackup: (payload: BackupPayload) => Promise<void>;
  onResetDemo: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  business,
  onUpdateBusiness,
  onExportBackup,
  onRestoreBackup,
  onResetDemo,
}) => {
  const [name, setName] = useState(business.name);
  const [upiId, setUpiId] = useState(business.upiId);
  const [phone, setPhone] = useState(business.phone);
  const [openingText, setOpeningText] = useState(
    String((business.defaultOpeningCashPaise / 100).toFixed(0))
  );
  const [pinInput, setPinInput] = useState(business.pinCode);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const lang = business.language;

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPin = pinInput.replace(/[^0-9]/g, '').slice(0, 4);
    if (cleanedPin.length > 0 && cleanedPin.length < 4) {
      setStatusMsg('PIN must be 4 digits (or leave empty to disable).');
      return;
    }
    await onUpdateBusiness({
      name: name.trim() || 'Apna Flow Boutique',
      upiId: upiId.trim(),
      phone: phone.trim(),
      defaultOpeningCashPaise: rupeesToPaise(openingText),
      pinCode: cleanedPin,
    });
    setStatusMsg('Settings saved locally.');
    setTimeout(() => setStatusMsg(null), 2400);
  };

  const handleDownloadBackup = async () => {
    const payload = await onExportBackup();
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apna-flow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMsg('Full backup downloaded (including photos).');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const payload = JSON.parse(String(reader.result)) as BackupPayload;
        if (!Array.isArray(payload.people) || !Array.isArray(payload.orders)) {
          setStatusMsg('Invalid Apna Flow backup file.');
          return;
        }
        await onRestoreBackup(payload);
        setStatusMsg('Backup restored successfully.');
      } catch {
        setStatusMsg('Could not read backup JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* Language & Theme quick toggles */}
      <section className="glass-card rounded-3xl p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <p className="text-sm font-extrabold text-[#24202E] dark:text-[#F5F3FA] mb-2">
            {t(lang, 'language')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onUpdateBusiness({ language: 'en' })}
              className={`min-h-[46px] rounded-2xl text-sm font-extrabold cursor-pointer ${
                lang === 'en' ? 'clay-mint' : 'clay-neutral'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onUpdateBusiness({ language: 'hinglish' })}
              className={`min-h-[46px] rounded-2xl text-sm font-extrabold cursor-pointer ${
                lang === 'hinglish' ? 'clay-mint' : 'clay-neutral'
              }`}
            >
              Hinglish
            </button>
          </div>
        </div>

        <div>
          <p className="text-sm font-extrabold text-[#24202E] dark:text-[#F5F3FA] mb-2">
            {t(lang, 'theme')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onUpdateBusiness({ theme: 'light' })}
              className={`min-h-[46px] rounded-2xl text-sm font-extrabold cursor-pointer ${
                business.theme === 'light' ? 'clay-sky' : 'clay-neutral'
              }`}
            >
              Mint Sky Light
            </button>
            <button
              type="button"
              onClick={() => onUpdateBusiness({ theme: 'dark' })}
              className={`min-h-[46px] rounded-2xl text-sm font-extrabold cursor-pointer ${
                business.theme === 'dark' ? 'clay-sky' : 'clay-neutral'
              }`}
            >
              Mint Sky Dark
            </button>
          </div>
        </div>
      </section>

      {/* Shop profile & PIN Lock */}
      <form onSubmit={handleSaveShop} className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
          Shop Details & {t(lang, 'pinLock')}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75 mb-1.5">
              Shop Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75 mb-1.5">
              UPI ID (for bill QR)
            </label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="shop@upi"
              className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-mono font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75 mb-1.5">
              Shop Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75 mb-1.5">
              Default Opening Cash (₹)
            </label>
            <input
              type="number"
              min="0"
              value={openingText}
              onChange={(e) => setOpeningText(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-sm font-bold tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-[#24202E]/75 dark:text-[#F5F3FA]/75 mb-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>4-digit PIN Lock (leave blank to disable)</span>
          </label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
            placeholder="e.g., 1234"
            className="w-40 min-h-[44px] rounded-xl border border-[#24202E]/15 dark:border-white/15 bg-white dark:bg-[#0F2029] px-3.5 text-base font-extrabold tracking-widest"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {statusMsg ? (
            <p className="text-xs font-extrabold text-[#11654E] dark:text-[#A8E6CF]">{statusMsg}</p>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="clay-mint min-h-[46px] px-6 rounded-2xl text-sm font-extrabold cursor-pointer"
          >
            {t(lang, 'save')}
          </button>
        </div>
      </form>

      {/* Full Offline Backup & Restore */}
      <section className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
            {t(lang, 'backupRestore')}
          </h2>
          <p className="mt-0.5 text-xs font-medium text-[#24202E]/70 dark:text-[#F5F3FA]/70">
            All records stay offline in IndexedDB on this device. Back up regularly — browser data can be cleared.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="clay-mint min-h-[46px] px-4 rounded-2xl text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t(lang, 'downloadBackup')}</span>
          </button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestoreFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="clay-sky min-h-[46px] px-4 rounded-2xl text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{t(lang, 'restoreBackup')}</span>
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onResetDemo();
                  setConfirmReset(false);
                  setStatusMsg('Demo data restored.');
                }}
                className="min-h-[46px] px-4 rounded-2xl bg-[#8E2A2A] text-white text-xs font-extrabold cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="clay-neutral min-h-[46px] px-3 rounded-2xl text-xs font-bold cursor-pointer"
              >
                {t(lang, 'cancel')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="clay-neutral min-h-[46px] px-4 rounded-2xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset sample data</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
