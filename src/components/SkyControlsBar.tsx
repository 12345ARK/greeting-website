import { Orbit, Snowflake, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  FIREWORK_STYLES,
  SKY_MOODS,
  type FireworkStyleId,
  type SkyMoodId,
} from '../types/moods';
import type { CameraViewMode } from '../three/buildObservatoryScene';

interface SkyControlsBarProps {
  mood: SkyMoodId;
  onMoodChange: (next: SkyMoodId) => void;
  fireworkStyle: FireworkStyleId;
  onFireworkStyleChange: (next: FireworkStyleId) => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
  showConstellation: boolean;
  onToggleConstellation: () => void;
  constellationWord: string;
  onConstellationWordChange: (next: string) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  cameraMode: CameraViewMode;
  onCycleCameraMode: () => void;
}

const MOOD_ORDER: SkyMoodId[] = ['midnight', 'aurora', 'dawn', 'lanterns'];

export function SkyControlsBar({
  mood,
  onMoodChange,
  fireworkStyle,
  onFireworkStyleChange,
  snowEnabled,
  onToggleSnow,
  showConstellation,
  onToggleConstellation,
  constellationWord,
  onConstellationWordChange,
  soundEnabled,
  onToggleSound,
  cameraMode,
  onCycleCameraMode,
}: SkyControlsBarProps) {
  const cameraLabel =
    cameraMode === 'orbit' ? 'Orbit' : cameraMode === 'horizon' ? 'Horizon' : 'Zenith';

  return (
    <div
      role="region"
      aria-label="Sky mood and animation controls"
      className="relative z-20 mt-8 sm:mt-10 mx-auto w-full max-w-4xl px-3 sm:px-4 py-3 rounded-xl bg-[#0B101D]/88 border border-[#E5C27A]/18 flex flex-col lg:flex-row items-center justify-center gap-3 lg:gap-4"
    >
      {/* Switchable Sky Moods */}
      <div className="grid grid-cols-4 sm:flex items-center gap-1 p-0.5 rounded-lg bg-[#070A12]/70 border border-[#E5C27A]/10 w-full sm:w-auto">
        {MOOD_ORDER.map((id) => {
          const item = SKY_MOODS[id];
          const active = mood === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onMoodChange(id)}
              className={`min-h-[36px] px-2 sm:px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#E5C27A] text-[#0A0D16]'
                  : 'text-[#B5AEA0] hover:text-[#F5EFE3]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Firework Style & Atmospheric toggles */}
      <div className="flex flex-wrap items-center justify-center gap-2 w-full lg:w-auto">
        <label className="inline-flex items-center gap-1.5 text-xs text-[#B5AEA0] shrink-0">
          <span className="whitespace-nowrap">Burst</span>
          <select
            aria-label="Firework style"
            value={fireworkStyle}
            onChange={(e) => onFireworkStyleChange(e.target.value as FireworkStyleId)}
            className="min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#101626] border border-[#E5C27A]/18 text-[#F5EFE3] focus:border-[#E5C27A] focus:outline-none cursor-pointer"
          >
            {FIREWORK_STYLES.map((style) => (
              <option key={style.id} value={style.id} className="bg-[#0E1424]">
                {style.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          aria-pressed={snowEnabled}
          onClick={onToggleSnow}
          className={`min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            snowEnabled
              ? 'border-[#E5C27A]/60 bg-[#E5C27A]/15 text-[#F5EFE3]'
              : 'border-[#E5C27A]/16 text-[#B5AEA0] hover:text-[#F5EFE3]'
          }`}
        >
          <Snowflake className="w-3.5 h-3.5" aria-hidden="true" />
          Snow
        </button>

        <button
          type="button"
          aria-pressed={showConstellation}
          onClick={onToggleConstellation}
          className={`min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            showConstellation
              ? 'border-[#E5C27A]/60 bg-[#E5C27A]/15 text-[#F5EFE3]'
              : 'border-[#E5C27A]/16 text-[#B5AEA0] hover:text-[#F5EFE3]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          Stars
        </button>

        {showConstellation && (
          <input
            type="text"
            aria-label="Constellation text"
            maxLength={8}
            value={constellationWord}
            onChange={(e) => onConstellationWordChange(e.target.value)}
            placeholder="2027"
            className="w-20 min-h-[36px] px-2 py-1 text-xs font-mono-tabular uppercase rounded-md bg-[#101626] border border-[#E5C27A]/26 text-[#F5EFE3] placeholder:text-[#78746D] focus:border-[#E5C27A] focus:outline-none"
          />
        )}

        <button
          type="button"
          onClick={onCycleCameraMode}
          aria-label={`Switch 3D camera view (currently ${cameraLabel})`}
          className="min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#E5C27A]/16 text-[#B5AEA0] hover:text-[#F5EFE3] hover:border-[#E5C27A]/45 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Orbit className="w-3.5 h-3.5" aria-hidden="true" />
          3D: {cameraLabel}
        </button>

        <button
          type="button"
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          onClick={onToggleSound}
          className={`min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            soundEnabled
              ? 'border-[#E5C27A]/60 bg-[#E5C27A]/15 text-[#F5EFE3]'
              : 'border-[#E5C27A]/16 text-[#B5AEA0] hover:text-[#F5EFE3]'
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          {soundEnabled ? 'On' : 'Muted'}
        </button>
      </div>
    </div>
  );
}
