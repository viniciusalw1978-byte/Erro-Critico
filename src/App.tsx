import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandMark } from './components/BrandMark';
import { AuthView } from './components/AuthView';
import { CharacterListView } from './components/CharacterListView';
import { CharacterSheetView } from './components/CharacterSheetView';
import { CategoryManagerModal } from './components/CategoryManagerModal';
import { DiceRollerView } from './components/DiceRollerView';
import { QuickCreateModal } from './components/QuickCreateModal';
import { RollToast } from './components/RollToast';
import { useCharacters } from './hooks/useCharacters';
import {
  type Character,
  type CharacterDraftInput,
  type DiceRollEntry,
  getModifier,
  rollD20Check,
  type RollMode,
} from './types/rpg';

type ActiveView = 'list' | 'dice' | 'auth';

function ErroCriticoApp() {
  const {
    user,
    authReady,
    characters,
    categories,
    loading,
    authBusy,
    authError,
    syncError,
    loginWithGoogle,
    registerWithUsername,
    loginWithUsername,
    clearAuthError,
    signOutUser,
    createCharacter,
    updateCharacterFields,
    deleteCharacter,
    loadSampleCharacters,
    addCategory,
    renameCategory,
    deleteCategory,
  } = useCharacters();

  const [activeView, setActiveView] = useState<ActiveView>('list');
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryModalFocus, setCategoryModalFocus] = useState<'create' | 'edit'>('create');
  const [rollHistory, setRollHistory] = useState<DiceRollEntry[]>([]);
  const [toastRoll, setToastRoll] = useState<DiceRollEntry | null>(null);

  const selectedCharacter =
    selectedCharacterId
      ? characters.find((c) => c.id === selectedCharacterId) ?? null
      : null;

  useEffect(() => {
    if (!toastRoll) return;
    const timer = window.setTimeout(() => setToastRoll(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toastRoll]);

  const recordRoll = useCallback((entry: DiceRollEntry, showToast = true) => {
    setRollHistory((prev) => [entry, ...prev].slice(0, 30));
    if (showToast) {
      setToastRoll(entry);
    }
  }, []);

  const handleRollCheck = useCallback(
    (label: string, modifier: number, mode: RollMode = 'normal') => {
      const entry = rollD20Check(label, modifier, mode);
      recordRoll(entry, true);
    },
    [recordRoll]
  );

  const handleQuickRollInitiative = useCallback(
    (character: Character) => {
      const initMod = getModifier(character.attributes.dex) + character.initiativeBonus;
      const entry = rollD20Check(`Iniciativa · ${character.name}`, initMod, 'normal');
      recordRoll(entry, true);
    },
    [recordRoll]
  );

  const handleOpenCreate = () => {
    setEditingCharacter(null);
    setCreateModalOpen(true);
  };

  const handleOpenEdit = (character: Character) => {
    setEditingCharacter(character);
    setCreateModalOpen(true);
  };

  const handleSaveModal = async (draft: CharacterDraftInput) => {
    if (editingCharacter) {
      await updateCharacterFields(editingCharacter.id, {
        name: draft.name,
        system: draft.system,
        raceLabel: draft.raceLabel,
        classLabel: draft.classLabel,
        race: draft.race,
        charClass: draft.charClass,
        level: draft.level,
        sex: draft.sex,
        height: draft.height,
        languages: draft.languages,
        alignment: draft.alignment,
        background: draft.background,
        experienceBonus: draft.experienceBonus,
        portraitId: draft.portraitId,
        hpCurrent: draft.hpCurrent,
        hpMax: draft.hpMax,
        hpTemp: draft.hpTemp,
        useMana: draft.useMana,
        mpCurrent: draft.mpCurrent,
        mpMax: draft.mpMax,
        ac: draft.ac,
        speed: draft.speed,
        initiativeBonus: draft.initiativeBonus,
        attributes: draft.attributes,
        proficientSkills: draft.proficientSkills,
        proficientSaves: draft.proficientSaves,
        advantageSkills: draft.advantageSkills,
        advantageSaves: draft.advantageSaves,
      });
    } else {
      const created = await createCharacter(draft);
      setActiveView('list');
      setSelectedCharacterId(created.id);
    }
  };

  const handleSignOut = async () => {
    setSelectedCharacterId(null);
    setActiveView('list');
    await signOutUser();
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] text-[#14171F] flex flex-col items-center justify-center px-4">
        <BrandMark size="lg" />
        <p className="mt-4 font-display text-lg font-semibold text-[#14171F]">
          Erro-Crítico
        </p>
        <p className="mt-1 text-sm text-[#525B6D]">Verificando sua conta...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] text-[#14171F] flex flex-col justify-center">
        <AuthView
          user={null}
          characterCount={0}
          authBusy={authBusy}
          authError={authError}
          requiredGate
          onLoginWithGoogle={loginWithGoogle}
          onRegister={registerWithUsername}
          onLogin={loginWithUsername}
          onSignOut={handleSignOut}
          onClearError={clearAuthError}
          onGoToCharacters={() => setActiveView('list')}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#14171F] flex flex-col">
      {/* Compact Top Navigation Bar (3-Zone Contract) */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-[#E2E5EB]">
        <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark + Red d20-on-1 Emblem */}
          <button
            type="button"
            onClick={() => {
              setSelectedCharacterId(null);
              setActiveView('list');
            }}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandMark size="sm" />
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#14171F]">
              Erro-Crítico
            </span>
          </button>

          {/* Zone 2: Concise Single-Line Nav Links */}
          <nav className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium">
            <button
              type="button"
              onClick={() => {
                setSelectedCharacterId(null);
                setActiveView('list');
              }}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeView === 'list'
                  ? 'border-[#A61C3C] text-[#14171F]'
                  : 'border-transparent text-[#525B6D] hover:text-[#14171F]'
              }`}
            >
              Fichas
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedCharacterId(null);
                setActiveView('dice');
              }}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeView === 'dice'
                  ? 'border-[#A61C3C] text-[#14171F]'
                  : 'border-transparent text-[#525B6D] hover:text-[#14171F]'
              }`}
            >
              Dados
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedCharacterId(null);
                setActiveView('auth');
              }}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeView === 'auth'
                  ? 'border-[#A61C3C] text-[#14171F]'
                  : 'border-transparent text-[#525B6D] hover:text-[#14171F]'
              }`}
            >
              {user ? 'Conta' : 'Cadastro'}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleOpenCreate}
              className="min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl bg-[#A61C3C] text-white text-xs sm:text-sm font-semibold hover:bg-[#8E1733] active:scale-[0.98] transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Novo personagem</span>
              <span className="sm:hidden">Novo</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        {activeView === 'auth' ? (
          <AuthView
            user={user}
            characterCount={characters.length}
            authBusy={authBusy}
            authError={authError}
            onLoginWithGoogle={loginWithGoogle}
            onRegister={registerWithUsername}
            onLogin={loginWithUsername}
            onSignOut={handleSignOut}
            onClearError={clearAuthError}
            onGoToCharacters={() => setActiveView('list')}
          />
        ) : activeView === 'dice' ? (
          <DiceRollerView
            history={rollHistory}
            onRecordRoll={(entry) => recordRoll(entry, false)}
            onClearHistory={() => setRollHistory([])}
          />
        ) : selectedCharacter ? (
          <CharacterSheetView
            character={selectedCharacter}
            uid={user?.uid ?? null}
            onBack={() => setSelectedCharacterId(null)}
            onEditProfile={() => handleOpenEdit(selectedCharacter)}
            onUpdateFields={updateCharacterFields}
            onDelete={deleteCharacter}
            onRollCheck={handleRollCheck}
          />
        ) : (
          <CharacterListView
            characters={characters}
            categories={categories}
            loading={loading}
            user={user}
            authBusy={authBusy}
            syncError={syncError}
            onSelectCharacter={(id) => setSelectedCharacterId(id)}
            onOpenCreate={handleOpenCreate}
            onQuickRollInitiative={handleQuickRollInitiative}
            onOpenAuth={() => setActiveView('auth')}
            onOpenCategories={(focus) => {
              setCategoryModalFocus(focus);
              setCategoryModalOpen(true);
            }}
            onSignOut={handleSignOut}
            onLoadSamples={loadSampleCharacters}
          />
        )}
      </main>

      {/* Quick Create / Edit Character Sheet Modal */}
      <QuickCreateModal
        open={createModalOpen}
        categories={categories}
        initialCharacter={editingCharacter}
        onClose={() => {
          setCreateModalOpen(false);
          setEditingCharacter(null);
        }}
        onSave={handleSaveModal}
      />

      {/* Create / Edit Categories Modal */}
      <CategoryManagerModal
        open={categoryModalOpen}
        initialFocus={categoryModalFocus}
        categories={categories}
        characters={characters}
        onClose={() => setCategoryModalOpen(false)}
        onAddCategory={addCategory}
        onRenameCategory={renameCategory}
        onDeleteCategory={deleteCategory}
      />

      {/* Instant Roll Feedback Toast */}
      <RollToast roll={toastRoll} onDismiss={() => setToastRoll(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ErroCriticoApp />
    </ErrorBoundary>
  );
}
