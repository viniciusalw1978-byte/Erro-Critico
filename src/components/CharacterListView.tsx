import { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Dices,
  LogOut,
  Pencil,
  Plus,
  Search,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  type Character,
  formatSigned,
  getModifier,
  isDndSystem,
} from '../types/rpg';
import { CharacterAvatar } from './CharacterAvatar';
import { extractUsername } from './AuthView';

interface CharacterListViewProps {
  characters: Character[];
  categories: string[];
  loading: boolean;
  user: User | null;
  authBusy: boolean;
  syncError: string | null;
  onSelectCharacter: (id: string) => void;
  onOpenCreate: () => void;
  onQuickRollInitiative: (character: Character) => void;
  onOpenAuth: () => void;
  onOpenCategories: (focus: 'create' | 'edit') => void;
  onSignOut: () => void;
  onLoadSamples: () => Promise<void>;
}

export function CharacterListView({
  characters,
  categories,
  loading,
  user,
  authBusy,
  syncError,
  onSelectCharacter,
  onOpenCreate,
  onQuickRollInitiative,
  onOpenAuth,
  onOpenCategories,
  onSignOut,
  onLoadSamples,
}: CharacterListViewProps) {
  const [search, setSearch] = useState('');
  const [systemFilter, setSystemFilter] = useState<string>('Todos');
  const [loadingSamples, setLoadingSamples] = useState(false);
  const [sampleError, setSampleError] = useState<string | null>(null);

  useEffect(() => {
    if (systemFilter !== 'Todos' && !categories.includes(systemFilter)) {
      setSystemFilter('Todos');
    }
  }, [categories, systemFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return characters.filter((char) => {
      if (systemFilter !== 'Todos' && char.system !== systemFilter) return false;
      if (!q) return true;
      return (
        char.name.toLowerCase().includes(q) ||
        char.charClass.toLowerCase().includes(q) ||
        char.race.toLowerCase().includes(q) ||
        char.system.toLowerCase().includes(q)
      );
    });
  }, [characters, search, systemFilter]);

  const handleLoadSamples = async () => {
    setLoadingSamples(true);
    setSampleError(null);
    try {
      await onLoadSamples();
    } catch (err) {
      let detail = '';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          detail = String(parsed.error ?? err.message);
        } catch {
          detail = err.message;
        }
      }
      const lower = detail.toLowerCase();
      if (lower.includes('permission') || lower.includes('insufficient permissions')) {
        setSampleError(
          'Permissão negada ao salvar na nuvem. Recarregue a página ou entre novamente com sua conta Google.'
        );
      } else if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
        setSampleError(
          'Sem conexão com a nuvem no momento. Verifique sua internet e tente novamente.'
        );
      } else {
        setSampleError(
          'Não foi possível salvar as fichas de exemplo na nuvem. Tente novamente.'
        );
      }
    } finally {
      setLoadingSamples(false);
    }
  };

  const userHandle = extractUsername(user?.email);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-28 sm:pb-12">
      {/* Page Title & Account Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#14171F] tracking-tight">
            Seus personagens
          </h1>
          <p className="mt-1 text-sm text-[#525B6D]">
            {characters.length === 0
              ? 'Crie fichas rápidas e leve sua mesa no bolso.'
              : `${characters.length} ${characters.length === 1 ? 'ficha salva' : 'fichas salvas'}`}
          </p>
        </div>

        {/* Account Control */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {user ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenAuth}
                className="text-right hover:opacity-80 transition-opacity cursor-pointer"
              >
                <p className="text-xs font-medium text-[#14171F] max-w-[170px] truncate">
                  {user.displayName || userHandle || 'Conta'}
                </p>
                <p className="text-[11px] font-mono-num text-[#525B6D] max-w-[190px] truncate">
                  {userHandle
                    ? userHandle.includes('@')
                      ? userHandle
                      : `@${userHandle}`
                    : 'Salvo na nuvem'}
                </p>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                aria-label="Sair da conta"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2E5EB] bg-white text-[#525B6D] hover:text-[#14171F] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D9E2] bg-white text-xs sm:text-sm font-medium text-[#14171F] hover:bg-[#F5F6F8] inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-[#A61C3C]" />
              Cadastrar / Entrar
            </button>
          )}
        </div>
      </div>

      {(syncError || sampleError) && (
        <div className="mt-4 p-3.5 rounded-xl bg-[#FDF2F4] border border-[#F5CBD4] text-sm text-[#A61C3C]">
          {sampleError || syncError}
        </div>
      )}

      {/* Search & Category Filter Toolbar */}
      <div className="mt-5 space-y-3">
        {characters.length > 0 && (
          <div className="relative">
            <Search className="w-4 h-4 text-[#8A93A5] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, classe ou raça..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C] transition-colors"
            />
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div
            role="group"
            aria-label="Filtrar personagens por categoria"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 flex-1"
          >
            {(['Todos', ...categories] as const).map((cat) => {
              const active = systemFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSystemFilter(cat)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#14171F] text-white'
                      : 'bg-white border border-[#E2E5EB] text-[#525B6D] hover:text-[#14171F]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenCategories('create')}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-[#D4D9E2] bg-white text-xs font-medium text-[#14171F] hover:bg-[#F5F6F8] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#A61C3C]" />
              Nova categoria
            </button>
            <button
              type="button"
              onClick={() => onOpenCategories('edit')}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-[#E2E5EB] bg-white text-xs font-medium text-[#525B6D] hover:text-[#14171F] hover:bg-[#F5F6F8] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar
            </button>
          </div>
        </div>
      </div>

      {/* Character Grid / List */}
      <div className="mt-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-36 rounded-2xl bg-white border border-[#E2E5EB] p-4 animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#ECEEF2]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-2/3 rounded bg-[#ECEEF2]" />
                    <div className="h-3 w-1/2 rounded bg-[#F1F3F6]" />
                  </div>
                </div>
                <div className="mt-5 h-2.5 w-full rounded-full bg-[#ECEEF2]" />
              </div>
            ))}
          </div>
        ) : characters.length === 0 ? (
          <div className="mt-4 bg-white border border-[#E2E5EB] rounded-3xl p-6 sm:p-10 text-center max-w-xl mx-auto">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#14171F]">
              Nenhuma ficha salva ainda
            </h2>
            <p className="mt-2 text-sm text-[#525B6D] leading-relaxed max-w-md mx-auto">
              Crie seu primeiro personagem em poucos segundos ou carregue três fichas prontas para explorar o aplicativo.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenCreate}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-[#A61C3C] text-white text-sm font-semibold hover:bg-[#8E1733] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Criar primeiro personagem
              </button>
              <button
                type="button"
                onClick={handleLoadSamples}
                disabled={loadingSamples}
                className="min-h-[48px] px-5 py-3 rounded-xl border border-[#D4D9E2] bg-white text-sm font-medium text-[#232836] hover:bg-[#F5F6F8] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#525B6D]" />
                {loadingSamples ? 'Carregando...' : 'Carregar fichas de exemplo'}
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#E2E5EB] rounded-2xl p-8 text-center">
            <p className="text-sm text-[#525B6D]">
              Nenhum personagem encontrado com esse filtro.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSystemFilter('Todos');
              }}
              className="mt-3 min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-[#A61C3C] hover:bg-[#FDF2F4] transition-colors cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((char) => {
              const hpRatio = char.hpMax > 0 ? Math.min(100, Math.round((char.hpCurrent / char.hpMax) * 100)) : 0;
              const isLowHp = hpRatio <= 30;
              const initMod = getModifier(char.attributes.dex) + char.initiativeBonus;

              const metaParts = [
                char.race || null,
                char.charClass || null,
                `Nível ${char.level}`,
                char.system,
              ].filter(Boolean);

              return (
                <article
                  key={char.id}
                  className="bg-white border border-[#E2E5EB] rounded-2xl p-4 hover:border-[#C7CDD8] transition-colors flex flex-col justify-between"
                >
                  <button
                    type="button"
                    onClick={() => onSelectCharacter(char.id)}
                    className="w-full text-left flex items-start gap-3.5 group cursor-pointer focus-visible:outline-none"
                  >
                    <CharacterAvatar portraitId={char.portraitId} name={char.name} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-display text-lg font-semibold text-[#14171F] truncate group-hover:text-[#A61C3C] transition-colors">
                          {char.name}
                        </h2>
                        <ChevronRight className="w-5 h-5 text-[#8A93A5] shrink-0 mt-0.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                      <p className="mt-0.5 text-xs text-[#525B6D] truncate">
                        {metaParts.join(' · ')}
                      </p>

                      {/* HP Bar */}
                      <div className="mt-3">
                        <div className="flex items-baseline justify-between text-xs mb-1">
                          <span className={isLowHp ? 'font-medium text-[#A61C3C]' : 'text-[#525B6D]'}>
                            {isLowHp ? 'PV crítico' : 'Pontos de vida'}
                          </span>
                          <span className="font-mono-num font-semibold text-[#14171F]">
                            {char.hpCurrent}/{char.hpMax}
                            {char.hpTemp > 0 ? ` (+${char.hpTemp})` : ''}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#ECEEF2] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-200 ${
                              isLowHp ? 'bg-[#A61C3C]' : 'bg-[#1F7A54]'
                            }`}
                            style={{ width: `${hpRatio}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>

                  {/* Bottom quick combat stats & 1-tap initiative */}
                  <div className="mt-4 pt-3 border-t border-[#F1F3F6] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-4 text-xs text-[#525B6D]">
                      <span>
                        CA{' '}
                        <strong className="font-mono-num text-[#14171F]">
                          {char.ac}
                        </strong>
                      </span>
                      {(!isDndSystem(char.system) || char.useMana) && char.mpMax > 0 && (
                        <span>
                          {char.system === 'Ordem Paranormal' ? 'PE' : 'PM'}{' '}
                          <strong className="font-mono-num text-[#14171F]">
                            {char.mpCurrent}/{char.mpMax}
                          </strong>
                        </span>
                      )}
                      <span>
                        Desl.{' '}
                        <strong className="font-mono-num text-[#14171F]">
                          {char.speed}
                        </strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onQuickRollInitiative(char);
                      }}
                      className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#232836] bg-[#F5F6F8] hover:bg-[#ECEEF2] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <Dices className="w-3.5 h-3.5 text-[#A61C3C]" />
                      <span>Init</span>
                      <span className="font-mono-num font-semibold">
                        {formatSigned(initMod)}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Mobile Thumb-Zone Quick Create Action Button */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 px-4 pt-3 pb-safe bg-gradient-to-t from-[#F5F6F8] via-[#F5F6F8]/95 to-transparent pointer-events-none">
        <button
          type="button"
          onClick={onOpenCreate}
          className="pointer-events-auto w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#A61C3C] text-white text-sm font-semibold shadow-lg shadow-[#A61C3C]/20 active:scale-[0.98] transition-transform flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          Novo personagem
        </button>
      </div>
    </div>
  );
}
