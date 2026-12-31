import React from 'react';

interface SunnixLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function SunnixLogo({ className = '', size = 'md' }: SunnixLogoProps) {
  const iconSizes = {
    sm: 'w-11 h-8',
    md: 'w-14 h-10',
    lg: 'w-16 h-11',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Isotipo: M caligráfica fiel al monograma original de MUUM */}
      <div className={`relative shrink-0 ${iconSizes[size]}`}>
        <svg
          viewBox="0 0 80 56"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full drop-shadow-[0_1px_2px_rgba(127,29,29,0.18)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="muum-crimson" x1="6" y1="6" x2="72" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#dc2626" />
              <stop offset="50%" stopColor="#991b1b" />
              <stop offset="100%" stopColor="#6b0f1a" />
            </linearGradient>
          </defs>
          {/* Trazo fino: rulo ovalado izquierdo + subida diagonal al primer pico */}
          <path
            d="M27 46C31 46 33 43 32 39C30 32 19 28 11 31C4 34 4 42 12 45C22 48 35 40 46 28C55 18 63 9 68 4"
            stroke="url(#muum-crimson)"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Primer trazo descendente grueso (caligráfico) */}
          <path
            d="M68 4C62 12 52 26 44 43C43 45 45 46 47 44C54 29 63 14 69 5C70 4 69 3 68 4Z"
            fill="url(#muum-crimson)"
          />
          {/* Segundo pico (trazo fino ascendente + bajada curva gruesa + cola derecha) */}
          <path
            d="M45 44C52 33 61 21 69 14"
            stroke="url(#muum-crimson)"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M69 14C64 21 58 31 58 39C58 43 61 45 66 44C70 43 74 40 77 36C74 39 70 42 66 42C62 42 61 39 62 34C63 27 67 20 70 15C71 14 70 13 69 14Z"
            fill="url(#muum-crimson)"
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
