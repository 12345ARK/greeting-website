import { useEffect, useMemo, useState } from 'react';
import {
  getCountdownParts,
  getWorldCityTargets,
  padTwo,
} from '../utils/newYearLogic';

interface CountdownSectionProps {
  onCelebrate: () => void;
  onOpenTenSecondCountdown: () => void;
}

export function CountdownSection({
  onCelebrate,
  onOpenTenSecondCountdown,
}: CountdownSectionProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedCityId, setSelectedCityId] = useState('local');

  const cities = useMemo(() => getWorldCityTargets(nowMs), []);
  const activeCity = cities.find((c) => c.id === selectedCityId) ?? cities[0];

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const parts = getCountdownParts(activeCity.targetMs, nowMs);

  return (
    <section
      id="countdown"
      aria-labelledby="countdown-heading"
      className="relative z-20 py-24 sm:py-28 px-6 border-t border-[#E5C27A]/14 bg-[#070A12]/48"
    >
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-12 border-b border-[#E5C27A]/14">
          <div>
            <p className="text-xs tracking-wide text-[#A8A39A] mb-3">
              Global Midnight · {activeCity.regionLabel} · {activeCity.offsetLabel}
            </p>
            <h2
              id="countdown-heading"
              className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-normal tracking-tight text-[#F5EFE3] [text-wrap:balance]"
            >
              Counting down to the first light of 2027
            </h2>
          </div>

          {/* Interactive segmented timezone switcher */}
          <div
            role="tablist"
            aria-label="Select midnight timezone"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-lg bg-[#0F1526] border border-[#E5C27A]/14 w-full sm:w-auto self-start md:self-auto"
          >
            {cities.map((city) => {
              const isActive = city.id === selectedCityId;
              return (
                <button
                  key={city.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCityId(city.id)}
                  className={`min-h-[38px] px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#E5C27A] text-[#0A0D16]'
                      : 'text-[#B5AEA0] hover:text-[#F5EFE3]'
                  }`}
                >
                  {city.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live horological numerals */}
        {parts.isArrived ? (
          <div className="py-16 text-center">
            <p className="font-display italic text-5xl sm:text-6xl text-gold-foil mb-4">
              Happy New Year 2027
            </p>
            <p className="text-base text-[#B5AEA0] max-w-xl mx-auto mb-8">
              Midnight has arrived in {activeCity.name}. May the twelve months ahead bring warmth, clarity, and wonder.
            </p>
            <button
              type="button"
              onClick={onCelebrate}
              className="px-6 py-3 text-sm font-medium bg-[#E5C27A] text-[#0A0D16] rounded-lg hover:bg-[#F0D394] transition-colors whitespace-nowrap cursor-pointer"
            >
              Fire Another Salute
            </button>
          </div>
        ) : (
          <div className="py-12 sm:py-16">
            <div
              className="grid grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10 text-center md:text-left"
              data-testid="countdown-grid"
            >
              {[
                { label: 'Days', value: padTwo(parts.days) },
                { label: 'Hours', value: padTwo(parts.hours) },
                { label: 'Minutes', value: padTwo(parts.minutes) },
                { label: 'Seconds', value: padTwo(parts.seconds) },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="pb-6 border-b border-[#E5C27A]/14 flex flex-col justify-between"
                >
                  <span className="font-mono-tabular text-5xl sm:text-6xl lg:text-7xl font-normal tracking-tight text-[#F5EFE3]">
                    {unit.value}
                  </span>
                  <span className="mt-3 text-xs text-[#A8A39A]">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Subtle year completion hairline bar + 10s finale rehearsal */}
            <div className="mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center justify-between text-xs text-[#A8A39A] mb-2.5">
                  <span>Journey through 2026</span>
                  <span className="font-mono-tabular text-[#E5C27A]">
                    {parts.yearProgressPct.toFixed(2)}% complete
                  </span>
                </div>
                <div className="h-[2px] w-full bg-[#F5EFE3]/10 overflow-hidden rounded-full">
                  <div
                    className="h-full bg-[#E5C27A] transition-transform duration-500 origin-left"
                    style={{ transform: `scaleX(${parts.yearProgressPct / 100})` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenTenSecondCountdown}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-[#E5C27A]/28 text-[#F5EFE3] hover:bg-[#141B2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                Play 10s Countdown
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
