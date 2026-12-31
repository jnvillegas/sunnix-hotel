import React from 'react';
import Image from 'next/image';

interface SunnixLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function SunnixLogo({ className = '', size = 'md' }: SunnixLogoProps) {
  const iconSizes = {
    sm: 'w-12',
    md: 'w-16',
    lg: 'w-20',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Isotipo: M caligráfica extraída del monograma original de MUUM */}
      <div className={`relative shrink-0 ${iconSizes[size]}`}>
        <Image
          src="/images/muum-m.png"
          alt="MUUM Golden Suite"
          width={103}
          height={41}
          className="h-auto w-full object-contain"
          priority
        />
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
