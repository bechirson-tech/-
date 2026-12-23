export function AbstractLogoIcon({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="44" height="44" rx="14" fill="#FFFFFF" />
      <path d="M16 2H24V46H16C8.268 46 2 39.732 2 32V16C2 8.268 8.268 2 16 2Z" fill="#006B38" />
      <rect x="2" y="2" width="44" height="44" rx="14" stroke="#E3E7E4" strokeWidth="2" />
      <path
        d="M15.5 23.5C15.5 28.8 19.3 33 24 33C28.7 33 32.5 28.8 32.5 23.5"
        stroke="#CF1435"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <circle cx="17.5" cy="18" r="2.6" fill="#FFFFFF" />
      <circle cx="30.5" cy="18" r="2.6" fill="#006B38" />
      <path
        d="M24 9.5L25.1 12.6L28.4 12.7L25.8 14.6L26.7 17.7L24 15.9L21.3 17.7L22.2 14.6L19.6 12.7L22.9 12.6L24 9.5Z"
        fill="#CF1435"
      />
    </svg>
  );
}

export function CartoonSplashLogo() {
  return (
    <div className="relative flex flex-col items-center select-none">
      <div className="relative w-32 h-32 mb-3 animate-splash-float">
        <svg
          viewBox="0 0 180 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-[0_14px_24px_rgba(0,107,56,0.22)]"
        >
          {/* Cartoon badge split in Algerian flag green & white with thick ink outline */}
          <rect x="14" y="14" width="152" height="152" rx="44" fill="#FFFFFF" />
          <path
            d="M58 14H90V166H58C33.699 166 14 146.301 14 122V58C14 33.699 33.699 14 58 14Z"
            fill="#006B38"
          />
          <rect x="14" y="14" width="152" height="152" rx="44" stroke="#131B16" strokeWidth="8" />

          {/* Expressive cartoon crescent eyebrows & laughing eyes */}
          <path
            d="M44 68C51 56 66 56 73 68"
            stroke="#FFFFFF"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M107 68C114 56 129 56 136 68"
            stroke="#006B38"
            strokeWidth="8"
            strokeLinecap="round"
          />

          {/* Big happy laughing mouth */}
          <path
            d="M42 94C42 126 63 144 90 144C117 144 138 126 138 94C120 100 60 100 42 94Z"
            fill="#CF1435"
            stroke="#131B16"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <path
            d="M54 98C72 104 108 104 126 98C123 108 111 112 90 112C69 112 57 108 54 98Z"
            fill="#FFFFFF"
          />

          {/* Joy tears in cartoon style */}
          <path
            d="M32 82C22 88 20 99 28 103C35 106 40 96 32 82Z"
            fill="#38BDF8"
            stroke="#131B16"
            strokeWidth="4"
          />
          <path
            d="M148 82C158 88 160 99 152 103C145 106 140 96 148 82Z"
            fill="#38BDF8"
            stroke="#131B16"
            strokeWidth="4"
          />

          {/* Red five-pointed star floating at top */}
          <path
            d="M90 30L94.9 42.5L108.3 43.3L97.9 51.9L101.2 65L90 57.6L78.8 65L82.1 51.9L71.7 43.3L85.1 42.5L90 30Z"
            fill="#CF1435"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Bold Cartoonish Wordmark in Algerian Flag Colors */}
      <div className="flex items-baseline gap-2.5 px-6 py-2 bg-white border-4 border-[#131B16] rounded-3xl shadow-[0_8px_0_#131B16]">
        <span
          className="font-display text-5xl sm:text-6xl leading-none tracking-tight text-[#006B38]"
          style={{ WebkitTextStroke: '1px #131B16' }}
        >
          ضحكني
        </span>
        <span
          className="font-display text-4xl sm:text-5xl leading-none text-[#CF1435] px-2.5 py-0.5 rounded-xl bg-[#FCEBEF] border-2 border-[#CF1435]/30"
          dir="ltr"
        >
          DZ
        </span>
      </div>
    </div>
  );
}
