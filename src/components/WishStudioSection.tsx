import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, Download, MailOpen, Send } from 'lucide-react';
import { GREETING_PRESETS, type GreetingLocaleId } from '../types/moods';
import {
  clampSticker,
  createPlacedSticker,
  MAX_CARD_STICKERS,
  STICKER_CATALOG,
  type PlacedSticker,
  type StickerId,
} from '../types/stickers';
import {
  CARD_THEMES,
  SEAL_LABELS,
  type CardThemeId,
  type SealMotifId,
  type WishCategory,
  type WishDraft,
  type WishValidationErrors,
} from '../types/wishes';
import {
  hasValidationErrors,
  POETIC_TEMPLATES,
  validateWishDraft,
} from '../utils/newYearLogic';
import { buildWishShareUrl } from '../utils/qrCode';
import { downloadWishCardPng } from '../utils/exportCard';
import { GreetingCardPreview } from './GreetingCardPreview';
import { SealGlyph } from './SealGlyph';
import { StickerArt } from './StickerArt';
import { ConfettiBurstCanvas } from './ConfettiBurstCanvas';
import type { ConfettiPoint } from '../utils/confetti';

interface WishStudioSectionProps {
  draft: WishDraft;
  onChangeDraft: (next: WishDraft | ((prev: WishDraft) => WishDraft)) => void;
  onReleaseLantern: (draft: WishDraft) => void;
  onPreviewEnvelope: (draft: WishDraft) => void;
}

const THEME_IDS: CardThemeId[] = ['midnight', 'ivory', 'vermilion', 'indigo'];
const SEAL_IDS: SealMotifId[] = ['star', 'crane', 'lotus', 'sun'];
const CATEGORY_OPTIONS: Array<{ id: WishCategory; label: string }> = [
  { id: 'hope', label: 'Hope' },
  { id: 'gratitude', label: 'Gratitude' },
  { id: 'adventure', label: 'Adventure' },
];
const LOCALE_IDS: GreetingLocaleId[] = ['en', 'ja', 'fr', 'es', 'hi', 'zh', 'ko'];

export function WishStudioSection({
  draft,
  onChangeDraft,
  onReleaseLantern,
  onPreviewEnvelope,
}: WishStudioSectionProps) {
  const [errors, setErrors] = useState<WishValidationErrors>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [confettiBurstKey, setConfettiBurstKey] = useState(0);
  const [confettiOrigins, setConfettiOrigins] = useState<{
    primary: ConfettiPoint | null;
    secondary: ConfettiPoint | null;
  }>({ primary: null, secondary: null });
  const [justSealed, setJustSealed] = useState(false);

  const cardWrapRef = useRef<HTMLDivElement | null>(null);
  const submitBtnRef = useRef<HTMLButtonElement | null>(null);
  const sealedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (sealedTimerRef.current !== null) {
        window.clearTimeout(sealedTimerRef.current);
      }
    };
  }, []);

  const stickers = draft.stickers ?? [];
  const canAddMoreStickers = stickers.length < MAX_CARD_STICKERS;

  const handleAddSticker = (stickerId: StickerId) => {
    let placedId: string | null = null;
    let hitLimit = false;
    onChangeDraft((prev) => {
      const current = prev.stickers ?? [];
      if (current.length >= MAX_CARD_STICKERS) {
        hitLimit = true;
        return prev;
      }
      const placed = createPlacedSticker(stickerId, current);
      placedId = placed.id;
      return { ...prev, stickers: [...current, placed] };
    });
    if (hitLimit) {
      showTempStatus(`Up to ${MAX_CARD_STICKERS} stickers & stamps per card.`);
    } else if (placedId) {
      setSelectedStickerId(placedId);
    }
  };

  const handleUpdateSticker = (id: string, patch: Partial<PlacedSticker>) => {
    onChangeDraft((prev) => ({
      ...prev,
      stickers: (prev.stickers ?? []).map((item) =>
        item.id === id ? clampSticker({ ...item, ...patch }) : item
      ),
    }));
  };

  const handleRemoveSticker = (id: string) => {
    onChangeDraft((prev) => ({
      ...prev,
      stickers: (prev.stickers ?? []).filter((item) => item.id !== id),
    }));
    if (selectedStickerId === id) setSelectedStickerId(null);
  };

  const handleClearStickers = () => {
    onChangeDraft((prev) => ({ ...prev, stickers: [] }));
    setSelectedStickerId(null);
  };

  const showTempStatus = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const ensureValid = (): boolean => {
    const found = validateWishDraft(draft);
    setErrors(found);
    return !hasValidationErrors(found);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!ensureValid()) return;

    // Anchor confetti burst at the greeting card preview (wax seal / center) & submit button
    const cardRect = cardWrapRef.current?.getBoundingClientRect();
    const btnRect = submitBtnRef.current?.getBoundingClientRect();
    const primary: ConfettiPoint | null = cardRect
      ? {
          x: cardRect.left + cardRect.width * 0.56,
          y: cardRect.top + Math.min(cardRect.height * 0.52, 240),
        }
      : null;
    const secondary: ConfettiPoint | null = btnRect
      ? {
          x: btnRect.left + btnRect.width * 0.5,
          y: btnRect.top + btnRect.height * 0.5,
        }
      : null;

    setConfettiOrigins({ primary, secondary });
    setConfettiBurstKey((k) => k + 1);
    setJustSealed(true);
    if (sealedTimerRef.current !== null) {
      window.clearTimeout(sealedTimerRef.current);
    }
    sealedTimerRef.current = window.setTimeout(() => {
      setJustSealed(false);
    }, 1850);

    onReleaseLantern(draft);
    showTempStatus(`Wish sealed — lantern released for ${draft.recipient.trim()}.`);
  };

  const handleCopyShareLink = async () => {
    if (!ensureValid()) return;
    const url = buildWishShareUrl(draft);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      showTempStatus('Shareable envelope link copied.');
      window.setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      showTempStatus('Unable to copy automatically. Check browser clipboard permissions.');
    }
  };

  const handleDownloadPng = async () => {
    if (!ensureValid()) return;
    setExporting(true);
    try {
      await downloadWishCardPng(draft);
      showTempStatus('Keepsake card downloaded with scannable QR code.');
    } finally {
      setExporting(false);
    }
  };

  const handlePreview = () => {
    if (!ensureValid()) return;
    onPreviewEnvelope(draft);
  };

  return (
    <section
      id="create"
      aria-labelledby="create-heading"
      className="relative z-20 py-16 sm:py-22 px-4 sm:px-6 lg:px-8 border-t border-[#E5C27A]/14 bg-[#090D17]/76"
    >
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-8 sm:mb-10">
          <p className="text-xs text-[#A8A39A] mb-2">
            Greeting Card Studio · Interactive Keepsakes
          </p>
          <h2
            id="create-heading"
            className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-normal tracking-tight text-[#F5EFE3] [text-wrap:balance]"
          >
            Compose a wish worth keeping
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#B5AEA0] leading-relaxed">
            Watch every edit come alive on your animated letterpress card—flip to preview the QR keepsake back, then release a lantern or share a sealed envelope link.
          </p>
        </div>

        {/* Mobile-first order: live animated card sits ABOVE form on phones/tablets */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Animated 3D Card Preview */}
          <div
            ref={cardWrapRef}
            className="order-1 lg:order-2 lg:col-span-7 lg:sticky lg:top-24 relative"
          >
            {justSealed && (
              <div
                key={confettiBurstKey}
                aria-hidden="true"
                className="absolute -inset-2 rounded-3xl border border-[#E5C27A]/70 pointer-events-none animate-seal-ring-pulse"
              />
            )}
            <GreetingCardPreview
              draft={draft}
              selectedStickerId={selectedStickerId}
              onSelectSticker={setSelectedStickerId}
              onUpdateSticker={handleUpdateSticker}
              onRemoveSticker={handleRemoveSticker}
              onOpenQrEnvelope={onPreviewEnvelope}
            />
          </div>

          {/* Interactive Editor Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="order-2 lg:order-1 lg:col-span-5 space-y-5 p-5 sm:p-6 rounded-2xl bg-[#0D1323]/88 border border-[#E5C27A]/14"
          >
            {/* Recipient & Sender */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="wish-recipient"
                  className="block text-xs font-medium text-[#E5DFD3] mb-1.5"
                >
                  Recipient
                </label>
                <input
                  id="wish-recipient"
                  type="text"
                  maxLength={48}
                  value={draft.recipient}
                  onChange={(e) => {
                    onChangeDraft({ ...draft, recipient: e.target.value });
                    if (errors.recipient) setErrors({ ...errors, recipient: undefined });
                  }}
                  placeholder="Maya"
                  aria-invalid={Boolean(errors.recipient)}
                  aria-describedby={errors.recipient ? 'wish-recipient-error' : undefined}
                  className="w-full min-h-[42px] px-3.5 py-2.5 text-sm rounded-lg bg-[#12192B] border border-[#E5C27A]/18 text-[#F5EFE3] placeholder:text-[#78746D] focus:border-[#E5C27A] focus:outline-none transition-colors"
                />
                {errors.recipient && (
                  <p id="wish-recipient-error" className="mt-1.5 text-xs text-[#F08C7B]">
                    {errors.recipient}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="wish-sender"
                  className="block text-xs font-medium text-[#E5DFD3] mb-1.5"
                >
                  From
                </label>
                <input
                  id="wish-sender"
                  type="text"
                  maxLength={48}
                  value={draft.sender}
                  onChange={(e) => {
                    onChangeDraft({ ...draft, sender: e.target.value });
                    if (errors.sender) setErrors({ ...errors, sender: undefined });
                  }}
                  placeholder="Alex"
                  aria-invalid={Boolean(errors.sender)}
                  aria-describedby={errors.sender ? 'wish-sender-error' : undefined}
                  className="w-full min-h-[42px] px-3.5 py-2.5 text-sm rounded-lg bg-[#12192B] border border-[#E5C27A]/18 text-[#F5EFE3] placeholder:text-[#78746D] focus:border-[#E5C27A] focus:outline-none transition-colors"
                />
                {errors.sender && (
                  <p id="wish-sender-error" className="mt-1.5 text-xs text-[#F08C7B]">
                    {errors.sender}
                  </p>
                )}
              </div>
            </div>

            {/* Wish Message + Poetic Templates */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="wish-message"
                  className="text-xs font-medium text-[#E5DFD3]"
                >
                  Your 2027 Wish
                </label>
                <span className="text-xs text-[#8D887F] font-mono-tabular">
                  {draft.message.length}/260
                </span>
              </div>
              <textarea
                id="wish-message"
                rows={3}
                maxLength={260}
                value={draft.message}
                onChange={(e) => {
                  onChangeDraft({ ...draft, message: e.target.value });
                  if (errors.message) setErrors({ ...errors, message: undefined });
                }}
                placeholder="Write a heartfelt note for the year ahead..."
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? 'wish-message-error' : undefined}
                className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-lg bg-[#12192B] border border-[#E5C27A]/18 text-[#F5EFE3] placeholder:text-[#78746D] focus:border-[#E5C27A] focus:outline-none transition-colors resize-none"
              />
              {errors.message && (
                <p id="wish-message-error" className="mt-1.5 text-xs text-[#F08C7B]">
                  {errors.message}
                </p>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                <span className="text-[#8D887F]">Templates:</span>
                {POETIC_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.title}
                    type="button"
                    onClick={() => {
                      onChangeDraft({
                        ...draft,
                        message: tpl.message,
                        category: tpl.category,
                      });
                      if (errors.message) setErrors({ ...errors, message: undefined });
                    }}
                    className="text-[#CBB68A] hover:text-[#F5EFE3] underline underline-offset-4 decoration-[#E5C27A]/30 hover:decoration-[#E5C27A] transition-colors cursor-pointer whitespace-nowrap py-0.5"
                  >
                    {tpl.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Intention (full width for zero overflow on all devices) */}
            <div>
              <span className="block text-xs font-medium text-[#E5DFD3] mb-1.5">
                Intention
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0A0F1D] border border-[#E5C27A]/14">
                {CATEGORY_OPTIONS.map((cat) => {
                  const active = draft.category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeDraft({ ...draft, category: cat.id })}
                      className={`min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#E5C27A] text-[#0A0D16]'
                          : 'text-[#B5AEA0] hover:text-[#F5EFE3]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Greeting Language */}
            <div>
              <label
                htmlFor="wish-locale"
                className="block text-xs font-medium text-[#E5DFD3] mb-1.5"
              >
                Greeting Language
              </label>
              <select
                id="wish-locale"
                value={draft.locale ?? 'en'}
                onChange={(e) =>
                  onChangeDraft({
                    ...draft,
                    locale: e.target.value as GreetingLocaleId,
                  })
                }
                className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-lg bg-[#12192B] border border-[#E5C27A]/18 text-[#F5EFE3] focus:border-[#E5C27A] focus:outline-none cursor-pointer"
              >
                {LOCALE_IDS.map((locId) => (
                  <option key={locId} value={locId} className="bg-[#0E1424] text-[#F5EFE3]">
                    {GREETING_PRESETS[locId].label} — {GREETING_PRESETS[locId].nativeLine}
                  </option>
                ))}
              </select>
            </div>

            {/* Tactile Paper Finish Swatches */}
            <div>
              <span className="block text-xs font-medium text-[#E5DFD3] mb-2">
                Paper Finish
              </span>
              <div className="grid grid-cols-2 gap-2">
                {THEME_IDS.map((id) => {
                  const t = CARD_THEMES[id];
                  const active = draft.theme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeDraft({ ...draft, theme: id })}
                      className={`group flex items-center gap-2.5 min-h-[46px] px-3 py-2 rounded-lg text-xs font-medium border transition-all text-left cursor-pointer ${
                        active
                          ? 'border-[#E5C27A] bg-[#161E33] text-[#F5EFE3] shadow-sm'
                          : 'border-[#E5C27A]/14 bg-[#0B101E] text-[#B5AEA0] hover:text-[#F5EFE3] hover:border-[#E5C27A]/35'
                      }`}
                    >
                      <span
                        className="w-7 h-5 rounded shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
                        style={{
                          background: `linear-gradient(135deg, ${t.bg}, ${t.surface})`,
                          border: `1px solid ${t.border}`,
                        }}
                        aria-hidden="true"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: t.accent }}
                        />
                      </span>
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wax Seal Emblems */}
            <div>
              <span className="block text-xs font-medium text-[#E5DFD3] mb-2">
                Seal Emblem
              </span>
              <div className="grid grid-cols-4 gap-2">
                {SEAL_IDS.map((id) => {
                  const active = draft.seal === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeDraft({ ...draft, seal: id })}
                      className={`group flex flex-col items-center justify-center gap-1 min-h-[54px] px-1.5 py-2 rounded-lg text-xs border transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#E5C27A] bg-[#161E33] text-[#F5EFE3]'
                          : 'border-[#E5C27A]/14 bg-[#0B101E] text-[#B5AEA0] hover:text-[#F5EFE3] hover:border-[#E5C27A]/35'
                      }`}
                    >
                      <span className="transition-transform duration-200 group-hover:-translate-y-0.5">
                        <SealGlyph motif={id} className="w-4 h-4" />
                      </span>
                      <span>{SEAL_LABELS[id].split(' ').pop()}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stickers & Festive 2027 Stamps */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-medium text-[#E5DFD3]">
                  Stickers &amp; Stamps
                </span>
                <div className="flex items-center gap-2.5 text-[11px]">
                  <span className="text-[#8D887F] font-mono-tabular">
                    {stickers.length}/{MAX_CARD_STICKERS}
                  </span>
                  {stickers.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearStickers}
                      className="text-[#CBB68A] hover:text-[#F5EFE3] underline underline-offset-4 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <div
                className="grid grid-cols-4 gap-2"
                role="group"
                aria-label="Add stickers and stamps to card"
              >
                {STICKER_CATALOG.map((item) => {
                  const palette = CARD_THEMES[draft.theme];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!canAddMoreStickers}
                      aria-label={`Add ${item.label}`}
                      onClick={() => handleAddSticker(item.id)}
                      className="group flex flex-col items-center justify-center gap-1 min-h-[64px] px-1 py-2 rounded-lg text-[11px] border border-[#E5C27A]/14 bg-[#0B101E] text-[#B5AEA0] hover:text-[#F5EFE3] hover:border-[#E5C27A]/45 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <span className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-105">
                        <StickerArt
                          stickerId={item.id}
                          accent={draft.theme === 'ivory' ? '#E5C27A' : palette.accent}
                          ink="#F5EFE3"
                          className="w-7 h-7"
                        />
                      </span>
                      <span className="truncate max-w-full">{item.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-[11px] text-[#8D887F]">
                Tap to place gold stars, clocks, or 2027 stamps—drag on the card to arrange.
              </p>
            </div>

            {/* Primary & Secondary Actions */}
            <div className="pt-1 space-y-2.5">
              <button
                ref={submitBtnRef}
                type="submit"
                className={`w-full min-h-[46px] px-5 py-3 text-sm font-medium rounded-lg active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
                  justSealed
                    ? 'bg-[#F0D394] text-[#0A0D16] ring-2 ring-[#E5C27A]/55'
                    : 'bg-[#E5C27A] text-[#0A0D16] hover:bg-[#F0D394]'
                }`}
              >
                {justSealed ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Wish Sealed!
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" aria-hidden="true" />
                    Release Lantern &amp; Save
                  </>
                )}
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handlePreview}
                  className="min-h-[42px] px-2 py-2.5 text-xs font-medium rounded-lg border border-[#E5C27A]/24 text-[#F5EFE3] hover:bg-[#161E33] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <MailOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Preview</span>
                  <span className="sm:hidden">Seal</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="min-h-[42px] px-2 py-2.5 text-xs font-medium rounded-lg border border-[#E5C27A]/24 text-[#F5EFE3] hover:bg-[#161E33] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {copiedLink ? (
                    <Check className="w-3.5 h-3.5 text-[#E5C27A] shrink-0" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  {copiedLink ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleDownloadPng}
                  className="min-h-[42px] px-2 py-2.5 text-xs font-medium rounded-lg border border-[#E5C27A]/24 text-[#F5EFE3] hover:bg-[#161E33] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {exporting ? 'Saving…' : 'PNG'}
                </button>
              </div>

              {statusMessage && (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-xs text-[#E5C27A] pt-1 text-center sm:text-left"
                >
                  {statusMessage}
                </p>
              )}
            </div>
          </form>
        </div>
      </div>

      <ConfettiBurstCanvas
        burstKey={confettiBurstKey}
        theme={draft.theme}
        primaryOrigin={confettiOrigins.primary}
        secondaryOrigin={confettiOrigins.secondary}
      />
    </section>
  );
}
