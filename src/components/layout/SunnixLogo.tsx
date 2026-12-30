import React from 'react';
import Image from 'next/image';

interface SunnixLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function SunnixLogo({ className = '', size = 'md' }: SunnixLogoProps) {
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  };

  const pixelSizes = {
    sm: 32,
    md: 40,
    lg: 48,
  };

  const textSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
  };

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className={`relative shrink-0 overflow-hidden rounded-full ${iconSizes[size]}`}>
        <Image
          src="/images/muum-logo.png"
          alt="MUUM Golden Suite"
          width={pixelSizes[size]}
          height={pixelSizes[size]}
          className="h-full w-full object-cover"
          priority
        />
      </div>

      <div className="flex flex-col leading-none">
        <span
          className={`font-black tracking-wider text-foreground font-sans ${textSizes[size]}`}
          style={{ letterSpacing: '0.08em' }}
        >
          MUUM
        </span>
        <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-[0.22em] mt-0.5">
          GOLDEN SUITE
        </span>
      </div>
    </div>
  );
}
