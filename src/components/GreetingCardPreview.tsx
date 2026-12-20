import { useEffect, useRef, useState, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, Copy, Download, Minus, Plus, RotateCcw, RotateCw, Trash2 } from 'lucide-react';
import { GREETING_PRESETS } from '../types/moods';
import { clampSticker, STICKER_MAP, type PlacedSticker } from '../types/stickers';
import { CARD_THEMES, SEAL_LABELS, type WishDraft } from '../types/wishes';
import { decodeWishParams } from '../utils/newYearLogic';
import {
  buildWishShareUrl,
  downloadQrPng,
  generateScannableQrDataUrl,
} from '../utils/qrCode';
import { SealGlyph, WaxSealBadge } from './SealGlyph';
import { StickerArt } from './StickerArt';

interface GreetingCardPreviewProps {
  draft: WishDraft;
  interactive?: boolean;
  showFlipControl?: boolean;
  selectedStickerId?: string | null;
  onSelectSticker?: (id: string | null) => void;
  onUpdateSticker?: (id: string, next: Partial<PlacedSticker>) => void;
  onRemoveSticker?: (id: string) => void;
  onOpenQrEnvelope?: (decoded: WishDraft) => void;
}

function CornerFlourish({
  color,
  className,
}: {
  color: string;
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={`w-6 h-6 sm:w-7 sm:h-7 pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <path
        d="M2 24V7C2 4.2 4.2 2 7 2H24"
        stroke={color}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M7 18V9C7 7.9 7.9 7 9 7H18"
        stroke={color}
        strokeWidth="0.8"
        strokeOpacity="0.6"
        strokeLinecap="round"
      />
      <circle cx="7" cy="7" r="1.4" fill={color} fillOpacity="0.7" />
    </svg>
  );
}

export function GreetingCardPreview({
  draft,
  interactive = true,
  showFlipControl = true,
  selectedStickerId = null,
  onSelectSticker,
  onUpdateSticker,
  onRemoveSticker,
  onOpenQrEnvelope,
}: GreetingCardPreviewProps) {
  const palette = CARD_THEMES[draft.theme];
  const preset = GREETING_PRESETS[draft.locale ?? 'en'];
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 35 });
  const [flipped, setFlipped] = useState(false);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);
  const [copiedQrLink, setCopiedQrLink] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const frontFaceRef = useRef<HTMLDivElement | null>(null);
  const draggingIdRef = useRef<string | null>(null);
  const canEditStickers = Boolean(onUpdateSticker && onRemoveSticker);
  const stickers = draft.stickers ?? [];
  const selectedSticker = stickers.find((s) => s.id === selectedStickerId) ?? null;

  // Subtle emboss transition key whenever finish, seal, or language changes
  const styleKey = `${draft.theme}-${draft.seal}-${draft.locale ?? 'en'}`;

  useEffect(() => {
    let cancelled = false;
    if (typeof window === 'undefined') return;
    const nextShareUrl = buildWishShareUrl(draft);
    setShareUrl(nextShareUrl);
    setQrError(false);

    generateScannableQrDataUrl(nextShareUrl, 360)
      .then((url) => {
        if (!cancelled) setQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) {
          setQrUrl(null);
          setQrError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    draft.recipient,
    draft.sender,
    draft.message,
    draft.theme,
    draft.seal,
    draft.category,
    draft.locale,
    draft.stickers,
  ]);

  const handleCopyQrLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedQrLink(true);
      window.setTimeout(() => setCopiedQrLink(false), 2200);
    } catch {
      // Ignore clipboard failures in restricted browsers
    }
  };

  const handleOpenQrLink = () => {
    if (!shareUrl) return;
    try {
      const parsed = new URL(shareUrl);
      const decoded = decodeWishParams(parsed.search);
      if (decoded && onOpenQrEnvelope) {
        onOpenQrEnvelope(decoded);
        return;
      }
    } catch {
      // Fall back to copying link
    }
    void handleCopyQrLink();
  };

  const handleStickerPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, sticker: PlacedSticker) => {
    if (!canEditStickers) return;
    e.stopPropagation();
    onSelectSticker?.(sticker.id);
    draggingIdRef.current = sticker.id;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleStickerPointerMove = (e: ReactPointerEvent<HTMLButtonElement>, sticker: PlacedSticker) => {
    if (!canEditStickers || draggingIdRef.current !== sticker.id) return;
    const cardRect = frontFaceRef.current?.getBoundingClientRect();
    if (!cardRect) return;
    const nextX = ((e.clientX - cardRect.left) / cardRect.width) * 100;
    const nextY = ((e.clientY - cardRect.top) / cardRect.height) * 100;
    const clamped = clampSticker({ ...sticker, xPct: nextX, yPct: nextY });
    onUpdateSticker?.(sticker.id, { xPct: clamped.xPct, yPct: clamped.yPct });
  };

  const handleStickerPointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    draggingIdRef.current = null;
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore if pointer capture was already released
    }
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!interactive || flipped || draggingIdRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - ny) * 8,
      ry: (nx - 0.5) * 10,
      gx: nx * 100,
      gy: ny * 100,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 35 });
  };

  const displayRecipient = draft.recipient.trim() || 'Someone Dear';
  const displaySender = draft.sender.trim() || 'Your Name';
  const displayMessage =
    draft.message.trim() ||
    'May 2027 meet you with unhurried mornings, steady courage, and quiet joys that linger long after midnight.';

  const shimmerColor =
    draft.theme === 'ivory'
      ? 'rgba(138, 108, 56, 0.16)'
      : 'rgba(229, 194, 122, 0.2)';

  const recipientInitial = displayRecipient.charAt(0).toUpperCase();
  const senderInitial = displaySender.charAt(0).toUpperCase();

  return (
    <div className="w-full">
      <div
        className="w-full card-scene"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <div
          key={styleKey}
          className="animate-card-emboss transition-transform duration-200 ease-out"
          style={{
            transform: flipped
              ? undefined
              : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          <div className={`card-3d-inner grid ${flipped ? 'is-flipped' : ''}`}>
            {/* FRONT FACE */}
            <div
              ref={frontFaceRef}
              aria-hidden={flipped}
              onClick={() => canEditStickers && !flipped && onSelectSticker?.(null)}
              className={`card-face col-start-1 row-start-1 relative rounded-2xl p-6 sm:p-9 lg:p-11 overflow-hidden min-h-[340px] sm:min-h-[390px] lg:aspect-[3/2] flex flex-col justify-between ${
                flipped ? 'pointer-events-none' : ''
              }`}
              style={{
                background: `linear-gradient(145deg, ${palette.bg} 0%, ${palette.surface} 100%)`,
                color: palette.ink,
                border: `1px solid ${palette.border}`,
                boxShadow:
                  '0 28px 68px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255,255,255,0.06)',
              }}
            >
              {/* Dynamic cursor foil sheen */}
              <div
                className="absolute inset-0 pointer-events-none transition-opacity duration-200"
                style={{
                  background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, ${shimmerColor} 0%, transparent 56%)`,
                }}
                aria-hidden="true"
              />

              {/* Diagonal sweeping champagne foil ribbon */}
              <div
                className="absolute inset-y-0 w-1/3 pointer-events-none animate-foil-sweep"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${
                    draft.theme === 'ivory'
                      ? 'rgba(196, 155, 78, 0.16)'
                      : 'rgba(255, 240, 200, 0.11)'
                  } 50%, transparent 100%)`,
                }}
                aria-hidden="true"
              />

              {/* Subtle floating starlight dust motes */}
              <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
                <span
                  className="absolute top-[18%] left-[14%] w-1 h-1 rounded-full animate-mote-a"
                  style={{ backgroundColor: palette.accent }}
                />
                <span
                  className="absolute top-[28%] right-[16%] w-1.5 h-1.5 rounded-full animate-mote-b"
                  style={{ backgroundColor: palette.accent }}
                />
                <span
                  className="absolute bottom-[24%] left-[22%] w-1 h-1 rounded-full animate-mote-c"
                  style={{ backgroundColor: palette.accent }}
                />
                <span
                  className="absolute top-[60%] right-[24%] w-1 h-1 rounded-full animate-mote-a"
                  style={{ backgroundColor: palette.accent }}
                />
              </div>

              {/* Delicate inner letterpress hairline frame */}
              <div
                className="absolute inset-3 sm:inset-4 rounded-xl pointer-events-none"
                style={{ border: `1px solid ${palette.border}`, opacity: 0.55 }}
                aria-hidden="true"
              />

              {/* Sculpted filigree corners */}
              <CornerFlourish
                color={palette.accent}
                className="absolute top-4 left-4 sm:top-5 sm:left-5 opacity-70"
              />
              <CornerFlourish
                color={palette.accent}
                className="absolute top-4 right-4 sm:top-5 sm:right-5 rotate-90 opacity-70"
              />
              <CornerFlourish
                color={palette.accent}
                className="absolute bottom-4 left-4 sm:bottom-5 sm:left-5 -rotate-90 opacity-70"
              />
              <CornerFlourish
                color={palette.accent}
                className="absolute bottom-4 right-4 sm:bottom-5 sm:right-5 rotate-180 opacity-70"
              />

              {/* Top Header */}
              <div className="relative z-10 text-center pt-2 px-4">
                <p
                  className="text-[11px] sm:text-xs tracking-wide truncate"
                  style={{ color: palette.muted }}
                >
                  {preset.nativeLine} · {SEAL_LABELS[draft.seal]}
                </p>
                <p
                  className="font-display italic text-5xl sm:text-6xl lg:text-7xl leading-none mt-2 select-none"
                  style={{ color: palette.accent }}
                >
                  2027
                </p>
              </div>

              {/* Center Message */}
              <div className="relative z-10 text-center max-w-md mx-auto my-auto py-5 px-3">
                <p
                  className="text-xs mb-2.5 font-medium truncate"
                  style={{ color: palette.muted }}
                >
                  For {displayRecipient}
                </p>
                <p
                  className="font-display text-base sm:text-lg lg:text-xl leading-relaxed [text-wrap:balance] break-words"
                  style={{ color: palette.ink }}
                >
                  “{displayMessage}”
                </p>
              </div>

              {/* Bottom Signature & Wax Seal */}
              <div className="relative z-10 flex items-end justify-between gap-4 pb-1 px-2">
                <div className="text-left min-w-0">
                  <p className="text-[11px]" style={{ color: palette.muted }}>
                    With warmth
                  </p>
                  <p
                    className="text-sm font-medium truncate"
                    style={{ color: palette.ink }}
                  >
                    {displaySender}
                  </p>
                </div>
                <div className="animate-drift">
                  <WaxSealBadge
                    motif={draft.seal}
                    bg={palette.sealBg}
                    ink={palette.sealInk}
                    size="md"
                  />
                </div>
              </div>

              {/* User-decorated stickers & festive 2027 stamps */}
              {stickers.length > 0 && (
                <div className="absolute inset-0 z-20 pointer-events-none" data-testid="card-stickers-layer">
                  {stickers.map((sticker) => {
                    const isSelected = selectedStickerId === sticker.id;
                    const def = STICKER_MAP[sticker.stickerId];
                    if (canEditStickers) {
                      return (
                        <button
                          key={sticker.id}
                          type="button"
                          aria-label={`${def.label} sticker (drag to reposition)`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectSticker?.(sticker.id);
                          }}
                          onPointerDown={(e) => handleStickerPointerDown(e, sticker)}
                          onPointerMove={(e) => handleStickerPointerMove(e, sticker)}
                          onPointerUp={handleStickerPointerUp}
                          onPointerCancel={handleStickerPointerUp}
                          style={{
                            left: `${sticker.xPct}%`,
                            top: `${sticker.yPct}%`,
                            transform: `translate(-50%, -50%) rotate(${sticker.rotation}deg) scale(${sticker.scale})`,
                            touchAction: 'none',
                          }}
                          className={`pointer-events-auto absolute p-1 rounded-lg cursor-grab active:cursor-grabbing transition-shadow focus-visible:outline-none ${
                            isSelected
                              ? 'ring-1 ring-[#E5C27A] bg-[#E5C27A]/10'
                              : 'hover:ring-1 hover:ring-[#E5C27A]/45'
                          }`}
                        >
                          <StickerArt
                            stickerId={sticker.stickerId}
                            accent={palette.accent}
                            ink={palette.ink}
                            className="w-11 h-11 sm:w-14 sm:h-14 drop-shadow-md pointer-events-none"
                          />
                        </button>
                      );
                    }
                    return (
                      <div
                        key={sticker.id}
                        style={{
                          left: `${sticker.xPct}%`,
                          top: `${sticker.yPct}%`,
                          transform: `translate(-50%, -50%) rotate(${sticker.rotation}deg) scale(${sticker.scale})`,
                        }}
                        className="absolute p-1 pointer-events-none"
                      >
                        <StickerArt
                          stickerId={sticker.stickerId}
                          accent={palette.accent}
                          ink={palette.ink}
                          className="w-11 h-11 sm:w-14 sm:h-14 drop-shadow-md"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* BACK KEEPSAKE FACE */}
            <div
              aria-hidden={!flipped}
              className={`card-face card-face-back col-start-1 row-start-1 relative rounded-2xl p-6 sm:p-9 lg:p-11 overflow-hidden min-h-[340px] sm:min-h-[390px] lg:aspect-[3/2] flex flex-col items-center justify-between text-center ${
                flipped ? '' : 'pointer-events-none'
              }`}
              style={{
                background: `linear-gradient(155deg, ${palette.surface} 0%, ${palette.bg} 100%)`,
                color: palette.ink,
                border: `1px solid ${palette.border}`,
                boxShadow: '0 28px 68px rgba(0, 0, 0, 0.48)',
              }}
            >
              <div
                className="absolute inset-3 sm:inset-4 rounded-xl pointer-events-none"
                style={{ border: `1px solid ${palette.border}`, opacity: 0.45 }}
                aria-hidden="true"
              />

              <div className="relative z-10 pt-2">
                <p
                  className="text-[11px] sm:text-xs tracking-wide"
                  style={{ color: palette.muted }}
                >
                  Meridian Keepsake · {draft.category.charAt(0).toUpperCase() + draft.category.slice(1)} Edition
                </p>
              </div>

              {/* Monogram Emblem + Scannable High-Contrast QR Code */}
              <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-9 my-auto py-2">
                <div className="flex flex-col items-center">
                  <div
                    className="w-16 h-16 sm:w-22 sm:h-22 rounded-full flex items-center justify-center border relative"
                    style={{ borderColor: palette.border }}
                  >
                    <div
                      className="w-13 h-13 sm:w-18 sm:h-18 rounded-full flex items-center justify-center border border-dashed"
                      style={{ borderColor: palette.border }}
                    >
                      <span
                        className="font-display italic text-lg sm:text-2xl tracking-wide"
                        style={{ color: palette.accent }}
                      >
                        {recipientInitial}·{senderInitial}
                      </span>
                    </div>
                  </div>
                  <p
                    className="mt-2.5 text-xs font-medium"
                    style={{ color: palette.ink }}
                  >
                    {displayRecipient}
                  </p>
                  <p className="text-[11px]" style={{ color: palette.muted }}>
                    from {displaySender}
                  </p>
                </div>

                {qrUrl ? (
                  <div className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={handleOpenQrLink}
                      title={onOpenQrEnvelope ? 'Preview sealed envelope from this QR link' : 'Copy shareable link'}
                      aria-label={onOpenQrEnvelope ? `Test QR link and open sealed envelope for ${displayRecipient}` : `Copy QR link for ${displayRecipient}`}
                      className="p-1.5 rounded-xl bg-white border border-[#E5C27A]/55 shadow-md hover:scale-[1.03] transition-transform cursor-pointer focus-visible:outline-none"
                    >
                      <img
                        data-testid="card-qr-image"
                        data-share-url={shareUrl}
                        src={qrUrl}
                        alt={`Scannable QR code linking to sealed 2027 card for ${displayRecipient}`}
                        className="w-28 h-28 sm:w-32 sm:h-32 block rounded-md [image-rendering:pixelated]"
                      />
                    </button>
                    <p
                      className="mt-2 text-[11px] font-medium"
                      style={{ color: palette.muted }}
                    >
                      Scan to unseal online
                    </p>
                    <div className="mt-1.5 flex items-center gap-3 text-[11px]">
                      <button
                        type="button"
                        onClick={handleCopyQrLink}
                        className="inline-flex items-center gap-1 underline underline-offset-4 cursor-pointer transition-opacity hover:opacity-100 opacity-85"
                        style={{ color: palette.accent }}
                      >
                        {copiedQrLink ? (
                          <>
                            <Check className="w-3 h-3" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            Copy Link
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void downloadQrPng(draft)}
                        className="inline-flex items-center gap-1 underline underline-offset-4 cursor-pointer transition-opacity hover:opacity-100 opacity-85"
                        style={{ color: palette.accent }}
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        Save QR
                      </button>
                    </div>
                  </div>
                ) : qrError ? (
                  <p className="text-xs max-w-[180px]" style={{ color: palette.muted }}>
                    Unable to generate QR preview. Try shortening your message.
                  </p>
                ) : null}
              </div>

              <div className="relative z-10 flex items-center gap-2 text-[11px] pb-1" style={{ color: palette.muted }}>
                <SealGlyph motif={draft.seal} className="w-3.5 h-3.5" />
                <span>{SEAL_LABELS[draft.seal]} · New Year 2027</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {selectedSticker && canEditStickers && !flipped && (
        <div
          role="toolbar"
          aria-label={`Adjust ${STICKER_MAP[selectedSticker.stickerId].label}`}
          className="mt-3 mx-auto max-w-md px-3 py-2 rounded-xl bg-[#0D1323] border border-[#E5C27A]/32 flex flex-wrap items-center justify-center gap-2 text-xs text-[#E5DFD3]"
        >
          <span className="font-medium text-[#E5C27A] mr-1">
            {STICKER_MAP[selectedSticker.stickerId].shortLabel}
          </span>
          <button
            type="button"
            aria-label="Rotate sticker left"
            onClick={() =>
              onUpdateSticker?.(selectedSticker.id, {
                rotation: Math.max(-45, selectedSticker.rotation - 10),
              })
            }
            className="p-1.5 rounded-md border border-[#E5C27A]/20 hover:border-[#E5C27A] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Rotate sticker right"
            onClick={() =>
              onUpdateSticker?.(selectedSticker.id, {
                rotation: Math.min(45, selectedSticker.rotation + 10),
              })
            }
            className="p-1.5 rounded-md border border-[#E5C27A]/20 hover:border-[#E5C27A] cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Shrink sticker"
            onClick={() =>
              onUpdateSticker?.(selectedSticker.id, {
                scale: Math.max(0.6, Math.round((selectedSticker.scale - 0.15) * 100) / 100),
              })
            }
            className="p-1.5 rounded-md border border-[#E5C27A]/20 hover:border-[#E5C27A] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Enlarge sticker"
            onClick={() =>
              onUpdateSticker?.(selectedSticker.id, {
                scale: Math.min(1.6, Math.round((selectedSticker.scale + 0.15) * 100) / 100),
              })
            }
            className="p-1.5 rounded-md border border-[#E5C27A]/20 hover:border-[#E5C27A] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Remove selected sticker"
            onClick={() => {
              onRemoveSticker?.(selectedSticker.id);
              onSelectSticker?.(null);
            }}
            className="p-1.5 rounded-md border border-[#C94A38]/40 text-[#F08C7B] hover:bg-[#C94A38]/15 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {showFlipControl && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-[#A8A39A]">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            aria-pressed={flipped}
            className="px-3.5 py-2 rounded-lg border border-[#E5C27A]/22 text-[#E5DFD3] hover:text-[#E5C27A] hover:border-[#E5C27A]/48 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[38px]"
          >
            <RotateCw
              className={`w-3.5 h-3.5 transition-transform duration-500 ${
                flipped ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
            {flipped ? 'Show Front Face' : 'Flip for QR Keepsake Back'}
          </button>
          <span className="hidden sm:inline text-[#8D887F]">
            {stickers.length > 0
              ? 'Drag stickers on the card to arrange them'
              : 'Move cursor over the card for gold foil sheen'}
          </span>
        </div>
      )}
    </div>
  );
}
