import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { CARD_THEMES, type WishDraft } from '../types/wishes';
import { downloadWishCardPng } from '../utils/exportCard';
import { soundEngine } from '../utils/soundEngine';
import { GreetingCardPreview } from './GreetingCardPreview';
import { WaxSealBadge } from './SealGlyph';

interface EnvelopeModalProps {
  draft: WishDraft | null;
  onClose: () => void;
  onUnsealFireworks: () => void;
}

export function EnvelopeModal({
  draft,
  onClose,
  onUnsealFireworks,
}: EnvelopeModalProps) {
  const [phase, setPhase] = useState<'sealed' | 'breaking' | 'opened'>('sealed');

  useEffect(() => {
    setPhase('sealed');
  }, [draft]);

  useEffect(() => {
    if (!draft) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [draft, onClose]);

  if (!draft) return null;
  const palette = CARD_THEMES[draft.theme];

  const handleOpen = () => {
    if (phase !== 'sealed') return;
    setPhase('breaking');
    soundEngine.playSealBreak();
    onUnsealFireworks();
    window.setTimeout(() => {
      setPhase('opened');
    }, 560);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`New Year 2027 card for ${draft.recipient}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#05070C]/92"
    >
      <div className="relative w-full max-w-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close card viewer"
          className="absolute -top-12 right-0 px-3 py-1.5 text-xs font-medium text-[#E5DFD3] hover:text-[#E5C27A] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <X className="w-4 h-4" aria-hidden="true" />
          Close
        </button>

        {phase !== 'opened' ? (
          <div className="flex flex-col items-center justify-center py-6">
            <div
              className="relative w-full max-w-lg aspect-[16/10] rounded-xl overflow-hidden border border-[#E5C27A]/28 flex flex-col items-center justify-center text-center px-8"
              style={{
                background: 'linear-gradient(155deg, #151C2E 0%, #0B101D 100%)',
                boxShadow: '0 28px 70px rgba(0, 0, 0, 0.65)',
              }}
            >
              {/* Folded triangular flap geometry */}
              <svg
                viewBox="0 0 400 250"
                className="absolute inset-0 w-full h-full pointer-events-none"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M0,0 L200,140 L400,0"
                  fill="rgba(229,194,122,0.05)"
                  stroke="rgba(229,194,122,0.28)"
                  strokeWidth="1"
                />
                <path
                  d="M0,250 L160,122 M400,250 L240,122"
                  stroke="rgba(229,194,122,0.14)"
                  strokeWidth="1"
                />
              </svg>

              <p className="relative z-10 text-xs text-[#A8A39A] mb-2">
                A New Year 2027 letter
              </p>
              <p className="relative z-10 font-display text-2xl sm:text-3xl text-[#F5EFE3] mb-6">
                For {draft.recipient}
              </p>

              <button
                type="button"
                onClick={handleOpen}
                className="relative z-10 group flex flex-col items-center gap-3 cursor-pointer focus-visible:outline-none"
              >
                {phase === 'sealed' ? (
                  <div className="transition-transform duration-200 group-hover:scale-105 animate-drift">
                    <WaxSealBadge
                      motif={draft.seal}
                      bg={palette.sealBg}
                      ink={palette.sealInk}
                      size="lg"
                    />
                  </div>
                ) : (
                  <div className="relative w-16 h-16" aria-hidden="true">
                    {/* Animated wax seal cracking into two halves */}
                    <div
                      className="absolute inset-0 animate-seal-left"
                      style={{ clipPath: 'polygon(0 0, 54% 0, 44% 52%, 56% 100%, 0 100%)' }}
                    >
                      <WaxSealBadge
                        motif={draft.seal}
                        bg={palette.sealBg}
                        ink={palette.sealInk}
                        size="lg"
                      />
                    </div>
                    <div
                      className="absolute inset-0 animate-seal-right"
                      style={{ clipPath: 'polygon(54% 0, 100% 0, 100% 100%, 56% 100%, 44% 52%)' }}
                    >
                      <WaxSealBadge
                        motif={draft.seal}
                        bg={palette.sealBg}
                        ink={palette.sealInk}
                        size="lg"
                      />
                    </div>
                  </div>
                )}
                <span className="text-xs font-medium text-[#E5C27A] group-hover:text-[#F5EFE3] transition-colors">
                  {phase === 'breaking' ? 'Opening letter…' : 'Break Seal & Open'}
                </span>
              </button>

              <p className="relative z-10 mt-5 text-xs text-[#8D887F]">
                From {draft.sender}
              </p>
            </div>
          </div>
        ) : (
          <div className="animate-flip-in space-y-5">
            <GreetingCardPreview draft={draft} />
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => downloadWishCardPng(draft)}
                className="px-5 py-2.5 text-xs font-medium rounded-lg bg-[#E5C27A] text-[#0A0D16] hover:bg-[#F0D394] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Save Card as PNG
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-xs font-medium rounded-lg border border-[#E5C27A]/26 text-[#F5EFE3] hover:bg-[#141B2E] transition-colors cursor-pointer whitespace-nowrap"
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
