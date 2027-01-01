import { useState } from 'react';
import { Dices, Minus, Plus, RotateCcw } from 'lucide-react';
import {
  clampInt,
  type DiceRollEntry,
  formatSigned,
  generateSafeId,
  rollDie,
  type RollMode,
} from '../types/rpg';

interface DiceRollerViewProps {
  history: DiceRollEntry[];
  onRecordRoll: (entry: DiceRollEntry) => void;
  onClearHistory: () => void;
}

const DICE_TYPES = [4, 6, 8, 10, 12, 20, 100] as const;

export function DiceRollerView({
  history,
  onRecordRoll,
  onClearHistory,
}: DiceRollerViewProps) {
  const [sides, setSides] = useState<number>(20);
  const [count, setCount] = useState<number>(1);
  const [modifier, setModifier] = useState<number>(0);
  const [mode, setMode] = useState<RollMode>('normal');

  const handleRoll = () => {
    const isAdvantageRoll = sides === 20 && count === 1 && mode !== 'normal';

    if (isAdvantageRoll) {
      const r1 = rollDie(20);
      const r2 = rollDie(20);
      const kept = mode === 'advantage' ? Math.max(r1, r2) : Math.min(r1, r2);
      onRecordRoll({
        id: generateSafeId('roll'),
        label: mode === 'advantage' ? 'd20 com vantagem' : 'd20 com desvantagem',
        formula: `1d20 ${modifier !== 0 ? formatSigned(modifier) : ''}`.trim(),
        rolls: [r1, r2],
        keptRoll: kept,
        modifier,
        total: kept + modifier,
        sides: 20,
        mode,
        isCritSuccess: kept === 20,
        isCritFail: kept === 1,
        timestamp: Date.now(),
      });
      return;
    }

    const rolls: number[] = [];
    let sum = 0;
    for (let i = 0; i < count; i++) {
      const v = rollDie(sides);
      rolls.push(v);
      sum += v;
    }

    const total = sum + modifier;
    const isSingleD20 = sides === 20 && count === 1;

    onRecordRoll({
      id: generateSafeId('roll'),
      label: `Rolagem ${count}d${sides}`,
      formula: `${count}d${sides}${modifier !== 0 ? ` ${formatSigned(modifier)}` : ''}`,
      rolls,
      keptRoll: isSingleD20 ? rolls[0] : undefined,
      modifier,
      total,
      sides,
      mode: 'normal',
      isCritSuccess: isSingleD20 && rolls[0] === 20,
      isCritFail: isSingleD20 && rolls[0] === 1,
      timestamp: Date.now(),
    });
  };

  const latest = history[0] ?? null;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-16">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#14171F]">
        Rolador de dados
      </h1>
      <p className="mt-1 text-sm text-[#525B6D]">
        Escolha o dado, ajuste modificadores e acompanhe o histórico da mesa.
      </p>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Controls */}
        <section className="lg:col-span-7 bg-white border border-[#E2E5EB] rounded-3xl p-5 space-y-5">
          {/* Dice selector */}
          <div>
            <span className="block text-xs font-medium text-[#525B6D] mb-2">
              Tipo de dado
            </span>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {DICE_TYPES.map((d) => {
                const active = sides === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSides(d)}
                    className={`min-h-[48px] rounded-xl font-mono-num text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#14171F] text-white'
                        : 'bg-[#F5F6F8] text-[#232836] hover:bg-[#ECEEF2]'
                    }`}
                  >
                    d{d}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Count & Modifier */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-medium text-[#525B6D] mb-1.5">
                Quantidade
              </span>
              <div className="flex items-center justify-between min-h-[48px] px-1.5 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB]">
                <button
                  type="button"
                  onClick={() => setCount((v) => clampInt(v - 1, 1, 20))}
                  aria-label="Diminuir quantidade de dados"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-[#525B6D] hover:bg-white hover:text-[#14171F] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono-num text-base font-semibold text-[#14171F]">
                  {count}
                </span>
                <button
                  type="button"
                  onClick={() => setCount((v) => clampInt(v + 1, 1, 20))}
                  aria-label="Aumentar quantidade de dados"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-[#525B6D] hover:bg-white hover:text-[#14171F] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#525B6D] mb-1.5">
                Modificador
              </span>
              <div className="flex items-center justify-between min-h-[48px] px-1.5 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB]">
                <button
                  type="button"
                  onClick={() => setModifier((v) => clampInt(v - 1, -30, 50))}
                  aria-label="Diminuir modificador"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-[#525B6D] hover:bg-white hover:text-[#14171F] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono-num text-base font-semibold text-[#14171F]">
                  {formatSigned(modifier)}
                </span>
                <button
                  type="button"
                  onClick={() => setModifier((v) => clampInt(v + 1, -30, 50))}
                  aria-label="Aumentar modificador"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-[#525B6D] hover:bg-white hover:text-[#14171F] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Advantage / Disadvantage for 1d20 */}
          {sides === 20 && count === 1 && (
            <div>
              <span className="block text-xs font-medium text-[#525B6D] mb-1.5">
                Condição do d20
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F1F3F6] rounded-xl">
                {(
                  [
                    { id: 'disadvantage', label: 'Desvantagem' },
                    { id: 'normal', label: 'Normal' },
                    { id: 'advantage', label: 'Vantagem' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMode(opt.id)}
                    className={`min-h-[40px] px-2 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      mode === opt.id
                        ? 'bg-white text-[#14171F] shadow-xs'
                        : 'text-[#525B6D] hover:text-[#14171F]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleRoll}
            className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-[#A61C3C] text-white text-sm font-semibold hover:bg-[#8E1733] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Dices className="w-5 h-5" />
            Rolar {count}d{sides}
            {modifier !== 0 ? ` ${formatSigned(modifier)}` : ''}
          </button>

          {/* Latest result spotlight */}
          {latest && (
            <div className="pt-4 border-t border-[#ECEEF2] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#525B6D]">{latest.label}</p>
                <p className="mt-1 font-mono-num text-xs text-[#525B6D]">
                  Dados: [{latest.rolls.join(', ')}]
                  {latest.modifier !== 0 ? ` ${formatSigned(latest.modifier)}` : ''}
                </p>
                {latest.isCritSuccess && (
                  <p className="mt-1 text-xs font-semibold text-[#1F7A54]">
                    Acerto crítico (20 natural)
                  </p>
                )}
                {latest.isCritFail && (
                  <p className="mt-1 text-xs font-semibold text-[#A61C3C]">
                    Falha crítica (1 natural)
                  </p>
                )}
              </div>
              <span
                className={`font-mono-num text-4xl font-semibold ${
                  latest.isCritSuccess
                    ? 'text-[#1F7A54]'
                    : latest.isCritFail
                      ? 'text-[#A61C3C]'
                      : 'text-[#14171F]'
                }`}
              >
                {latest.total}
              </span>
            </div>
          )}
        </section>

        {/* History */}
        <section className="lg:col-span-5 bg-white border border-[#E2E5EB] rounded-3xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-lg font-semibold text-[#14171F]">
              Histórico
            </h2>
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#525B6D] hover:bg-[#F5F6F8] hover:text-[#14171F] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Limpar
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#525B6D]">
              Suas rolagens recentes aparecerão aqui.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F3F6] max-h-[380px] overflow-y-auto pr-1">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#14171F] truncate">
                      {item.label}
                    </p>
                    <p className="font-mono-num text-xs text-[#525B6D] truncate">
                      [{item.rolls.join(', ')}]
                      {item.modifier !== 0 ? ` ${formatSigned(item.modifier)}` : ''}
                      {item.damageTotal !== undefined ? ` · Dano ${item.damageTotal}` : ''}
                    </p>
                  </div>
                  <span
                    className={`font-mono-num text-lg font-semibold shrink-0 ${
                      item.isCritSuccess
                        ? 'text-[#1F7A54]'
                        : item.isCritFail
                          ? 'text-[#A61C3C]'
                          : 'text-[#14171F]'
                    }`}
                  >
                    {item.total}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
