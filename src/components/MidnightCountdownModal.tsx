import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';

interface MidnightCountdownModalProps {
  open: boolean;
  onClose: () => void;
  onMidnightBurst: () => void;
  onTickBurst: (step: number) => void;
}

export function MidnightCountdownModal({
  open,
  onClose,
  onMidnightBurst,
  onTickBurst,
}: MidnightCountdownModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(10);

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(10);
    soundEngine.playCountdownTick(10);
    onTickBurst(10);

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          soundEngine.playCountdownTick(0);
          onMidnightBurst();
          return 0;
        }
        const next = prev - 1;
        soundEngine.playCountdownTick(next);
        onTickBurst(next);
        return next;
      });
    }, 1000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Midnight 10-second countdown to 2027"
      className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#05070C]/88 backdrop-blur-md"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Exit countdown mode"
        className="absolute top-6 right-6 px-3 py-2 text-xs font-medium text-[#E5DFD3] hover:text-[#E5C27A] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
      >
        <X className="w-4 h-4" aria-hidden="true" />
        Exit
      </button>

      <div className="text-center max-w-2xl mx-auto">
        {secondsLeft > 0 ? (
          <div key={secondsLeft} className="animate-countdown-pop">
            <p className="text-xs text-[#A8A39A] mb-6">
              Approaching Midnight · 2026 to 2027
            </p>
            <p className="font-display italic text-[7.5rem] sm:text-[11rem] leading-none text-gold-foil select-none">
              {secondsLeft}
            </p>
            <div className="mt-8 w-56 h-[2px] mx-auto bg-[#F5EFE3]/12 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#E5C27A] transition-transform duration-1000 ease-linear origin-left"
                style={{ transform: `scaleX(${secondsLeft / 10})` }}
              />
            </div>
          </div>
        ) : (
          <div className="animate-flip-in">
            <p className="text-xs text-[#E5C27A] mb-4">
              Midnight Has Arrived
            </p>
            <p className="font-display italic text-7xl sm:text-9xl leading-none text-gold-foil select-none">
              2027
            </p>
            <h2 className="mt-6 font-display text-3xl sm:text-4xl text-[#F5EFE3] [text-wrap:balance]">
              Happy New Year
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#C9C3B7] max-w-md mx-auto">
              May the year ahead hold bright mornings, bold chapters, and quiet peace.
            </p>
            <div className="mt-9 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={onMidnightBurst}
                className="px-6 py-3 text-sm font-medium rounded-lg bg-[#E5C27A] text-[#0A0D16] hover:bg-[#F0D394] transition-colors cursor-pointer whitespace-nowrap"
              >
                More Fireworks
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 text-sm font-medium rounded-lg border border-[#E5C27A]/30 text-[#F5EFE3] hover:bg-[#121829] transition-colors cursor-pointer whitespace-nowrap"
              >
                Return to Sky
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
