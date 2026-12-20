export function MeridianDial() {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle breathing warm radial halo behind 2027 numerals */}
      <div
        className="absolute w-[34rem] h-[34rem] sm:w-[44rem] sm:h-[44rem] rounded-full animate-halo-breath"
        style={{
          background:
            'radial-gradient(circle, rgba(229,194,122,0.16) 0%, rgba(196,155,78,0.06) 38%, rgba(7,9,15,0) 70%)',
        }}
      />

      {/* Outer astrolabe ring */}
      <svg
        viewBox="0 0 600 600"
        className="w-[300px] h-[300px] sm:w-[480px] sm:h-[480px] lg:w-[580px] lg:h-[580px] animate-meridian-slow opacity-55"
      >
        <circle
          cx="300"
          cy="300"
          r="278"
          fill="none"
          stroke="rgba(229,194,122,0.22)"
          strokeWidth="0.75"
        />
        <circle
          cx="300"
          cy="300"
          r="264"
          fill="none"
          stroke="rgba(245,239,227,0.12)"
          strokeWidth="0.6"
          strokeDasharray="2 10"
        />
        {/* Cardinal degree ticks */}
        {Array.from({ length: 36 }).map((_, idx) => {
          const angle = (idx * 10 * Math.PI) / 180;
          const isMajor = idx % 3 === 0;
          const innerR = isMajor ? 250 : 258;
          const outerR = 264;
          const x1 = 300 + Math.cos(angle) * innerR;
          const y1 = 300 + Math.sin(angle) * innerR;
          const x2 = 300 + Math.cos(angle) * outerR;
          const y2 = 300 + Math.sin(angle) * outerR;
          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isMajor ? 'rgba(229,194,122,0.55)' : 'rgba(245,239,227,0.2)'}
              strokeWidth={isMajor ? '1.1' : '0.7'}
            />
          );
        })}
        {/* North marker diamond */}
        <polygon points="300,14 304,22 300,30 296,22" fill="#E5C27A" opacity="0.85" />
      </svg>

      {/* Inner counter-rotating meridian arc */}
      <svg
        viewBox="0 0 600 600"
        className="absolute w-[230px] h-[230px] sm:w-[370px] sm:h-[370px] lg:w-[440px] lg:h-[440px] animate-meridian-reverse opacity-45"
      >
        <circle
          cx="300"
          cy="300"
          r="212"
          fill="none"
          stroke="rgba(229,194,122,0.24)"
          strokeWidth="0.7"
          strokeDasharray="110 70 40 90"
        />
        <circle cx="300" cy="88" r="2.8" fill="#E5C27A" />
        <circle cx="512" cy="300" r="2" fill="#F5EFE3" opacity="0.65" />
      </svg>
    </div>
  );
}
