import React from 'react';

interface SunnixLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function SunnixLogo({ className = '', size = 'md' }: SunnixLogoProps) {
  const iconSizes = {
    sm: 'w-9 h-8',
    md: 'w-11 h-9',
    lg: 'w-14 h-11',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Isotipo: M cursiva inspirada en el monograma original de MUUM */}
      <div className={`relative shrink-0 ${iconSizes[size]}`}>
        <svg
          viewBox="0 0 64 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full drop-shadow-[0_1px_2px_rgba(127,29,29,0.18)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="muum-crimson" x1="6" y1="6" x2="58" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#dc2626" />
              <stop offset="50%" stopColor="#991b1b" />
              <stop offset="100%" stopColor="#6b0f1a" />
            </linearGradient>
          </defs>
          {/* Rulo izquierdo que nace en óvalo y sube al primer pico de la M */}
          <path
            d="M28 24C16 28 5 27 5 22C5 17 17 15 31 19C41 12 49 7 52 5C46 14 39 27 32 41C37 30 46 18 55 12C51 22 47 32 46 40C46 42 49 42 54 38"
            stroke="url(#muum-crimson)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Logotipo Tipográfico Serif */}
      <div className="flex flex-col leading-none">
        <span
          className={`font-serif font-bold tracking-[0.12em] text-[#8b151c] dark:text-red-400 ${textSizes[size]}`}
        >
          MUUM
        </span>
        <span className="mt-0.5 font-serif text-[9px] font-semibold uppercase tracking-[0.26em] text-[#b0862e] dark:text-amber-400">
          GOLDEN SUITE
        </span>
      </div>
    </div>
  );
}
