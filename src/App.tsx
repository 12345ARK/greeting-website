import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowDown } from 'lucide-react';
import {
  SKY_MOODS,
  type FireworkStyleId,
  type SkyMoodId,
} from './types/moods';
import type { WishDraft, WishFilter, WishRecord } from './types/wishes';
import {
  buildWishRecord,
  decodeWishParams,
  LOCAL_STORAGE_WISHES_KEY,
  POETIC_TEMPLATES,
  SEEDED_WISHES,
} from './utils/newYearLogic';
import { soundEngine } from './utils/soundEngine';
import { Meridian3DWorld, type Meridian3DHandle } from './components/Meridian3DWorld';
import type { CameraViewMode } from './three/buildObservatoryScene';
import { SkyControlsBar } from './components/SkyControlsBar';
import { CountdownSection } from './components/CountdownSection';
import { WishStudioSection } from './components/WishStudioSection';
import { WishArchiveSection } from './components/WishArchiveSection';
import { EnvelopeModal } from './components/EnvelopeModal';
import { MidnightCountdownModal } from './components/MidnightCountdownModal';

function loadInitialWishes(): WishRecord[] {
  if (typeof window === 'undefined') return [...SEEDED_WISHES];
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_WISHES_KEY);
    if (!raw) return [...SEEDED_WISHES];
    const parsed = JSON.parse(raw) as WishRecord[];
    if (!Array.isArray(parsed)) return [...SEEDED_WISHES];
    const userWishes = parsed.filter(
      (item) => item && typeof item.id === 'string' && typeof item.recipient === 'string'
    );
    return [...userWishes, ...SEEDED_WISHES];
  } catch {
    return [...SEEDED_WISHES];
  }
}

export default function App() {
  const skyRef = useRef<Meridian3DHandle | null>(null);
  const sealScrollTimerRef = useRef<number | null>(null);
  const [wishes, setWishes] = useState<WishRecord[]>(() => loadInitialWishes());
  const [filter, setFilter] = useState<WishFilter>('all');
  const [saluteActive, setSaluteActive] = useState(false);
  const [saluteCount, setSaluteCount] = useState(0);
  const [envelopeDraft, setEnvelopeDraft] = useState<WishDraft | null>(null);
  const [countdownModalOpen, setCountdownModalOpen] = useState(false);

  // Interactive 3D Sky Observatory preferences
  const [mood, setMood] = useState<SkyMoodId>('midnight');
  const [fireworkStyle, setFireworkStyle] = useState<FireworkStyleId>('chrysanthemum');
  const [snowEnabled, setSnowEnabled] = useState(false);
  const [showConstellation, setShowConstellation] = useState(false);
  const [constellationWord, setConstellationWord] = useState('2027');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [cameraMode, setCameraMode] = useState<CameraViewMode>('orbit');

  const [draft, setDraft] = useState<WishDraft>({
    recipient: 'Someone Dear',
    sender: 'Your Name',
    message: POETIC_TEMPLATES[0].message,
    theme: 'midnight',
    seal: 'star',
    category: 'hope',
    locale: 'en',
    stickers: [],
  });

  const activeMood = SKY_MOODS[mood];

  useEffect(() => {
    try {
      const mine = wishes.filter((w) => w.isMine);
      window.localStorage.setItem(LOCAL_STORAGE_WISHES_KEY, JSON.stringify(mine));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishes]);

  useEffect(() => {
    const shared = decodeWishParams(window.location.search);
    if (shared) {
      setDraft(shared);
      setEnvelopeDraft(shared);
    }
    return () => {
      if (sealScrollTimerRef.current !== null) {
        window.clearTimeout(sealScrollTimerRef.current);
      }
    };
  }, []);

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  };

  const handleCycleCameraMode = () => {
    setCameraMode((prev) =>
      prev === 'orbit' ? 'horizon' : prev === 'horizon' ? 'zenith' : 'orbit'
    );
  };

  const triggerSalute = () => {
    skyRef.current?.launchSalute();
    setSaluteActive(true);
    setSaluteCount((c) => c + 1);
    window.setTimeout(() => {
      setSaluteActive(false);
    }, 3400);
  };

  const handleHeroCanvasClick = (e: MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('a, button, input, textarea, select')) return;
    skyRef.current?.launchBurst(e.clientX, e.clientY);
  };

  const handleReleaseLantern = (submitted: WishDraft) => {
    const record = buildWishRecord(submitted);
    setWishes((prev) => [record, ...prev]);
    setFilter('mine');
    skyRef.current?.launchLantern(`For ${record.recipient}`);
    skyRef.current?.launchSalute();
    if (sealScrollTimerRef.current !== null) {
      window.clearTimeout(sealScrollTimerRef.current);
    }
    // Let the confetti burst play visibly inside the studio before scrolling to the archive
    sealScrollTimerRef.current = window.setTimeout(() => {
      document.getElementById('wishes')?.scrollIntoView({ behavior: 'smooth' });
    }, 1350);
  };

  const handleDeleteWish = (id: string) => {
    setWishes((prev) => prev.filter((item) => item.id !== id));
  };

  const handleLaunchWishLantern = (wish: WishRecord) => {
    skyRef.current?.launchLantern(`For ${wish.recipient}`);
    skyRef.current?.launchBurst(
      window.innerWidth * (0.25 + Math.random() * 0.5),
      window.innerHeight * (0.22 + Math.random() * 0.18)
    );
  };

  return (
    <div
      className="min-h-screen text-[#F5EFE3] relative overflow-x-clip transition-colors duration-700"
      style={{ backgroundColor: activeMood.baseBg }}
    >
      {/* Live full-viewport 3D Three.js Observatory World */}
      <Meridian3DWorld
        ref={skyRef}
        mood={mood}
        fireworkStyle={fireworkStyle}
        snowEnabled={snowEnabled}
        constellationWord={constellationWord}
        showConstellation={showConstellation}
        cameraMode={cameraMode}
      />

      {/* Strict 3-zone Top Navigation Bar (solid tinted surface over WebGL) */}
      <header
        className="sticky top-0 z-40 h-16 px-6 lg:px-10 flex items-center justify-between gap-8 border-b border-[#E5C27A]/14 transition-colors duration-700"
        style={{ backgroundColor: `${activeMood.baseBg}eb` }}
      >
        <a
          href="#sky"
          className="font-display text-lg tracking-tight text-[#F5EFE3] whitespace-nowrap shrink-0"
        >
          Meridian 2027
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm text-[#B5AEA0]"
        >
          <a href="#sky" className="hover:text-[#F5EFE3] transition-colors whitespace-nowrap shrink-0">
            Sky
          </a>
          <a href="#countdown" className="hover:text-[#F5EFE3] transition-colors whitespace-nowrap shrink-0">
            Countdown
          </a>
          <a href="#create" className="hover:text-[#F5EFE3] transition-colors whitespace-nowrap shrink-0">
            Create Card
          </a>
          <a href="#wishes" className="hover:text-[#F5EFE3] transition-colors whitespace-nowrap shrink-0">
            Wishes
          </a>
        </nav>

        <button
          type="button"
          onClick={triggerSalute}
          style={{
            backgroundColor: activeMood.accent,
            color: activeMood.accentInk,
          }}
          className="px-4 py-2 text-xs font-medium rounded-lg hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          Launch Salute
        </button>
      </header>

      <main>
        {/* Full-bleed Atmospheric Hero */}
        <section
          id="sky"
          onClick={handleHeroCanvasClick}
          data-salute-count={saluteCount}
          data-mood={mood}
          className="relative min-h-[calc(100svh-4rem)] flex flex-col items-center justify-center px-6 pt-14 pb-20 text-center cursor-crosshair overflow-hidden"
        >
          {/* Subtle radial midnight veil behind hero text so 3D armillary rings frame the copy with crisp readability */}
          <div
            className="absolute inset-0 pointer-events-none"
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(ellipse 68% 58% at 50% 48%, rgba(5,8,17,0.72) 0%, rgba(5,8,17,0.34) 55%, rgba(5,8,17,0.52) 100%)',
            }}
          />

          <div className="relative z-20 max-w-4xl mx-auto">
            <p className="text-xs sm:text-sm text-[#D6CEBE] mb-4">
              {activeMood.label} Observatory · Wishing You Light &amp; Wonder
            </p>

            <div className="relative flex flex-col items-center justify-center">
              <div key={saluteCount} className={saluteActive ? 'animate-flip-in' : ''}>
                <p className="font-display italic text-7xl sm:text-8xl lg:text-[9rem] leading-[0.92] tracking-tight text-gold-foil select-none">
                  2027
                </p>
              </div>
            </div>

            <h1 className="mt-4 font-display text-3xl sm:text-4xl lg:text-[3rem] font-normal tracking-tight text-[#F5EFE3] [text-wrap:balance]">
              Happy New Year, across every horizon
            </h1>

            <p className="mt-4 text-sm sm:text-base text-[#C9C3B7] max-w-xl mx-auto leading-relaxed">
              Click anywhere in the night sky to light a firework, release a glowing wish lantern, or send a wax-sealed greeting card to someone you love.
            </p>

            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <a
                href="#create"
                style={{
                  backgroundColor: activeMood.accent,
                  color: activeMood.accentInk,
                }}
                className="px-6 py-3 text-sm font-medium rounded-lg hover:brightness-105 transition-all whitespace-nowrap shrink-0"
              >
                Create a 2027 Card
              </a>
              <button
                type="button"
                onClick={() => setEnvelopeDraft(draft)}
                className="px-6 py-3 text-sm font-medium rounded-lg border border-[#E5C27A]/38 bg-[#090E1A]/82 text-[#F5EFE3] hover:bg-[#121829]/92 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Sample Letter
              </button>
            </div>

            {/* Interactive Sky & 3D Camera Controls Strip */}
            <SkyControlsBar
              mood={mood}
              onMoodChange={setMood}
              fireworkStyle={fireworkStyle}
              onFireworkStyleChange={setFireworkStyle}
              snowEnabled={snowEnabled}
              onToggleSnow={() => setSnowEnabled((s) => !s)}
              showConstellation={showConstellation}
              onToggleConstellation={() => setShowConstellation((c) => !c)}
              constellationWord={constellationWord}
              onConstellationWordChange={setConstellationWord}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              cameraMode={cameraMode}
              onCycleCameraMode={handleCycleCameraMode}
            />

            {saluteActive && (
              <p
                role="status"
                aria-live="polite"
                className="mt-5 text-xs text-[#E5C27A] animate-flip-in"
              >
                2026 gives way to 2027 — wishing you a luminous year ahead.
              </p>
            )}
          </div>

          <a
            href="#countdown"
            aria-label="Scroll to countdown"
            className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 inline-flex flex-col items-center gap-1 text-xs text-[#D6CEBE] hover:text-[#E5C27A] transition-colors"
          >
            <span>Explore</span>
            <ArrowDown className="w-4 h-4 animate-cue-glide" aria-hidden="true" />
          </a>
        </section>

        <CountdownSection
          onCelebrate={triggerSalute}
          onOpenTenSecondCountdown={() => setCountdownModalOpen(true)}
        />

        <WishStudioSection
          draft={draft}
          onChangeDraft={setDraft}
          onReleaseLantern={handleReleaseLantern}
          onPreviewEnvelope={(d) => setEnvelopeDraft(d)}
        />

        <WishArchiveSection
          wishes={wishes}
          filter={filter}
          onFilterChange={setFilter}
          onOpenWish={(wish) =>
            setEnvelopeDraft({
              recipient: wish.recipient,
              sender: wish.sender,
              message: wish.message,
              theme: wish.theme,
              seal: wish.seal,
              category: wish.category,
              locale: wish.locale ?? 'en',
              stickers: wish.stickers ?? [],
            })
          }
          onLaunchWishLantern={handleLaunchWishLantern}
          onDeleteWish={handleDeleteWish}
        />
      </main>

      <footer
        className="relative z-20 border-t border-[#E5C27A]/12 px-6 py-12 transition-colors duration-700"
        style={{ backgroundColor: activeMood.baseBg }}
      >
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-lg text-[#F5EFE3]">Meridian 2027</p>
            <p className="text-xs text-[#8D887F] mt-1">
              Crafted for midnight greetings, lantern wishes, and quiet new beginnings.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#A8A39A]">
            <a href="#sky" className="hover:text-[#F5EFE3] transition-colors whitespace-nowrap">
              Night Sky
            </a>
            <a href="#countdown" className="hover:text-[#F5EFE3] transition-colors whitespace-nowrap">
              Countdown
            </a>
            <a href="#create" className="hover:text-[#F5EFE3] transition-colors whitespace-nowrap">
              Create Card
            </a>
            <a href="#wishes" className="hover:text-[#F5EFE3] transition-colors whitespace-nowrap">
              Wishes
            </a>
          </div>
        </div>
      </footer>

      <EnvelopeModal
        draft={envelopeDraft}
        onClose={() => setEnvelopeDraft(null)}
        onUnsealFireworks={triggerSalute}
      />

      <MidnightCountdownModal
        open={countdownModalOpen}
        onClose={() => setCountdownModalOpen(false)}
        onMidnightBurst={triggerSalute}
        onTickBurst={(step) => {
          const x = window.innerWidth * (0.2 + ((step * 17) % 60) / 100);
          const y = window.innerHeight * (0.18 + ((step * 13) % 24) / 100);
          skyRef.current?.launchBurst(x, y, step % 2 === 0 ? 'ring' : 'peony');
        }}
      />
    </div>
  );
}
