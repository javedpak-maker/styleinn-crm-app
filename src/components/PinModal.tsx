import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { useCRM } from '../context/CRMContext';

interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  title?: string;
  subtitle?: string;
}

export const PinModal: React.FC<PinModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  title = 'Enter Owner PIN',
  subtitle = 'Unlock Owner Mode to view reports, commissions, settings, and delete actions.'
}) => {
  const { setAccessModeWithPin, isDemoMode } = useCRM();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = setAccessModeWithPin('owner', pin);
    if (ok) {
      setPin('');
      setError('');
      onSuccess?.();
      onClose();
    } else {
      setError('Invalid 4-digit Owner PIN.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141619]/45 backdrop-blur-[2px] p-4">
      <div className="bg-white border border-[#E7E2DA] rounded-2xl max-w-sm w-full p-6 shadow-editorial">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading text-lg font-bold text-[#141619]">{title}</h3>
              <p className="text-xs text-[#5B616A] mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="touch-target flex items-center justify-center text-[#5B616A] hover:text-[#141619] rounded-xl"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5B616A] mb-1.5">
              4-Digit Owner PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, ''));
                setError('');
              }}
              placeholder="••••"
              autoFocus
              className="w-full h-12 px-4 text-center text-2xl tracking-[0.4em] font-mono-num rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
            />
            {error && <p className="text-xs text-[#DC2626] mt-1.5 font-medium">{error}</p>}
            {isDemoMode && (
              <p className="text-xs text-[#5B616A] mt-1.5">
                Demo Owner PIN: <span className="font-mono-num font-semibold text-[#141619]">1234</span>
              </p>
            )}
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11 rounded-xl border border-[#E7E2DA] text-sm font-semibold text-[#141619] hover:bg-[#FAF8F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 h-11 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold transition-colors"
            >
              Unlock Owner
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
