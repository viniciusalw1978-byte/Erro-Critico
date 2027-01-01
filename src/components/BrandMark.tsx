import { useState } from 'react';
import logoSrc from '../assets/images/logo_d20_crit_fail_1798757898089.jpg';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-8 h-8 rounded-lg',
  md: 'w-12 h-12 rounded-xl',
  lg: 'w-20 h-20 rounded-2xl',
};

const LOGO_SRC = logoSrc;

export function BrandMark({ size = 'sm' }: BrandMarkProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} shrink-0 flex items-center justify-center bg-[#A61C3C] text-white font-mono-num font-bold select-none`}
        aria-label="Dado d20 vermelho no 1"
      >
        <svg viewBox="0 0 40 40" className="w-4/5 h-4/5" aria-hidden="true">
          <polygon
            points="20,3 35,12 35,28 20,37 5,28 5,12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
          />
          <polygon
            points="20,8 30,26 10,26"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            opacity="0.7"
          />
          <text
            x="20"
            y="24"
            textAnchor="middle"
            fill="currentColor"
            fontSize="13"
            fontWeight="700"
          >
            1
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} shrink-0 overflow-hidden bg-[#F5F6F8] border border-[#E2E5EB]`}
    >
      <img
        src={LOGO_SRC}
        alt="Dado d20 vermelho no 1 — Erro-Crítico"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
