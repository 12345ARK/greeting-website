import type { StickerId } from '../types/stickers';

interface StickerArtProps {
  stickerId: StickerId;
  accent?: string;
  ink?: string;
  className?: string;
}

/**
 * Crisp vector gold-foil stickers and vintage postage stamps rendered on cards,
 * inside the sticker picker tray, and in the sealed envelope viewer.
 */
export function StickerArt({
  stickerId,
  accent = '#E5C27A',
  ink = '#F5EFE3',
  className = 'w-12 h-12',
}: StickerArtProps) {
  switch (stickerId) {
    case 'gold-star':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 4 L37.8 26.2 L60 32 L37.8 37.8 L32 60 L26.2 37.8 L4 32 L26.2 26.2 Z"
            fill={accent}
            fillOpacity="0.92"
            stroke="#FFF4D6"
            strokeWidth="1"
          />
          <path
            d="M32 14 L34.8 29.2 L50 32 L34.8 34.8 L32 50 L29.2 34.8 L14 32 L29.2 29.2 Z"
            fill="#FFF7E2"
            fillOpacity="0.65"
          />
          <circle cx="14" cy="14" r="2.2" fill={accent} />
          <circle cx="50" cy="50" r="1.8" fill={accent} fillOpacity="0.8" />
        </svg>
      );

    case 'midnight-clock':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="rgba(10,14,24,0.68)" stroke={accent} strokeWidth="2.2" />
          <circle cx="32" cy="32" r="21.5" stroke={accent} strokeWidth="0.9" strokeDasharray="2 3" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * Math.PI) / 6;
            return (
              <line
                key={i}
                x1={32 + Math.cos(a) * 17.5}
                y1={32 + Math.sin(a) * 17.5}
                x2={32 + Math.cos(a) * 20.5}
                y2={32 + Math.sin(a) * 20.5}
                stroke={i % 3 === 0 ? accent : ink}
                strokeWidth={i % 3 === 0 ? '2' : '1.1'}
                strokeLinecap="round"
              />
            );
          })}
          <text
            x="32"
            y="18"
            textAnchor="middle"
            fill={accent}
            fontSize="6.5"
            fontFamily="Georgia, serif"
            fontWeight="bold"
          >
            XII
          </text>
          {/* Hands striking midnight */}
          <line x1="32" y1="32" x2="32" y2="19" stroke="#FFF4D6" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="32" y1="32" x2="30" y2="21.5" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="32" cy="32" r="2.6" fill={accent} />
        </svg>
      );

    case 'emblem-2027':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="rgba(12,16,28,0.58)" stroke={accent} strokeWidth="2" />
          <circle cx="32" cy="32" r="22" stroke={accent} strokeWidth="0.9" strokeDasharray="3 2.5" />
          <path d="M12 24 H52 M12 40 H52" stroke={accent} strokeOpacity="0.45" strokeWidth="0.9" />
          <text
            x="32"
            y="20.5"
            textAnchor="middle"
            fill={accent}
            fontSize="5.4"
            fontFamily="sans-serif"
            letterSpacing="1.2"
          >
            NEW YEAR
          </text>
          <text
            x="32"
            y="36.5"
            textAnchor="middle"
            fill="#FFF4D6"
            fontSize="13.5"
            fontFamily="Georgia, serif"
            fontStyle="italic"
            fontWeight="bold"
          >
            2027
          </text>
          <text
            x="32"
            y="49"
            textAnchor="middle"
            fill={accent}
            fontSize="5.2"
            fontFamily="sans-serif"
            letterSpacing="1"
          >
            MERIDIAN
          </text>
        </svg>
      );

    case 'champagne':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Left flute */}
          <g transform="rotate(-14 25 34)">
            <path d="M20 14 H30 L28.5 31 C28 34 22 34 21.5 31 Z" fill={accent} fillOpacity="0.32" stroke={accent} strokeWidth="1.8" />
            <line x1="25" y1="33" x2="25" y2="50" stroke={accent} strokeWidth="1.8" />
            <line x1="19" y1="50" x2="31" y2="50" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          </g>
          {/* Right flute */}
          <g transform="rotate(14 39 34)">
            <path d="M34 14 H44 L42.5 31 C42 34 36 34 35.5 31 Z" fill={accent} fillOpacity="0.32" stroke={accent} strokeWidth="1.8" />
            <line x1="39" y1="33" x2="39" y2="50" stroke={accent} strokeWidth="1.8" />
            <line x1="33" y1="50" x2="45" y2="50" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          </g>
          {/* Clink sparkles */}
          <path d="M32 6 L33.2 10.8 L38 12 L33.2 13.2 L32 18 L30.8 13.2 L26 12 L30.8 10.8 Z" fill="#FFF4D6" />
          <circle cx="24" cy="9" r="1.4" fill={accent} />
          <circle cx="40" cy="9" r="1.4" fill={accent} />
        </svg>
      );

    case 'crescent-moon':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M38 10 C24 12 14 23 14 36 C14 48 25 56 38 54 C28 49 23 38 25 27 C27 19 32 13 38 10 Z"
            fill={accent}
            stroke="#FFF4D6"
            strokeWidth="1.2"
          />
          <path
            d="M44 17 L46 23 L52 25 L46 27 L44 33 L42 27 L36 25 L42 23 Z"
            fill="#FFF4D6"
          />
          <circle cx="48" cy="40" r="2.2" fill={accent} fillOpacity="0.9" />
          <circle cx="38" cy="44" r="1.4" fill="#FFF4D6" fillOpacity="0.8" />
        </svg>
      );

    case 'lantern':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="30" r="20" fill="#F4A84E" fillOpacity="0.18" />
          <path
            d="M21 18 C21 12 43 12 43 18 L40 44 C40 48 24 48 24 44 Z"
            fill="#F3B866"
            fillOpacity="0.92"
            stroke="#FFF2CF"
            strokeWidth="1.5"
          />
          <ellipse cx="32" cy="44" rx="8" ry="2.6" fill="#C96D2E" stroke="#7A3C12" strokeWidth="1" />
          <circle cx="32" cy="36" r="4.8" fill="#FFF6D6" />
          <line x1="32" y1="47" x2="32" y2="56" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="27" y1="15" x2="26" y2="43" stroke="#9A531C" strokeOpacity="0.35" strokeWidth="1" />
          <line x1="37" y1="15" x2="38" y2="43" stroke="#9A531C" strokeOpacity="0.35" strokeWidth="1" />
        </svg>
      );

    case 'firework-burst':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * Math.PI) / 6;
            const inner = i % 2 === 0 ? 7 : 10;
            const outer = i % 2 === 0 ? 27 : 20;
            return (
              <g key={i}>
                <line
                  x1={32 + Math.cos(a) * inner}
                  y1={32 + Math.sin(a) * inner}
                  x2={32 + Math.cos(a) * outer}
                  y2={32 + Math.sin(a) * outer}
                  stroke={i % 2 === 0 ? accent : '#FFF4D6'}
                  strokeWidth={i % 2 === 0 ? '2' : '1.4'}
                  strokeLinecap="round"
                />
                <circle
                  cx={32 + Math.cos(a) * (outer + 2)}
                  cy={32 + Math.sin(a) * (outer + 2)}
                  r={i % 2 === 0 ? 2 : 1.4}
                  fill={accent}
                />
              </g>
            );
          })}
          <circle cx="32" cy="32" r="4.2" fill="#FFF4D6" />
        </svg>
      );

    case 'compass-stamp':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect
            x="9"
            y="9"
            width="46"
            height="46"
            rx="4"
            fill="rgba(12,16,28,0.58)"
            stroke={accent}
            strokeWidth="2"
            strokeDasharray="4 2"
          />
          <circle cx="32" cy="32" r="16" stroke={accent} strokeWidth="1.2" />
          <path d="M32 14 L36 30 L32 32 L28 30 Z" fill={accent} />
          <path d="M32 50 L36 34 L32 32 L28 34 Z" fill={ink} fillOpacity="0.65" />
          <path d="M14 32 L30 28 L32 32 L30 36 Z" fill={ink} fillOpacity="0.55" />
          <path d="M50 32 L34 28 L32 32 L34 36 Z" fill={ink} fillOpacity="0.55" />
          <circle cx="32" cy="32" r="2.6" fill="#FFF4D6" />
          <text
            x="32"
            y="52"
            textAnchor="middle"
            fill={accent}
            fontSize="5"
            fontFamily="sans-serif"
            letterSpacing="1"
          >
            JAN · 2027
          </text>
        </svg>
      );
  }
}
