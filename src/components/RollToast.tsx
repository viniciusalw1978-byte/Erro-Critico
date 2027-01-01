import { X } from 'lucide-react';
import { type DiceRollEntry, formatSigned } from '../types/rpg';

interface RollToastProps {
  roll: DiceRollEntry | null;
  onDismiss: () => void;
}

export function RollToast({ roll, onDismiss }: RollToastProps) {
  if (!roll) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 sm:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-40"
    >
      <div className="bg-[#14171F] text-white rounded-2xl p-4 shadow-xl border border-white/10 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-[#C7CDD8] truncate">{roll.label}</p>
          <p className="mt-0.5 font-mono-num text-xs text-[#9AA3B5]">
            [{roll.rolls.join(', ')}]
            {roll.modifier !== 0 ? ` ${formatSigned(roll.modifier)}` : ''}
            {roll.mode === 'advantage' ? ' · Vantagem' : ''}
            {roll.mode === 'disadvantage' ? ' · Desvantagem' : ''}
            {roll.isCritSuccess ? ' · Acerto crítico' : ''}
            {roll.isCritFail ? ' · Falha crítica' : ''}
          </p>
          {roll.damageTotal !== undefined && (
            <p className="mt-1 font-mono-num text-xs text-[#F3D2D9]">
              Dano: <strong className="text-white">{roll.damageTotal}</strong>{' '}
              {roll.damageText ? `(${roll.damageText})` : ''}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`font-mono-num text-2xl font-semibold ${
              roll.isCritSuccess
                ? 'text-[#6CE0A9]'
                : roll.isCritFail
                  ? 'text-[#FF8DA3]'
                  : 'text-white'
            }`}
          >
            {roll.total}
          </span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar resultado"
            className="w-9 h-9 rounded-xl text-[#9AA3B5] hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
