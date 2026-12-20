import type { SealMotifId } from '../types/wishes';

interface SealGlyphProps {
  motif: SealMotifId;
  className?: string;
}

export function SealGlyph({ motif, className = 'w-5 h-5' }: SealGlyphProps) {
  switch (motif) {
    case 'star':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className={className} aria-hidden="true">
          <path d="M12 2.5L13.9 9.6L21 12L13.9 14.4L12 21.5L10.1 14.4L3 12L10.1 9.6L12 2.5Z" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'crane':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M3 13.5L11.5 11.5L16 5L14.5 12.5L21 10.5L15 15L12 19L10.5 14.5L3 13.5Z" />
          <path d="M11.5 11.5L8.5 7.5" />
        </svg>
      );
    case 'lotus':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M12 5C14.2 8.2 14.8 11.8 12 15.5C9.2 11.8 9.8 8.2 12 5Z" />
          <path d="M12 15.5C8.5 14.6 6.2 12 5.5 8.5C8.6 9.3 10.8 11.6 12 15.5Z" />
          <path d="M12 15.5C15.5 14.6 17.8 12 18.5 8.5C15.4 9.3 13.2 11.6 12 15.5Z" />
          <path d="M6.5 18.5H17.5" />
        </svg>
      );
    case 'sun':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className={className} aria-hidden="true">
          <path d="M4.5 16.5H19.5" />
          <path d="M7.5 16.5A4.5 4.5 0 0 1 16.5 16.5" />
          <path d="M12 5.5V8" />
          <path d="M6.8 8.6L8.4 10.2" />
          <path d="M17.2 8.6L15.6 10.2" />
        </svg>
      );
  }
}

interface WaxSealBadgeProps {
  motif: SealMotifId;
  bg: string;
  ink: string;
  size?: 'sm' | 'md' | 'lg';
}

export function WaxSealBadge({ motif, bg, ink, size = 'md' }: WaxSealBadgeProps) {
  const dimensions =
    size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-16 h-16' : 'w-12 h-12';
  const iconSize =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  return (
    <div
      className={`${dimensions} rounded-full flex items-center justify-center relative shrink-0 select-none`}
      style={{
        backgroundColor: bg,
        color: ink,
        boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.28), inset 0 -2px 5px rgba(0,0,0,0.28), 0 8px 20px rgba(0,0,0,0.3)',
      }}
      aria-hidden="true"
    >
      <div
        className="absolute inset-1 rounded-full border"
        style={{ borderColor: 'rgba(255,255,255,0.24)' }}
      />
      <SealGlyph motif={motif} className={iconSize} />
    </div>
  );
}
