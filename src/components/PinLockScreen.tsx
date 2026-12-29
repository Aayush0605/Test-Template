import React, { useState } from 'react';
import { Delete } from 'lucide-react';
import { t } from '../lib/i18n';
import { Language } from '../types/apnaFlow';

interface PinLockScreenProps {
  lang: Language;
  businessName: string;
  expectedPin: string;
  onUnlock: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  lang,
  businessName,
  expectedPin,
  onUnlock,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const press = (digit: string) => {
    setError(false);
    if (digit === 'back') {
      setPin((p) => p.slice(0, -1));
      return;
    }
    const next = `${pin}${digit}`;
    if (next.length > 4) return;
    setPin(next);
    if (next.length === 4) {
      if (next === expectedPin) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => setPin(''), 250);
      }
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-5">
      <div className="mint-sky-fog" aria-hidden="true" />
      <div className="relative z-10 glass-card w-full max-w-xs rounded-3xl p-7 text-center space-y-5">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-black overflow-hidden border border-white/20 shadow-md">
          <img
            src="/assets/aistudio/file_00000000b41c92118d21bbdbcec8fbb6_1adc304b.gif"
            alt={businessName}
            className="h-full w-full object-cover"
          />
        </div>

        <div>
          <h1 className="text-xl font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
            {businessName}
          </h1>
          <p className="mt-1 text-sm font-semibold text-[#24202E]/70 dark:text-[#F5F3FA]/70">
            {t(lang, 'unlockApp')}
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 py-1" aria-label="Entered digits">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-4 w-4 rounded-full border-2 transition-colors ${
                i < pin.length
                  ? 'bg-[#24202E] dark:bg-[#A8E6CF] border-[#24202E] dark:border-[#A8E6CF]'
                  : 'border-[#24202E]/30 dark:border-white/30'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="text-xs font-bold text-[#8E2A2A] dark:text-[#FCA5A5]">
            {t(lang, 'wrongPin')}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'].map((k, idx) =>
            k === '' ? (
              <div key={idx} />
            ) : (
              <button
                key={k}
                type="button"
                onClick={() => press(k)}
                aria-label={k === 'back' ? 'Backspace' : k}
                className="clay-neutral min-h-[54px] rounded-2xl text-xl font-extrabold flex items-center justify-center cursor-pointer"
              >
                {k === 'back' ? <Delete className="w-5 h-5" /> : k}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
};
