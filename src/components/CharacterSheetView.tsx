import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Dices,
  Minus,
  Moon,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  ABILITY_META,
  type Character,
  type CharacterDraftInput,
  clampInt,
  DND_ALIGNMENTS,
  DND_BACKGROUNDS,
  DND_CLASSES,
  DND_RACES,
  type EquippedGear,
  EXPERIENCE_BONUS_OPTIONS,
  formatSigned,
  getModifier,
  getProficiencyBonus,
  isDndSystem,
  LEVEL_OPTIONS,
  LIMITS,
  type RollMode,
  SKILLS_CATALOG,
  type SpellSlots,
} from '../types/rpg';
import { useCharacterItems, useCharacterSpells } from '../hooks/useCharacters';
import { CharacterAvatar } from './CharacterAvatar';
import { EquipmentPanel } from './EquipmentPanel';
import { SpellsListPanel } from './SpellsListPanel';

interface CharacterSheetViewProps {
  character: Character;
  uid: string | null;
  onBack: () => void;
  onEditProfile: () => void;
  onUpdateFields: (characterId: string, patch: Partial<CharacterDraftInput>) => Promise<void>;
  onDelete: (characterId: string) => Promise<void>;
  onRollCheck: (label: string, modifier: number, mode?: RollMode) => void;
}

type SheetTab = 'ficha' | 'efeitos' | 'notas';

export function CharacterSheetView({
  character,
  uid,
  onBack,
  onEditProfile,
  onUpdateFields,
  onDelete,
  onRollCheck,
}: CharacterSheetViewProps) {
  const [activeTab, setActiveTab] = useState<SheetTab>('ficha');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Local draft state for Profile tab (explicit save)
  const [raceLabelDraft, setRaceLabelDraft] = useState(character.raceLabel || 'Raça');
  const [classLabelDraft, setClassLabelDraft] = useState(character.classLabel || 'Classe');
  const [editingFieldLabels, setEditingFieldLabels] = useState(false);
  const [raceDraft, setRaceDraft] = useState(character.race);
  const [classDraft, setClassDraft] = useState(character.charClass);
  const [levelDraft, setLevelDraft] = useState(character.level);
  const [sexDraft, setSexDraft] = useState(character.sex);
  const [heightDraft, setHeightDraft] = useState(character.height);
  const [languagesDraft, setLanguagesDraft] = useState(character.languages);
  const [alignmentDraft, setAlignmentDraft] = useState(character.alignment);
  const [backgroundDraft, setBackgroundDraft] = useState(character.background);
  const [expBonusDraft, setExpBonusDraft] = useState(character.experienceBonus);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  // Local draft state for text tabs & coins (explicit save, never write per keystroke)
  const [effectsDraft, setEffectsDraft] = useState(character.effectsText);
  const [inventoryTextDraft, setInventoryTextDraft] = useState(character.inventoryText);
  const [notesDraft, setNotesDraft] = useState(character.notes);
  const [goldDraft, setGoldDraft] = useState(character.gold);
  const [silverDraft, setSilverDraft] = useState(character.silver);
  const [copperDraft, setCopperDraft] = useState(character.copper);

  const [savingEffects, setSavingEffects] = useState(false);
  const [effectsSavedToast, setEffectsSavedToast] = useState(false);
  const [savingInventoryText, setSavingInventoryText] = useState(false);
  const [inventorySavedToast, setInventorySavedToast] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSavedToast, setNotesSavedToast] = useState(false);
  const [savingCoins, setSavingCoins] = useState(false);

  // Subcollection inventory hook
  const {
    items,
    loading: itemsLoading,
    addItem,
    updateItemQuick,
    updateItemDetails,
    removeItem,
  } = useCharacterItems(character.id, uid);

  // Subcollection spells hook
  const {
    spells,
    loading: spellsLoading,
    addSpell,
    updateSpell,
    removeSpell,
  } = useCharacterSpells(character.id, uid);

  useEffect(() => {
    setRaceLabelDraft(character.raceLabel || 'Raça');
    setClassLabelDraft(character.classLabel || 'Classe');
    setRaceDraft(character.race);
    setClassDraft(character.charClass);
    setLevelDraft(character.level);
    setSexDraft(character.sex);
    setHeightDraft(character.height);
    setLanguagesDraft(character.languages);
    setAlignmentDraft(character.alignment);
    setBackgroundDraft(character.background);
    setExpBonusDraft(character.experienceBonus);
    setEditingFieldLabels(false);
  }, [
    character.id,
    character.raceLabel,
    character.classLabel,
    character.race,
    character.charClass,
    character.level,
    character.sex,
    character.height,
    character.languages,
    character.alignment,
    character.background,
    character.experienceBonus,
  ]);

  useEffect(() => {
    setEffectsDraft(character.effectsText);
    setInventoryTextDraft(character.inventoryText);
    setNotesDraft(character.notes);
    setGoldDraft(character.gold);
    setSilverDraft(character.silver);
    setCopperDraft(character.copper);
  }, [
    character.id,
    character.effectsText,
    character.inventoryText,
    character.notes,
    character.gold,
    character.silver,
    character.copper,
  ]);

  const isDnd = isDndSystem(character.system);
  const effectiveRaceLabel = isDnd ? 'Raça' : raceLabelDraft.trim() || 'Raça';
  const effectiveClassLabel = isDnd ? 'Classe' : classLabelDraft.trim() || 'Classe';

  const profBonus = getProficiencyBonus(character.level);
  const initTotal = getModifier(character.attributes.dex) + character.initiativeBonus;
  const hpRatio =
    character.hpMax > 0
      ? Math.min(100, Math.round((character.hpCurrent / character.hpMax) * 100))
      : 0;
  const isLowHp = hpRatio <= 30;
  const mpLabel = character.system === 'Ordem Paranormal' ? 'PE' : 'PM';

  const metaParts = [
    character.race || null,
    character.charClass || null,
    `Nível ${character.level}`,
    character.system,
  ].filter(Boolean);

  const adjustHp = (delta: number) => {
    const nextHp = clampInt(
      character.hpCurrent + delta,
      0,
      Math.max(character.hpMax, character.hpCurrent + delta)
    );
    const bounded = delta > 0 ? Math.min(character.hpMax, nextHp) : nextHp;
    if (bounded === character.hpCurrent) return;
    void onUpdateFields(character.id, { hpCurrent: bounded });
  };

  const adjustTempHp = (delta: number) => {
    const nextTemp = clampInt(character.hpTemp + delta, 0, 9999);
    if (nextTemp === character.hpTemp) return;
    void onUpdateFields(character.id, { hpTemp: nextTemp });
  };

  const adjustMp = (delta: number) => {
    const nextMp = clampInt(character.mpCurrent + delta, 0, character.mpMax);
    if (nextMp === character.mpCurrent) return;
    void onUpdateFields(character.id, { mpCurrent: nextMp });
  };

  const handleLongRest = () => {
    const resetSlots: SpellSlots = {
      l1: { max: character.spellSlots.l1.max, used: 0 },
      l2: { max: character.spellSlots.l2.max, used: 0 },
      l3: { max: character.spellSlots.l3.max, used: 0 },
      l4: { max: character.spellSlots.l4.max, used: 0 },
      l5: { max: character.spellSlots.l5.max, used: 0 },
    };
    void onUpdateFields(character.id, {
      hpCurrent: character.hpMax,
      hpTemp: 0,
      mpCurrent: character.mpMax,
      spellSlots: resetSlots,
    });
  };

  const adjustSpellSlot = (
    circle: keyof SpellSlots,
    field: 'max' | 'used',
    delta: number
  ) => {
    const current = character.spellSlots[circle];
    let nextMax = current.max;
    let nextUsed = current.used;
    if (field === 'max') {
      nextMax = clampInt(current.max + delta, 0, 20);
      nextUsed = Math.min(nextUsed, nextMax);
    } else {
      nextUsed = clampInt(current.used + delta, 0, nextMax);
    }
    if (nextMax === current.max && nextUsed === current.used) return;
    const nextSlots: SpellSlots = {
      ...character.spellSlots,
      [circle]: { max: nextMax, used: nextUsed },
    };
    void onUpdateFields(character.id, { spellSlots: nextSlots });
  };

  const handleSaveProfileDetails = async () => {
    setSavingProfile(true);
    try {
      await onUpdateFields(character.id, {
        raceLabel: isDnd ? 'Raça' : raceLabelDraft.trim().slice(0, LIMITS.LABEL_MAX) || 'Raça',
        classLabel: isDnd
          ? 'Classe'
          : classLabelDraft.trim().slice(0, LIMITS.LABEL_MAX) || 'Classe',
        race: raceDraft.trim().slice(0, LIMITS.RACE_MAX),
        charClass: classDraft.trim().slice(0, LIMITS.CLASS_MAX),
        level: clampInt(levelDraft, LIMITS.LEVEL_MIN, LIMITS.LEVEL_MAX),
        sex: sexDraft.trim().slice(0, LIMITS.SEX_MAX),
        height: heightDraft.trim().slice(0, LIMITS.HEIGHT_MAX),
        languages: languagesDraft.trim().slice(0, LIMITS.LANGUAGES_MAX),
        alignment: isDnd ? alignmentDraft.trim().slice(0, LIMITS.ALIGNMENT_MAX) : '',
        background: isDnd ? backgroundDraft.trim().slice(0, LIMITS.BACKGROUND_MAX) : '',
        experienceBonus: isDnd
          ? clampInt(expBonusDraft, LIMITS.EXP_BONUS_MIN, LIMITS.EXP_BONUS_MAX)
          : 0,
      });
      setProfileSavedToast(true);
      window.setTimeout(() => setProfileSavedToast(false), 2000);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveEquippedGear = async (
    nextGear: EquippedGear,
    nextEffects: EquippedGear
  ) => {
    await onUpdateFields(character.id, {
      equippedGear: nextGear,
      equippedGearEffects: nextEffects,
    });
  };

  const handleSaveEffects = async () => {
    setSavingEffects(true);
    try {
      await onUpdateFields(character.id, {
        effectsText: effectsDraft.slice(0, LIMITS.NOTES_MAX),
      });
      setEffectsSavedToast(true);
      window.setTimeout(() => setEffectsSavedToast(false), 2000);
    } finally {
      setSavingEffects(false);
    }
  };

  const handleSaveInventoryText = async () => {
    setSavingInventoryText(true);
    try {
      await onUpdateFields(character.id, {
        inventoryText: inventoryTextDraft.slice(0, LIMITS.NOTES_MAX),
      });
      setInventorySavedToast(true);
      window.setTimeout(() => setInventorySavedToast(false), 2000);
    } finally {
      setSavingInventoryText(false);
    }
  };

  const handleSaveCoins = async () => {
    setSavingCoins(true);
    try {
      await onUpdateFields(character.id, {
        gold: clampInt(goldDraft, 0, 9999999),
        silver: clampInt(silverDraft, 0, 9999999),
        copper: clampInt(copperDraft, 0, 9999999),
      });
    } finally {
      setSavingCoins(false);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await onUpdateFields(character.id, {
        notes: notesDraft.slice(0, LIMITS.NOTES_MAX),
      });
      setNotesSavedToast(true);
      window.setTimeout(() => setNotesSavedToast(false), 2000);
    } finally {
      setSavingNotes(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(character.id);
      onBack();
    } finally {
      setDeleting(false);
    }
  };

  const profileDirty =
    raceLabelDraft !== (character.raceLabel || 'Raça') ||
    classLabelDraft !== (character.classLabel || 'Classe') ||
    raceDraft !== character.race ||
    classDraft !== character.charClass ||
    levelDraft !== character.level ||
    sexDraft !== character.sex ||
    heightDraft !== character.height ||
    languagesDraft !== character.languages ||
    alignmentDraft !== character.alignment ||
    backgroundDraft !== character.background ||
    expBonusDraft !== character.experienceBonus;

  const coinsDirty =
    goldDraft !== character.gold ||
    silverDraft !== character.silver ||
    copperDraft !== character.copper;

  const effectsDirty = effectsDraft !== character.effectsText;
  const inventoryTextDirty = inventoryTextDraft !== character.inventoryText;
  const notesDirty = notesDraft !== character.notes;

  const raceSelectOptions =
    raceDraft && !DND_RACES.includes(raceDraft) ? [raceDraft, ...DND_RACES] : DND_RACES;
  const classSelectOptions =
    classDraft && !DND_CLASSES.includes(classDraft)
      ? [classDraft, ...DND_CLASSES]
      : DND_CLASSES;
  const alignmentSelectOptions =
    alignmentDraft && !DND_ALIGNMENTS.includes(alignmentDraft)
      ? [alignmentDraft, ...DND_ALIGNMENTS]
      : DND_ALIGNMENTS;
  const backgroundSelectOptions =
    backgroundDraft && !DND_BACKGROUNDS.includes(backgroundDraft)
      ? [backgroundDraft, ...DND_BACKGROUNDS]
      : DND_BACKGROUNDS;

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-24 sm:pb-12">
      {/* Top Sheet Navigation Row */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-medium text-[#232836] hover:bg-[#ECEEF2] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Personagens
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onEditProfile}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E2E5EB] bg-white text-xs sm:text-sm font-medium text-[#232836] hover:bg-[#F5F6F8] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
            Editar
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete((v) => !v)}
            aria-label="Excluir personagem"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2E5EB] bg-white text-[#525B6D] hover:text-[#A61C3C] hover:border-[#F5CBD4] hover:bg-[#FDF2F4] transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inline Delete Confirmation */}
      {confirmDelete && (
        <div className="mb-4 p-4 rounded-2xl bg-[#FDF2F4] border border-[#F5CBD4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#7C142C]">
            Excluir a ficha de <strong>{character.name}</strong>? Essa ação não pode ser desfeita.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#E2E5EB] text-xs font-medium text-[#232836] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#A61C3C] text-white text-xs font-semibold hover:bg-[#8E1733] cursor-pointer"
            >
              {deleting ? 'Excluindo...' : 'Confirmar exclusão'}
            </button>
          </div>
        </div>
      )}

      {/* Character Identity & Vitals Hero Panel */}
      <section className="bg-white border border-[#E2E5EB] rounded-3xl p-4 sm:p-6">
        <div className="flex items-start gap-4">
          <CharacterAvatar
            portraitId={character.portraitId}
            name={character.name}
            size="lg"
          />
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#14171F] leading-tight">
              {character.name}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#525B6D]">
              {metaParts.join(' · ')}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLongRest}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F5F6F8] hover:bg-[#ECEEF2] text-xs font-medium text-[#232836] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Moon className="w-3.5 h-3.5 text-[#2454A6]" />
                Descanso longo
              </button>
            </div>
          </div>
        </div>

        {/* Combat Summary Grid (4-col desktop, 2-col mobile) */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-stretch">
          <div
            className="p-2.5 rounded-2xl bg-[#F5F6F8] flex flex-col items-center justify-center"
            aria-label={`Classe de Armadura ${character.ac}`}
          >
            <div className="relative w-[74px] h-[80px] flex flex-col items-center justify-center">
              <svg
                viewBox="0 0 88 96"
                aria-hidden="true"
                className="absolute inset-0 w-full h-full drop-shadow-xs"
              >
                <path
                  d="M44 4 L79 14.5 C79 14.5 80 48 72 67 C64.5 82.5 44 92 44 92 C44 92 23.5 82.5 16 67 C8 48 9 14.5 9 14.5 L44 4 Z"
                  fill="#FFFFFF"
                  stroke="#14171F"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <path
                  d="M44 10.5 L72.5 19 C72.5 19 73.3 47 66.5 63.5 C60.2 76.5 44 85 44 85 C44 85 27.8 76.5 21.5 63.5 C14.7 47 15.5 19 15.5 19 L44 10.5 Z"
                  fill="#FDF2F4"
                  stroke="#A61C3C"
                  strokeWidth="1.5"
                  strokeOpacity="0.45"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="relative z-10 text-[10px] font-semibold tracking-wide text-[#A61C3C] leading-none -mt-1">
                CA
              </span>
              <span className="relative z-10 mt-0.5 font-mono-num text-2xl font-bold text-[#14171F] leading-none">
                {character.ac}
              </span>
            </div>
            <span className="mt-1 text-[11px] font-medium text-[#525B6D] leading-tight text-center">
              Classe de Armadura
            </span>
          </div>

          <button
            type="button"
            onClick={() => onRollCheck(`Iniciativa · ${character.name}`, initTotal)}
            className="p-3 rounded-2xl bg-[#F5F6F8] hover:bg-[#ECEEF2] text-left flex flex-col justify-center transition-colors cursor-pointer group"
          >
            <span className="text-[11px] font-medium text-[#525B6D] inline-flex items-center gap-1">
              Iniciativa
              <Dices className="w-3 h-3 text-[#A61C3C]" />
            </span>
            <span className="mt-1 font-mono-num text-xl font-semibold text-[#14171F] group-hover:text-[#A61C3C] transition-colors">
              {formatSigned(initTotal)}
            </span>
          </button>

          <div className="p-3 rounded-2xl bg-[#F5F6F8] flex flex-col justify-center">
            <span className="text-[11px] font-medium text-[#525B6D]">Deslocamento</span>
            <span className="mt-1 font-mono-num text-xl font-semibold text-[#14171F]">
              {character.speed}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-[#F5F6F8] flex flex-col justify-center">
            <span className="text-[11px] font-medium text-[#525B6D]">Proficiência</span>
            <span className="mt-1 font-mono-num text-xl font-semibold text-[#14171F]">
              {formatSigned(profBonus)}
            </span>
          </div>
        </div>

        {/* HP Control Block */}
        <div className="mt-5 pt-5 border-t border-[#ECEEF2]">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="text-xs font-medium text-[#525B6D]">
                Pontos de vida
              </span>
              {isLowHp && (
                <span className="ml-2 text-xs font-medium text-[#A61C3C]">
                  · Crítico
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono-num text-2xl font-semibold text-[#14171F]">
                {character.hpCurrent}
                <span className="text-sm font-medium text-[#8A93A5]">
                  /{character.hpMax}
                </span>
              </span>
              {character.hpTemp > 0 && (
                <span className="font-mono-num text-xs font-semibold text-[#2454A6]">
                  +{character.hpTemp} temp
                </span>
              )}
            </div>
          </div>

          <div className="mt-2 h-2.5 w-full rounded-full bg-[#ECEEF2] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                isLowHp ? 'bg-[#A61C3C]' : 'bg-[#1F7A54]'
              }`}
              style={{ width: `${hpRatio}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="grid grid-cols-4 gap-1.5 flex-1 min-w-[220px]">
              <button
                type="button"
                onClick={() => adjustHp(-5)}
                className="min-h-[44px] rounded-xl bg-[#FDF2F4] text-[#A61C3C] font-mono-num text-sm font-semibold hover:bg-[#F9E3E8] active:scale-[0.97] transition-all cursor-pointer"
              >
                -5
              </button>
              <button
                type="button"
                onClick={() => adjustHp(-1)}
                className="min-h-[44px] rounded-xl bg-[#FDF2F4] text-[#A61C3C] font-mono-num text-sm font-semibold hover:bg-[#F9E3E8] active:scale-[0.97] transition-all cursor-pointer"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() => adjustHp(1)}
                className="min-h-[44px] rounded-xl bg-[#EDF7F2] text-[#1F7A54] font-mono-num text-sm font-semibold hover:bg-[#DCEFE5] active:scale-[0.97] transition-all cursor-pointer"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => adjustHp(5)}
                className="min-h-[44px] rounded-xl bg-[#EDF7F2] text-[#1F7A54] font-mono-num text-sm font-semibold hover:bg-[#DCEFE5] active:scale-[0.97] transition-all cursor-pointer"
              >
                +5
              </button>
            </div>

            <div className="flex items-center gap-1.5 pl-1">
              <span className="text-xs text-[#525B6D] whitespace-nowrap">PV Temp</span>
              <button
                type="button"
                onClick={() => adjustTempHp(-1)}
                aria-label="Diminuir PV temporário"
                className="w-10 h-10 rounded-xl bg-[#F5F6F8] hover:bg-[#ECEEF2] flex items-center justify-center text-[#232836] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-7 text-center font-mono-num text-sm font-semibold text-[#14171F]">
                {character.hpTemp}
              </span>
              <button
                type="button"
                onClick={() => adjustTempHp(1)}
                aria-label="Aumentar PV temporário"
                className="w-10 h-10 rounded-xl bg-[#F5F6F8] hover:bg-[#ECEEF2] flex items-center justify-center text-[#232836] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Optional MP / PE Bar (in D&D only shown if mana flag is enabled) */}
          {(!isDnd || character.useMana) && character.mpMax > 0 && (
            <div className="mt-4 pt-4 border-t border-[#F1F3F6] flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1 min-w-[160px]">
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="font-medium text-[#525B6D]">
                    {mpLabel === 'PE' ? 'Pontos de esforço' : 'Pontos de mana'}
                  </span>
                  <span className="font-mono-num font-semibold text-[#14171F]">
                    {character.mpCurrent}/{character.mpMax} {mpLabel}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#ECEEF2] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2454A6] transition-all duration-200"
                    style={{
                      width: `${Math.min(100, Math.round((character.mpCurrent / character.mpMax) * 100))}%`,
                    }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustMp(-1)}
                  className="min-h-[40px] min-w-[44px] rounded-xl bg-[#F1F3F6] hover:bg-[#E2E5EB] font-mono-num text-sm font-semibold text-[#232836] cursor-pointer"
                >
                  -1
                </button>
                <button
                  type="button"
                  onClick={() => adjustMp(1)}
                  className="min-h-[40px] min-w-[44px] rounded-xl bg-[#EEF3FB] hover:bg-[#DCE7F7] font-mono-num text-sm font-semibold text-[#2454A6] cursor-pointer"
                >
                  +1
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Sheet Section Tabs — horizontally scrollable single-line touch bar */}
      <div
        role="tablist"
        aria-label="Seções da ficha"
        className="mt-5 p-1 bg-[#E8EBF0] rounded-2xl flex items-center gap-1 overflow-x-auto"
      >
        {(
          [
            { id: 'ficha', label: 'Ficha' },
            { id: 'efeitos', label: 'Efeitos' },
            { id: 'notas', label: 'Notas' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 flex-1 transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-[#14171F] shadow-xs'
                : 'text-[#525B6D] hover:text-[#14171F]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: PÁGINA INICIAL DA FICHA (ATRIBUTOS, PERFIL, INVENTÁRIO E MAGIAS) */}
      {activeTab === 'ficha' && (
        <div className="mt-5 space-y-6">
          <div>
            <div className="flex items-baseline justify-between mb-2.5">
              <h2 className="font-display text-lg font-semibold text-[#14171F]">
                Atributos
              </h2>
              <span className="text-xs text-[#525B6D]">Toque para rolar 1d20</span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {ABILITY_META.map((ab) => {
                const score = character.attributes[ab.key];
                const mod = getModifier(score);
                return (
                  <button
                    key={ab.key}
                    type="button"
                    onClick={() => onRollCheck(`Teste de ${ab.name}`, mod)}
                    className="bg-white border border-[#E2E5EB] hover:border-[#A61C3C] rounded-2xl p-3 flex flex-col items-center justify-center active:scale-[0.97] transition-all cursor-pointer group"
                  >
                    <span className="text-xs font-semibold text-[#525B6D]">
                      {ab.short}
                    </span>
                    <span className="mt-1 font-mono-num text-2xl font-semibold text-[#14171F] group-hover:text-[#A61C3C] transition-colors">
                      {formatSigned(mod)}
                    </span>
                    <span className="mt-1 font-mono-num text-xs text-[#8A93A5]">
                      {score}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Saving Throws */}
            <div className="bg-white border border-[#E2E5EB] rounded-2xl p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-[#14171F]">
                  Testes de resistência
                </h3>
                <span className="text-xs text-[#525B6D]">Toque para rolar</span>
              </div>
              <div className="divide-y divide-[#F1F3F6]">
                {ABILITY_META.map((ab) => {
                  const isProf = character.proficientSaves.includes(ab.key);
                  const hasAdv = character.advantageSaves.includes(ab.key);
                  const total =
                    getModifier(character.attributes[ab.key]) + (isProf ? profBonus : 0);
                  return (
                    <button
                      key={ab.key}
                      type="button"
                      onClick={() =>
                        onRollCheck(
                          `Resistência de ${ab.name}`,
                          total,
                          hasAdv ? 'advantage' : 'normal'
                        )
                      }
                      className="w-full min-h-[48px] flex items-center justify-between gap-3 text-left hover:text-[#A61C3C] transition-colors cursor-pointer"
                    >
                      <span className="text-sm text-[#14171F]">
                        {ab.name}
                        {isProf && (
                          <span className="text-xs font-medium text-[#A61C3C]">
                            {' '}· Proficiente
                          </span>
                        )}
                        {hasAdv && (
                          <span className="text-xs font-medium text-[#1F7A54]">
                            {' '}· Vantagem
                          </span>
                        )}
                      </span>
                      <span className="font-mono-num text-sm font-semibold text-[#14171F] shrink-0">
                        {formatSigned(total)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Skills */}
            <div className="bg-white border border-[#E2E5EB] rounded-2xl p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-[#14171F]">Perícias</h3>
                <span className="text-xs text-[#525B6D]">Toque para rolar</span>
              </div>
              <div className="divide-y divide-[#F1F3F6] max-h-[420px] overflow-y-auto pr-1">
                {SKILLS_CATALOG.map((skill) => {
                  const isProf = character.proficientSkills.includes(skill.id);
                  const hasAdv = character.advantageSkills.includes(skill.id);
                  const abMeta = ABILITY_META.find((a) => a.key === skill.ability)!;
                  const total =
                    getModifier(character.attributes[skill.ability]) +
                    (isProf ? profBonus : 0);
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() =>
                        onRollCheck(skill.name, total, hasAdv ? 'advantage' : 'normal')
                      }
                      className="w-full min-h-[48px] flex items-center justify-between gap-3 text-left hover:text-[#A61C3C] transition-colors cursor-pointer"
                    >
                      <span className="text-sm text-[#14171F]">
                        {skill.name}{' '}
                        <span className="text-xs text-[#8A93A5]">· {abMeta.short}</span>
                        {isProf && (
                          <span className="text-xs font-medium text-[#A61C3C]">
                            {' '}· Proficiente
                          </span>
                        )}
                        {hasAdv && (
                          <span className="text-xs font-medium text-[#1F7A54]">
                            {' '}· Vantagem
                          </span>
                        )}
                      </span>
                      <span className="font-mono-num text-sm font-semibold text-[#14171F] shrink-0">
                        {formatSigned(total)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* PERFIL (NÍVEL, SEXO, ALTURA, IDIOMAS, D&D OU CAMPOS PERSONALIZADOS) */}
          <div className="bg-white border border-[#E2E5EB] rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#14171F]">
                  Perfil do personagem
                </h2>
                <p className="text-xs text-[#525B6D]">
                  Nível, características físicas, idiomas e informações do sistema
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveProfileDetails}
                disabled={savingProfile || !profileDirty}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#A61C3C] text-white text-xs font-semibold hover:bg-[#8E1733] disabled:opacity-45 whitespace-nowrap cursor-pointer"
              >
                {savingProfile
                  ? 'Salvando...'
                  : profileSavedToast
                    ? 'Salvo'
                    : 'Salvar perfil'}
              </button>
            </div>

            {/* Editable field names for non-D&D systems */}
            {!isDnd && (
              <div className="mb-4 p-3.5 rounded-2xl bg-[#F5F6F8] border border-[#E2E5EB]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#14171F]">
                      Nomes dos campos ({character.system})
                    </p>
                    <p className="text-[11px] text-[#525B6D]">
                      Renomeie &quot;Raça&quot; para &quot;Linhagem&quot; ou &quot;Classe&quot; para &quot;Clã&quot;, por exemplo
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingFieldLabels((v) => !v)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-[#E2E5EB] text-xs font-medium text-[#232836] hover:bg-[#ECEEF2] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    {editingFieldLabels ? 'Concluir' : 'Editar nomes'}
                  </button>
                </div>

                {editingFieldLabels && (
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#525B6D] mb-1">
                        Rótulo do campo Raça
                      </label>
                      <input
                        type="text"
                        value={raceLabelDraft}
                        onChange={(e) => setRaceLabelDraft(e.target.value)}
                        maxLength={LIMITS.LABEL_MAX}
                        placeholder="Ex.: Linhagem, Origem, Espécie"
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:border-[#A61C3C]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#525B6D] mb-1">
                        Rótulo do campo Classe
                      </label>
                      <input
                        type="text"
                        value={classLabelDraft}
                        onChange={(e) => setClassLabelDraft(e.target.value)}
                        maxLength={LIMITS.LABEL_MAX}
                        placeholder="Ex.: Clã, Trilha, Ocupação"
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:border-[#A61C3C]"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Race, Class & Level */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#525B6D] mb-1">
                  {effectiveRaceLabel}
                </label>
                {isDnd ? (
                  <select
                    value={raceDraft}
                    onChange={(e) => setRaceDraft(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  >
                    <option value="">Selecionar raça...</option>
                    {raceSelectOptions.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={raceDraft}
                    onChange={(e) => setRaceDraft(e.target.value)}
                    maxLength={LIMITS.RACE_MAX}
                    placeholder={`Informe ${effectiveRaceLabel.toLowerCase()}`}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525B6D] mb-1">
                  {effectiveClassLabel}
                </label>
                {isDnd ? (
                  <select
                    value={classDraft}
                    onChange={(e) => setClassDraft(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  >
                    <option value="">Selecionar classe...</option>
                    {classSelectOptions.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={classDraft}
                    onChange={(e) => setClassDraft(e.target.value)}
                    maxLength={LIMITS.CLASS_MAX}
                    placeholder={`Informe ${effectiveClassLabel.toLowerCase()}`}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525B6D] mb-1">
                  Nível (0 a 30)
                </label>
                <select
                  value={levelDraft}
                  onChange={(e) => setLevelDraft(parseInt(e.target.value, 10))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] font-mono-num text-sm font-semibold text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                >
                  {LEVEL_OPTIONS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Nível {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Sex, Height & Languages */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#525B6D] mb-1">
                  Sexo
                </label>
                <input
                  type="text"
                  value={sexDraft}
                  onChange={(e) => setSexDraft(e.target.value)}
                  maxLength={LIMITS.SEX_MAX}
                  placeholder="Ex.: Feminino, Masculino, Não-binário"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525B6D] mb-1">
                  Altura
                </label>
                <input
                  type="text"
                  value={heightDraft}
                  onChange={(e) => setHeightDraft(e.target.value)}
                  maxLength={LIMITS.HEIGHT_MAX}
                  placeholder="Ex.: 1,75m"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-medium text-[#525B6D] mb-1">
                Idiomas
              </label>
              <input
                type="text"
                value={languagesDraft}
                onChange={(e) => setLanguagesDraft(e.target.value)}
                maxLength={LIMITS.LANGUAGES_MAX}
                placeholder="Ex.: Comum, Élfico, Anão, Dracônico"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
              />
            </div>

            {/* Dungeons and Dragons specific section */}
            {isDnd && (
              <div className="mt-5 pt-5 border-t border-[#ECEEF2]">
                <h3 className="text-sm font-semibold text-[#14171F] mb-3">
                  Dungeons and Dragons
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#525B6D] mb-1">
                      Tendência
                    </label>
                    <select
                      value={alignmentDraft}
                      onChange={(e) => setAlignmentDraft(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                    >
                      <option value="">Selecionar tendência...</option>
                      {alignmentSelectOptions.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#525B6D] mb-1">
                      Antecedente
                    </label>
                    <select
                      value={backgroundDraft}
                      onChange={(e) => setBackgroundDraft(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                    >
                      <option value="">Selecionar antecedente...</option>
                      {backgroundSelectOptions.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#525B6D] mb-1">
                      Bônus de experiência (-5 a +30)
                    </label>
                    <select
                      value={expBonusDraft}
                      onChange={(e) => setExpBonusDraft(parseInt(e.target.value, 10))}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] font-mono-num text-sm font-semibold text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                    >
                      {EXPERIENCE_BONUS_OPTIONS.map((val) => (
                        <option key={val} value={val}>
                          {val > 0 ? `+${val}` : `${val}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* INVENTÁRIO (MOEDAS, EQUIPAMENTOS DA MOCHILA E ANOTAÇÕES) */}
          <div className="space-y-5">
            {/* Currency */}
            <div className="bg-white border border-[#E2E5EB] rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="font-display text-lg font-semibold text-[#14171F]">
                  Moedas
                </h2>
                {coinsDirty && (
                  <button
                    type="button"
                    onClick={handleSaveCoins}
                    disabled={savingCoins}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#A61C3C] text-white text-xs font-semibold hover:bg-[#8E1733] cursor-pointer"
                  >
                    {savingCoins ? 'Salvando...' : 'Salvar moedas'}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#525B6D] mb-1">
                    Ouro (PO)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={9999999}
                    value={goldDraft}
                    onChange={(e) => setGoldDraft(parseInt(e.target.value, 10) || 0)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] font-mono-num text-sm font-semibold text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525B6D] mb-1">
                    Prata (PP)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={9999999}
                    value={silverDraft}
                    onChange={(e) => setSilverDraft(parseInt(e.target.value, 10) || 0)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] font-mono-num text-sm font-semibold text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525B6D] mb-1">
                    Cobre (PC)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={9999999}
                    value={copperDraft}
                    onChange={(e) => setCopperDraft(parseInt(e.target.value, 10) || 0)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] font-mono-num text-sm font-semibold text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  />
                </div>
              </div>
            </div>

            {/* Body Paper-Doll + Categorized Equipment List */}
            <EquipmentPanel
              equippedGear={character.equippedGear}
              equippedGearEffects={character.equippedGearEffects}
              items={items}
              itemsLoading={itemsLoading}
              onSaveGear={handleSaveEquippedGear}
              onAddItem={addItem}
              onUpdateItemQuick={updateItemQuick}
              onUpdateItemDetails={updateItemDetails}
              onRemoveItem={removeItem}
            />

            {/* Free-text Inventory Typing Panel */}
            <div className="bg-white border border-[#E2E5EB] rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#14171F]">
                    Inventário
                  </h2>
                  <p className="text-xs text-[#525B6D]">
                    Escreva livremente seus equipamentos, itens consumíveis e cargas
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveInventoryText}
                  disabled={savingInventoryText || !inventoryTextDirty}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#A61C3C] text-white text-xs font-semibold hover:bg-[#8E1733] disabled:opacity-45 whitespace-nowrap cursor-pointer"
                >
                  {savingInventoryText
                    ? 'Salvando...'
                    : inventorySavedToast
                      ? 'Salvo'
                      : 'Salvar inventário'}
                </button>
              </div>

              <textarea
                value={inventoryTextDraft}
                onChange={(e) => setInventoryTextDraft(e.target.value)}
                maxLength={LIMITS.NOTES_MAX}
                rows={8}
                placeholder="Liste aqui seus itens, armaduras, poções, chaves e tesouros..."
                className="w-full p-3.5 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] leading-relaxed placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C] resize-y"
              />
              <p className="mt-1.5 text-right font-mono-num text-xs text-[#8A93A5]">
                {inventoryTextDraft.length}/{LIMITS.NOTES_MAX}
              </p>
            </div>
          </div>

          {/* MAGIAS (LISTA DE MAGIAS + ESPAÇOS DE MAGIA) NA PÁGINA INICIAL */}
          <div className="space-y-5">
            <SpellsListPanel
            spells={spells}
            loading={spellsLoading}
            onAddSpell={addSpell}
            onUpdateSpell={updateSpell}
            onRemoveSpell={removeSpell}
          />

          {/* Spell Slots */}
          <div className="bg-white border border-[#E2E5EB] rounded-2xl p-4 sm:p-5">
            <h2 className="font-display text-lg font-semibold text-[#14171F]">
              Espaços de magia
            </h2>
            <p className="text-xs text-[#525B6D] mb-4">
              Defina o máximo de cada círculo e controle os espaços gastos
            </p>

            <div className="divide-y divide-[#F1F3F6]">
              {(['l1', 'l2', 'l3', 'l4', 'l5'] as const).map((key, idx) => {
                const slot = character.spellSlots[key];
                const available = Math.max(0, slot.max - slot.used);
                return (
                  <div
                    key={key}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-[110px]">
                      <p className="text-sm font-medium text-[#14171F]">
                        {idx + 1}º Círculo
                      </p>
                      <p className="text-xs text-[#525B6D] font-mono-num">
                        {available}/{slot.max} livres
                      </p>
                    </div>

                    {slot.max > 0 ? (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {Array.from({ length: slot.max }).map((_, i) => {
                          const isSpent = i < slot.used;
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() =>
                                adjustSpellSlot(key, 'used', isSpent ? -1 : 1)
                              }
                              aria-label={
                                isSpent
                                  ? 'Recuperar espaço de magia'
                                  : 'Gastar espaço de magia'
                              }
                              className={`w-8 h-8 rounded-lg border transition-colors cursor-pointer ${
                                isSpent
                                  ? 'bg-[#ECEEF2] border-[#D4D9E2]'
                                  : 'bg-[#2454A6] border-[#2454A6]'
                              }`}
                            />
                          );
                        })}
                      </div>
                    ) : (
                      <span className="text-xs text-[#8A93A5]">Sem espaços</span>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => adjustSpellSlot(key, 'max', -1)}
                        aria-label={`Diminuir máximo do ${idx + 1}º círculo`}
                        className="w-9 h-9 rounded-lg bg-[#F5F6F8] hover:bg-[#ECEEF2] flex items-center justify-center text-[#525B6D] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustSpellSlot(key, 'max', 1)}
                        aria-label={`Aumentar máximo do ${idx + 1}º círculo`}
                        className="w-9 h-9 rounded-lg bg-[#F5F6F8] hover:bg-[#ECEEF2] flex items-center justify-center text-[#525B6D] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          </div>
        </div>
      )}

      {/* TAB 5: EFEITOS (DIGITAÇÃO) */}
      {activeTab === 'efeitos' && (
        <div className="mt-5 bg-white border border-[#E2E5EB] rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14171F]">
                Efeitos
              </h2>
              <p className="text-xs text-[#525B6D]">
                Condições ativas, bênçãos, maldições, resistências e habilidades passivas
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveEffects}
              disabled={savingEffects || !effectsDirty}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#A61C3C] text-white text-xs font-semibold hover:bg-[#8E1733] disabled:opacity-45 whitespace-nowrap cursor-pointer"
            >
              {savingEffects
                ? 'Salvando...'
                : effectsSavedToast
                  ? 'Salvo'
                  : 'Salvar efeitos'}
            </button>
          </div>

          <textarea
            value={effectsDraft}
            onChange={(e) => setEffectsDraft(e.target.value)}
            maxLength={LIMITS.NOTES_MAX}
            rows={10}
            placeholder="Digite aqui efeitos ativos, estados, bônus temporários, talentos ou características passivas..."
            className="w-full p-3.5 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] leading-relaxed placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C] resize-y"
          />
          <p className="mt-1.5 text-right font-mono-num text-xs text-[#8A93A5]">
            {effectsDraft.length}/{LIMITS.NOTES_MAX}
          </p>
        </div>
      )}

      {/* TAB 4: NOTAS */}
      {activeTab === 'notas' && (
        <div className="mt-5 bg-white border border-[#E2E5EB] rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14171F]">
                História e anotações
              </h2>
              <p className="text-xs text-[#525B6D]">
                Traços, objetivos, aliados e lembretes da campanha
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveNotes}
              disabled={savingNotes || !notesDirty}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#A61C3C] text-white text-xs font-semibold hover:bg-[#8E1733] disabled:opacity-45 whitespace-nowrap cursor-pointer"
            >
              {savingNotes ? 'Salvando...' : notesSavedToast ? 'Salvo' : 'Salvar notas'}
            </button>
          </div>

          <textarea
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            maxLength={LIMITS.NOTES_MAX}
            rows={10}
            placeholder="Escreva a história do personagem, pistas da sessão ou habilidades especiais..."
            className="w-full p-3.5 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] leading-relaxed placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C] resize-y"
          />
          <p className="mt-1.5 text-right font-mono-num text-xs text-[#8A93A5]">
            {notesDraft.length}/{LIMITS.NOTES_MAX}
          </p>
        </div>
      )}
    </div>
  );
}
