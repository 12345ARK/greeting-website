import { MailOpen, Send, Trash2 } from 'lucide-react';
import {
  CARD_THEMES,
  SEAL_LABELS,
  type WishFilter,
  type WishRecord,
} from '../types/wishes';
import { filterWishes, formatWishDate } from '../utils/newYearLogic';
import { SealGlyph } from './SealGlyph';
import lanternBackdrop from '../assets/images/lantern_sky_backdrop_1797775975703.jpg';

interface WishArchiveSectionProps {
  wishes: WishRecord[];
  filter: WishFilter;
  onFilterChange: (next: WishFilter) => void;
  onOpenWish: (wish: WishRecord) => void;
  onLaunchWishLantern: (wish: WishRecord) => void;
  onDeleteWish: (id: string) => void;
}

const FILTER_TABS: Array<{ id: WishFilter; label: string }> = [
  { id: 'all', label: 'All Wishes' },
  { id: 'hope', label: 'Hope' },
  { id: 'gratitude', label: 'Gratitude' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'mine', label: 'My Wishes' },
];

export function WishArchiveSection({
  wishes,
  filter,
  onFilterChange,
  onOpenWish,
  onLaunchWishLantern,
  onDeleteWish,
}: WishArchiveSectionProps) {
  const visible = filterWishes(wishes, filter);
  const myCount = wishes.filter((w) => w.isMine).length;

  return (
    <section
      id="wishes"
      aria-labelledby="wishes-heading"
      className="relative z-20 py-24 sm:py-28 px-6 border-t border-[#E5C27A]/12 overflow-hidden"
    >
      {/* Atmospheric sky lantern tint layered lightly over the live 3D sky */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <img
          src={lanternBackdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-bottom opacity-24"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(7,9,15,0.82) 0%, rgba(7,9,15,0.52) 52%, rgba(7,9,15,0.86) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
          <div>
            <p className="text-xs text-[#A8A39A] mb-3">
              Lantern Archive · {wishes.length} blessings · {myCount} created by you
            </p>
            <h2
              id="wishes-heading"
              className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-normal tracking-tight text-[#F5EFE3] [text-wrap:balance]"
            >
              Lanterns drifting into 2027
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter wishes"
            className="flex items-center gap-1 p-1 rounded-lg bg-[#0F1526]/90 border border-[#E5C27A]/14 w-full sm:w-auto overflow-x-auto self-start md:self-auto"
          >
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onFilterChange(tab.id)}
                  className={`min-h-[36px] px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#E5C27A] text-[#0A0D16]'
                      : 'text-[#B5AEA0] hover:text-[#F5EFE3]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="py-16 px-6 text-center rounded-xl border border-[#E5C27A]/14 bg-[#0C1221]/80">
            <p className="font-display text-2xl text-[#F5EFE3] mb-2">
              No lanterns in this view yet
            </p>
            <p className="text-sm text-[#A8A39A] max-w-md mx-auto">
              {filter === 'mine'
                ? 'Compose your first personalized wish above and release it into the sky.'
                : 'Try selecting another category to read blessings shared for 2027.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6" data-testid="wish-list">
            {visible.map((wish) => {
              const palette = CARD_THEMES[wish.theme];
              return (
                <article
                  key={wish.id}
                  className="rounded-xl p-6 sm:p-7 bg-[#0E1424]/92 border border-[#E5C27A]/16 flex flex-col justify-between gap-6 transition-all duration-300 hover:border-[#E5C27A]/40 hover:-translate-y-1"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs text-[#A8A39A] mb-4">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="capitalize text-[#E5C27A]">
                          {wish.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{formatWishDate(wish.createdAt)}</span>
                        {wish.isMine && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#F5EFE3]">Yours</span>
                          </>
                        )}
                      </div>
                      <span
                        className="inline-flex items-center gap-1.5 shrink-0"
                        style={{ color: palette.accent }}
                        title={SEAL_LABELS[wish.seal]}
                      >
                        <SealGlyph motif={wish.seal} className="w-3.5 h-3.5" />
                      </span>
                    </div>

                    <h3 className="text-sm font-medium text-[#E5DFD3] mb-2.5">
                      For {wish.recipient}
                    </h3>
                    <p className="font-display text-lg sm:text-xl leading-relaxed text-[#F5EFE3]">
                      “{wish.message}”
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E5C27A]/10 flex items-center justify-between gap-4">
                    <span className="text-xs text-[#A8A39A] truncate">
                      From {wish.sender}
                    </span>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLaunchWishLantern(wish)}
                        aria-label={`Launch lantern for ${wish.recipient}`}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#E5DFD3] hover:text-[#E5C27A] rounded-md border border-[#E5C27A]/18 hover:border-[#E5C27A]/40 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3 h-3" aria-hidden="true" />
                        Launch
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenWish(wish)}
                        aria-label={`Open card for ${wish.recipient}`}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#E5DFD3] hover:text-[#E5C27A] rounded-md border border-[#E5C27A]/18 hover:border-[#E5C27A]/40 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <MailOpen className="w-3 h-3" aria-hidden="true" />
                        Open
                      </button>
                      {wish.isMine && (
                        <button
                          type="button"
                          onClick={() => onDeleteWish(wish.id)}
                          aria-label={`Delete wish for ${wish.recipient}`}
                          className="p-1.5 text-[#A8A39A] hover:text-[#F08C7B] rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
