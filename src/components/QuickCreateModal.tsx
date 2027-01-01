import React, { useEffect, useRef, useState } from 'react';
import { Check, Dices, ImagePlus, Pencil, Trash2, X } from 'lucide-react';
import {
  ABILITY_META,
  type AbilityKey,
  type Attributes,
  type Character,
  type CharacterDraftInput,
  clampInt,
  createEmptyEquippedGear,
  createEmptySpellSlots,
  DND_ALIGNMENTS,
  DND_BACKGROUNDS,
  DND_CLASSES,
  DND_RACES,
  DND_SYSTEM_NAME,
  EXPERIENCE_BONUS_OPTIONS,
  formatSigned,
  getModifier,
  isDndSystem,
  LEVEL_OPTIONS,
  LIMITS,
  rollFourD6DropLowest,
  RPG_SYSTEMS,
  type RpgSystem,
  SKILLS_CATALOG,
} from '../types/rpg';
import { resizeImageFileToDataUrl, saveCustomPortrait } from '../lib/portraitStorage';
import { CharacterAvatar } from './CharacterAvatar';

interface QuickCreateModalProps {
  open: boolean;
  categories: string[];
  initialCharacter?: Character | null;
  onClose: () => void;
  onSave: (draft: CharacterDraftInput) => Promise<void>;
}

const STANDARD_ARRAY: Attributes = {
  str: 15,
  dex: 14,
  con: 13,
  int: 12,
  wis: 10,
  cha: 8,
};

export function QuickCreateModal({
  open,
  categories,
  initialCharacter,
  onClose,
  onSave,
}: QuickCreateModalProps) {
  const isEditing = Boolean(initialCharacter);
  const categoryOptions = categories.length > 0 ? categories : RPG_SYSTEMS;

  const [name, setName] = useState('');
  const [system, setSystem] = useState<RpgSystem>(categoryOptions[0] ?? DND_SYSTEM_NAME);
  const [raceLabel, setRaceLabel] = useState('Raça');
  const [classLabel, setClassLabel] = useState('Classe');
  const [editingCustomLabels, setEditingCustomLabels] = useState(false);
  const [race, setRace] = useState('');
  const [charClass, setCharClass] = useState('');
  const [level, setLevel] = useState(1);
  const [sex, setSex] = useState('');
  const [height, setHeight] = useState('');
  const [languages, setLanguages] = useState('');
  const [alignment, setAlignment] = useState('');
  const [background, setBackground] = useState('');
  const [experienceBonus, setExperienceBonus] = useState(0);
  const [portraitId, setPortraitId] = useState('none');
  const [importingImage, setImportingImage] = useState(false);
  const [hpMax, setHpMax] = useState(12);
  const [useMana, setUseMana] = useState(false);
  const [mpMax, setMpMax] = useState(0);
  const [ac, setAc] = useState(13);
  const [speed, setSpeed] = useState('9m');
  const [attributes, setAttributes] = useState<Attributes>({ ...STANDARD_ARRAY });
  const [proficientSaves, setProficientSaves] = useState<AbilityKey[]>([]);
  const [proficientSkills, setProficientSkills] = useState<string[]>([]);
  const [advantageSaves, setAdvantageSaves] = useState<AbilityKey[]>([]);
  const [advantageSkills, setAdvantageSkills] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setEditingCustomLabels(false);
    if (initialCharacter) {
      setName(initialCharacter.name);
      setSystem(initialCharacter.system);
      setRaceLabel(initialCharacter.raceLabel || 'Raça');
      setClassLabel(initialCharacter.classLabel || 'Classe');
      setRace(initialCharacter.race);
      setCharClass(initialCharacter.charClass);
      setLevel(initialCharacter.level);
      setSex(initialCharacter.sex || '');
      setHeight(initialCharacter.height || '');
      setLanguages(initialCharacter.languages || '');
      setAlignment(initialCharacter.alignment || '');
      setBackground(initialCharacter.background || '');
      setExperienceBonus(initialCharacter.experienceBonus ?? 0);
      setPortraitId(initialCharacter.portraitId || 'none');
      setHpMax(initialCharacter.hpMax);
      setUseMana(Boolean(initialCharacter.useMana));
      setMpMax(initialCharacter.mpMax);
      setAc(initialCharacter.ac);
      setSpeed(initialCharacter.speed);
      setAttributes({ ...initialCharacter.attributes });
      setProficientSaves([...(initialCharacter.proficientSaves ?? [])]);
      setProficientSkills([...(initialCharacter.proficientSkills ?? [])]);
      setAdvantageSaves([...(initialCharacter.advantageSaves ?? [])]);
      setAdvantageSkills([...(initialCharacter.advantageSkills ?? [])]);
    } else {
      const defaultSys = categoryOptions[0] ?? DND_SYSTEM_NAME;
      const defaultIsDnd = isDndSystem(defaultSys);
      setName('');
      setSystem(defaultSys);
      setRaceLabel('Raça');
      setClassLabel('Classe');
      setRace(defaultIsDnd ? DND_RACES[3] : '');
      setCharClass(defaultIsDnd ? DND_CLASSES[6] : '');
      setLevel(1);
      setSex('');
      setHeight('');
      setLanguages(defaultIsDnd ? 'Comum' : '');
      setAlignment(defaultIsDnd ? 'Neutro' : '');
      setBackground(defaultIsDnd ? DND_BACKGROUNDS[0] : '');
      setExperienceBonus(0);
      setPortraitId('none');
      setHpMax(12);
      setUseMana(!defaultIsDnd);
      setMpMax(0);
      setAc(13);
      setSpeed('9m');
      setAttributes({ ...STANDARD_ARRAY });
      setProficientSaves([]);
      setProficientSkills([]);
      setAdvantageSaves([]);
      setAdvantageSkills([]);
    }
  }, [open, initialCharacter]);

  if (!open) return null;

  const isDnd = isDndSystem(system);

  const handleSelectSystem = (nextSys: string) => {
    setSystem(nextSys);
    if (isDndSystem(nextSys)) {
      setRaceLabel('Raça');
      setClassLabel('Classe');
      setEditingCustomLabels(false);
      setUseMana(false);
      setMpMax(0);
      if (race && !DND_RACES.includes(race)) {
        setRace(DND_RACES[3]);
      }
      if (charClass && !DND_CLASSES.includes(charClass)) {
        setCharClass(DND_CLASSES[6]);
      }
    } else {
      setUseMana(true);
    }
  };

  const handleToggleDndMana = (checked: boolean) => {
    setUseMana(checked);
    if (checked) {
      setMpMax((prev) => (prev > 0 ? prev : 10));
    } else {
      setMpMax(0);
    }
  };

  const handleImportImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportingImage(true);
    setError(null);
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      const savedId = saveCustomPortrait(dataUrl);
      if (!savedId) {
        setError('Não foi possível salvar a imagem no aparelho. Tente uma foto menor.');
        return;
      }
      setPortraitId(savedId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível importar a imagem.');
    } finally {
      setImportingImage(false);
    }
  };

  const handleRollAttributes = () => {
    const rolled: Attributes = {
      str: rollFourD6DropLowest(),
      dex: rollFourD6DropLowest(),
      con: rollFourD6DropLowest(),
      int: rollFourD6DropLowest(),
      wis: rollFourD6DropLowest(),
      cha: rollFourD6DropLowest(),
    };
    setAttributes(rolled);
    if (!isEditing) {
      const conMod = getModifier(rolled.con);
      const dexMod = getModifier(rolled.dex);
      const lvl = Math.max(1, level);
      setHpMax(Math.max(6, 10 + conMod + (lvl - 1) * Math.max(1, 6 + conMod)));
      setAc(Math.max(10, 10 + dexMod));
    }
  };

  const handleApplyStandard = () => {
    setAttributes({ ...STANDARD_ARRAY });
  };

  const toggleProficientSave = (key: AbilityKey) => {
    setProficientSaves((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const toggleProficientSkill = (skillId: string) => {
    setProficientSkills((prev) =>
      prev.includes(skillId) ? prev.filter((item) => item !== skillId) : [...prev, skillId]
    );
  };

  const toggleAdvantageSave = (key: AbilityKey) => {
    setAdvantageSaves((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const toggleAdvantageSkill = (skillId: string) => {
    setAdvantageSkills((prev) =>
      prev.includes(skillId) ? prev.filter((item) => item !== skillId) : [...prev, skillId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Informe o nome do personagem.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const safeHpMax = clampInt(hpMax, 1, 9999);
      const manaEnabled = isDnd ? useMana : true;
      const safeMpMax = manaEnabled ? clampInt(mpMax, 0, 9999) : 0;

      const draft: CharacterDraftInput = {
        name: trimmed.slice(0, LIMITS.NAME_MAX),
        system,
        raceLabel: isDnd ? 'Raça' : raceLabel.trim().slice(0, LIMITS.LABEL_MAX) || 'Raça',
        classLabel: isDnd ? 'Classe' : classLabel.trim().slice(0, LIMITS.LABEL_MAX) || 'Classe',
        race: race.trim().slice(0, LIMITS.RACE_MAX),
        charClass: charClass.trim().slice(0, LIMITS.CLASS_MAX),
        level: clampInt(level, LIMITS.LEVEL_MIN, LIMITS.LEVEL_MAX),
        sex: sex.trim().slice(0, LIMITS.SEX_MAX),
        height: height.trim().slice(0, LIMITS.HEIGHT_MAX),
        languages: languages.trim().slice(0, LIMITS.LANGUAGES_MAX),
        alignment: isDnd ? alignment.trim().slice(0, LIMITS.ALIGNMENT_MAX) : '',
        background: isDnd ? background.trim().slice(0, LIMITS.BACKGROUND_MAX) : '',
        experienceBonus: isDnd
          ? clampInt(experienceBonus, LIMITS.EXP_BONUS_MIN, LIMITS.EXP_BONUS_MAX)
          : 0,
        portraitId,
        hpMax: safeHpMax,
        hpCurrent: initialCharacter
          ? Math.min(initialCharacter.hpCurrent, safeHpMax)
          : safeHpMax,
        hpTemp: initialCharacter?.hpTemp ?? 0,
        useMana: manaEnabled,
        mpMax: safeMpMax,
        mpCurrent:
          manaEnabled && initialCharacter
            ? Math.min(initialCharacter.mpCurrent, safeMpMax)
            : safeMpMax,
        ac: clampInt(ac, 0, 99),
        speed: speed.trim().slice(0, LIMITS.SPEED_MAX) || '9m',
        initiativeBonus: initialCharacter?.initiativeBonus ?? 0,
        attributes,
        proficientSkills,
        proficientSaves,
        advantageSkills,
        advantageSaves,
        attacks: initialCharacter?.attacks ?? [],
        spellSlots: initialCharacter?.spellSlots ?? createEmptySpellSlots(),
        equippedGear: initialCharacter?.equippedGear ?? createEmptyEquippedGear(),
        equippedGearEffects:
          initialCharacter?.equippedGearEffects ?? createEmptyEquippedGear(),
        gold: initialCharacter?.gold ?? 0,
        silver: initialCharacter?.silver ?? 0,
        copper: initialCharacter?.copper ?? 0,
        notes: initialCharacter?.notes ?? '',
        spellsText: initialCharacter?.spellsText ?? '',
        effectsText: initialCharacter?.effectsText ?? '',
        inventoryText: initialCharacter?.inventoryText ?? '',
      };

      await onSave(draft);
      onClose();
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
        setError(
          'Permissão negada ao salvar na nuvem. Saia da conta e entre novamente com o Google.'
        );
      } else if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
        setError('Sem conexão com a nuvem no momento. Verifique sua internet e tente novamente.');
      } else {
        setError('Não foi possível salvar a ficha agora. Tente novamente.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14171F]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-create-title"
    >
      <div
        className="w-full sm:max-w-lg max-h-[92dvh] bg-white rounded-t-3xl sm:rounded-3xl border border-[#E2E5EB] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-[#D4D9E2]" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#ECEEF2] flex items-center justify-between gap-4">
          <h2
            id="quick-create-title"
            className="font-display text-lg font-semibold text-[#14171F]"
          >
            {isEditing ? 'Editar personagem' : 'Novo personagem'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#525B6D] hover:bg-[#F5F6F8] hover:text-[#14171F] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-[#FDF2F4] border border-[#F5CBD4] text-sm text-[#A61C3C]">
              {error}
            </div>
          )}

          {/* Portrait: Only Import Image or No Profile Photo */}
          <div>
            <label className="block text-xs font-medium text-[#525B6D] mb-2">
              Retrato
            </label>

            <div className="p-3 rounded-2xl bg-[#F5F6F8] border border-[#E2E5EB] flex items-center gap-3.5">
              <CharacterAvatar
                portraitId={portraitId}
                name={name || 'Personagem'}
                size="lg"
              />
              <div className="flex-1 min-w-0 space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImportImage}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={importingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#D4D9E2] text-xs font-semibold text-[#14171F] hover:bg-[#ECEEF2] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <ImagePlus className="w-4 h-4 text-[#A61C3C]" />
                    {importingImage ? 'Importando...' : 'Importar imagem'}
                  </button>

                  {portraitId !== 'none' && (
                    <button
                      type="button"
                      onClick={() => setPortraitId('none')}
                      className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-[#525B6D] hover:text-[#A61C3C] hover:bg-[#FDF2F4] inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Sem foto
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#525B6D]">
                  {portraitId === 'none'
                    ? 'Sem foto de perfil.'
                    : 'Imagem importada do seu aparelho.'}
                </p>
              </div>
            </div>
          </div>

          {/* Name */}
          <div>
            <label
              htmlFor="char-name"
              className="block text-xs font-medium text-[#525B6D] mb-1.5"
            >
              Nome do personagem
            </label>
            <input
              id="char-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={LIMITS.NAME_MAX}
              placeholder="Ex.: Kaelen, Lyra, Brynn..."
              autoFocus
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C] transition-colors"
            />
          </div>

          {/* System selector */}
          <div>
            <span className="block text-xs font-medium text-[#525B6D] mb-1.5">
              Sistema
            </span>
            <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#F1F3F6] rounded-xl">
              {Array.from(
                new Set([
                  ...categoryOptions,
                  ...(initialCharacter?.system ? [initialCharacter.system] : []),
                ])
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectSystem(cat)}
                  className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    system === cat
                      ? 'bg-white text-[#14171F] shadow-xs'
                      : 'text-[#525B6D] hover:text-[#14171F]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Race & Class (D&D Select Lists OR Custom Editable Field Names for Outros) */}
          {isDnd ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="char-race-dnd"
                    className="block text-xs font-medium text-[#525B6D] mb-1.5"
                  >
                    Raça
                  </label>
                  <select
                    id="char-race-dnd"
                    value={race}
                    onChange={(e) => setRace(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  >
                    <option value="">Selecione...</option>
                    {DND_RACES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="char-class-dnd"
                    className="block text-xs font-medium text-[#525B6D] mb-1.5"
                  >
                    Classe
                  </label>
                  <select
                    id="char-class-dnd"
                    value={charClass}
                    onChange={(e) => setCharClass(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  >
                    <option value="">Selecione...</option>
                    {DND_CLASSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* D&D Exclusive: Tendência, Antecedente, Bônus de Experiência */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="char-alignment"
                    className="block text-xs font-medium text-[#525B6D] mb-1.5"
                  >
                    Tendência
                  </label>
                  <select
                    id="char-alignment"
                    value={alignment}
                    onChange={(e) => setAlignment(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  >
                    <option value="">Selecione...</option>
                    {DND_ALIGNMENTS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="char-background"
                    className="block text-xs font-medium text-[#525B6D] mb-1.5"
                  >
                    Antecedente
                  </label>
                  <select
                    id="char-background"
                    value={background}
                    onChange={(e) => setBackground(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  >
                    <option value="">Selecione...</option>
                    {DND_BACKGROUNDS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="char-exp-bonus"
                  className="block text-xs font-medium text-[#525B6D] mb-1.5"
                >
                  Bônus de experiência
                </label>
                <select
                  id="char-exp-bonus"
                  value={experienceBonus}
                  onChange={(e) => setExperienceBonus(parseInt(e.target.value, 10) || 0)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] font-mono-num text-sm font-semibold text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                >
                  {EXPERIENCE_BONUS_OPTIONS.map((val) => (
                    <option key={val} value={val}>
                      {formatSigned(val)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#525B6D]">
                  Campos do sistema
                </span>
                <button
                  type="button"
                  onClick={() => setEditingCustomLabels((v) => !v)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium text-[#A61C3C] bg-[#FDF2F4] hover:bg-[#F9E3E8] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  {editingCustomLabels ? 'Concluir nomes' : 'Editar nomes dos campos'}
                </button>
              </div>

              {editingCustomLabels && (
                <div className="p-3 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="custom-race-label"
                      className="block text-[11px] font-medium text-[#525B6D] mb-1"
                    >
                      Nome para "Raça"
                    </label>
                    <input
                      id="custom-race-label"
                      type="text"
                      value={raceLabel}
                      onChange={(e) => setRaceLabel(e.target.value)}
                      maxLength={LIMITS.LABEL_MAX}
                      placeholder="Ex.: Linhagem"
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-white border border-[#D4D9E2] text-xs font-medium text-[#14171F] focus:outline-none focus:border-[#A61C3C]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-class-label"
                      className="block text-[11px] font-medium text-[#525B6D] mb-1"
                    >
                      Nome para "Classe"
                    </label>
                    <input
                      id="custom-class-label"
                      type="text"
                      value={classLabel}
                      onChange={(e) => setClassLabel(e.target.value)}
                      maxLength={LIMITS.LABEL_MAX}
                      placeholder="Ex.: Clã"
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-white border border-[#D4D9E2] text-xs font-medium text-[#14171F] focus:outline-none focus:border-[#A61C3C]"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="char-race-custom"
                    className="block text-xs font-medium text-[#525B6D] mb-1.5"
                  >
                    {raceLabel.trim() || 'Raça'}
                  </label>
                  <input
                    id="char-race-custom"
                    type="text"
                    value={race}
                    onChange={(e) => setRace(e.target.value)}
                    maxLength={LIMITS.RACE_MAX}
                    placeholder={`Ex.: ${raceLabel.trim() || 'Linhagem'}`}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="char-class-custom"
                    className="block text-xs font-medium text-[#525B6D] mb-1.5"
                  >
                    {classLabel.trim() || 'Classe'}
                  </label>
                  <input
                    id="char-class-custom"
                    type="text"
                    value={charClass}
                    onChange={(e) => setCharClass(e.target.value)}
                    maxLength={LIMITS.CLASS_MAX}
                    placeholder={`Ex.: ${classLabel.trim() || 'Clã'}`}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Profile Details: Level (0..30), Sex, Height, Languages */}
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="char-level"
                  className="block text-xs font-medium text-[#525B6D] mb-1.5"
                >
                  Nível
                </label>
                <select
                  id="char-level"
                  value={level}
                  onChange={(e) => setLevel(parseInt(e.target.value, 10) || 0)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] font-mono-num text-sm font-semibold text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                >
                  {LEVEL_OPTIONS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Nível {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="char-sex"
                  className="block text-xs font-medium text-[#525B6D] mb-1.5"
                >
                  Sexo
                </label>
                <input
                  id="char-sex"
                  type="text"
                  value={sex}
                  onChange={(e) => setSex(e.target.value)}
                  maxLength={LIMITS.SEX_MAX}
                  placeholder="Ex.: Feminino"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                />
              </div>

              <div>
                <label
                  htmlFor="char-height"
                  className="block text-xs font-medium text-[#525B6D] mb-1.5"
                >
                  Altura
                </label>
                <input
                  id="char-height"
                  type="text"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  maxLength={LIMITS.HEIGHT_MAX}
                  placeholder="Ex.: 1,75m"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="char-languages"
                className="block text-xs font-medium text-[#525B6D] mb-1.5"
              >
                Idiomas
              </label>
              <input
                id="char-languages"
                type="text"
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
                maxLength={LIMITS.LANGUAGES_MAX}
                placeholder="Ex.: Comum, Élfico, Dracônico"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
              />
            </div>
          </div>

          {/* Optional Mana Flag for Dungeons and Dragons */}
          {isDnd && (
            <label
              htmlFor="char-dnd-use-mana"
              className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F5F6F8] border border-[#E2E5EB] min-h-[52px] cursor-pointer"
            >
              <div className="min-w-0">
                <span className="block text-sm font-medium text-[#14171F]">
                  Usar opção de mana (PM)
                </span>
                <span className="block text-xs text-[#525B6D]">
                  Desativado por padrão em Dungeons and Dragons
                </span>
              </div>
              <input
                id="char-dnd-use-mana"
                type="checkbox"
                checked={useMana}
                onChange={(e) => handleToggleDndMana(e.target.checked)}
                className="w-5 h-5 rounded accent-[#A61C3C] shrink-0 cursor-pointer"
              />
            </label>
          )}

          {/* HP, CA, Optional MP, Speed */}
          <div
            className={`grid gap-3 ${
              !isDnd || useMana ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
            }`}
          >
            <div>
              <label
                htmlFor="char-hp"
                className="block text-xs font-medium text-[#525B6D] mb-1.5"
              >
                PV Máx.
              </label>
              <input
                id="char-hp"
                type="number"
                min={1}
                max={9999}
                value={hpMax}
                onChange={(e) => setHpMax(parseInt(e.target.value, 10) || 1)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] font-mono-num text-sm font-semibold text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
              />
            </div>

            <div>
              <label
                htmlFor="char-ac"
                className="block text-xs font-medium text-[#525B6D] mb-1.5"
              >
                CA / Defesa
              </label>
              <input
                id="char-ac"
                type="number"
                min={0}
                max={99}
                value={ac}
                onChange={(e) => setAc(parseInt(e.target.value, 10) || 0)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] font-mono-num text-sm font-semibold text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
              />
            </div>

            {(!isDnd || useMana) && (
              <div>
                <label
                  htmlFor="char-mp"
                  className="block text-xs font-medium text-[#525B6D] mb-1.5"
                >
                  {isDnd ? 'Mana Máx. (PM)' : 'PM / PE Máx.'}
                </label>
                <input
                  id="char-mp"
                  type="number"
                  min={0}
                  max={9999}
                  value={mpMax}
                  onChange={(e) => setMpMax(parseInt(e.target.value, 10) || 0)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] font-mono-num text-sm font-semibold text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="char-speed"
                className="block text-xs font-medium text-[#525B6D] mb-1.5"
              >
                Deslocamento
              </label>
              <input
                id="char-speed"
                type="text"
                value={speed}
                onChange={(e) => setSpeed(e.target.value)}
                maxLength={LIMITS.SPEED_MAX}
                placeholder="9m"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:bg-white focus:border-[#A61C3C]"
              />
            </div>
          </div>

          {/* Attributes */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-[#525B6D]">Atributos</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleApplyStandard}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#525B6D] hover:bg-[#F1F3F6] hover:text-[#14171F] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Padrão
                </button>
                <button
                  type="button"
                  onClick={handleRollAttributes}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#A61C3C] bg-[#FDF2F4] hover:bg-[#F9E3E8] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5" />
                  Rolar 4d6
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {ABILITY_META.map((ab) => {
                const score = attributes[ab.key];
                const mod = getModifier(score);
                return (
                  <div
                    key={ab.key}
                    className="p-2.5 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] flex flex-col items-center"
                  >
                    <span className="text-[11px] font-semibold text-[#525B6D]">
                      {ab.short}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      aria-label={ab.name}
                      value={score}
                      onChange={(e) =>
                        setAttributes((prev) => ({
                          ...prev,
                          [ab.key]: clampInt(parseInt(e.target.value, 10) || 1, 1, 30),
                        }))
                      }
                      className="mt-1 w-14 text-center py-1 rounded-lg bg-white border border-[#E2E5EB] font-mono-num text-sm font-semibold text-[#14171F] focus:outline-none focus:border-[#A61C3C]"
                    />
                    <span className="mt-1 font-mono-num text-xs text-[#525B6D]">
                      {formatSigned(mod)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Saving Throws & Skills: Proficiency and Advantage */}
          <div className="pt-4 border-t border-[#ECEEF2] space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[#14171F]">
                Testes de resistência e perícias
              </h3>
              <p className="text-xs text-[#525B6D]">
                Marque onde o personagem possui proficiência ou vantagem (2d20, maior valor)
              </p>
            </div>

            {/* Saving Throws */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-medium text-[#525B6D] tabular-nums">
                  Testes de resistência
                  {proficientSaves.length > 0 && (
                    <span className="ml-1.5 text-[#A61C3C] font-semibold">
                      · {proficientSaves.length} prof.
                    </span>
                  )}
                  {advantageSaves.length > 0 && (
                    <span className="ml-1.5 text-[#1F7A54] font-semibold">
                      · {advantageSaves.length} vant.
                    </span>
                  )}
                </span>
                {(proficientSaves.length > 0 || advantageSaves.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setProficientSaves([]);
                      setAdvantageSaves([]);
                    }}
                    className="text-xs font-medium text-[#525B6D] hover:text-[#A61C3C] whitespace-nowrap cursor-pointer"
                  >
                    Limpar
                  </button>
                )}
              </div>

              <div className="rounded-2xl border border-[#E2E5EB] bg-[#F8F9FB] divide-y divide-[#ECEEF2] px-3">
                {ABILITY_META.map((ab) => {
                  const isProf = proficientSaves.includes(ab.key);
                  const hasAdv = advantageSaves.includes(ab.key);
                  return (
                    <div
                      key={ab.key}
                      className="py-2 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="text-xs sm:text-sm font-medium text-[#14171F]">
                        {ab.name}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleProficientSave(ab.key)}
                          aria-pressed={isProf}
                          className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                            isProf
                              ? 'bg-[#FDF2F4] border-[#A61C3C] text-[#A61C3C]'
                              : 'bg-white border-[#E2E5EB] text-[#525B6D] hover:text-[#14171F]'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              isProf
                                ? 'bg-[#A61C3C] border-[#A61C3C] text-white'
                                : 'bg-white border-[#C7CDD8]'
                            }`}
                          >
                            {isProf && <Check className="w-2.5 h-2.5" />}
                          </span>
                          Proficiente
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleAdvantageSave(ab.key)}
                          aria-pressed={hasAdv}
                          className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                            hasAdv
                              ? 'bg-[#EDF7F2] border-[#1F7A54] text-[#1F7A54]'
                              : 'bg-white border-[#E2E5EB] text-[#525B6D] hover:text-[#14171F]'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              hasAdv
                                ? 'bg-[#1F7A54] border-[#1F7A54] text-white'
                                : 'bg-white border-[#C7CDD8]'
                            }`}
                          >
                            {hasAdv && <Check className="w-2.5 h-2.5" />}
                          </span>
                          Vantagem
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Skills */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-medium text-[#525B6D] tabular-nums">
                  Perícias
                  {proficientSkills.length > 0 && (
                    <span className="ml-1.5 text-[#A61C3C] font-semibold">
                      · {proficientSkills.length} prof.
                    </span>
                  )}
                  {advantageSkills.length > 0 && (
                    <span className="ml-1.5 text-[#1F7A54] font-semibold">
                      · {advantageSkills.length} vant.
                    </span>
                  )}
                </span>
                {(proficientSkills.length > 0 || advantageSkills.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setProficientSkills([]);
                      setAdvantageSkills([]);
                    }}
                    className="text-xs font-medium text-[#525B6D] hover:text-[#A61C3C] whitespace-nowrap cursor-pointer"
                  >
                    Limpar
                  </button>
                )}
              </div>

              <div className="rounded-2xl border border-[#E2E5EB] bg-[#F8F9FB] divide-y divide-[#ECEEF2] max-h-72 overflow-y-auto px-3">
                {SKILLS_CATALOG.map((skill) => {
                  const isProf = proficientSkills.includes(skill.id);
                  const hasAdv = advantageSkills.includes(skill.id);
                  const abMeta = ABILITY_META.find((a) => a.key === skill.ability);
                  return (
                    <div
                      key={skill.id}
                      className="py-2 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="text-xs sm:text-sm font-medium text-[#14171F]">
                        {skill.name}
                        {abMeta && (
                          <span className="text-[11px] font-normal text-[#8A93A5]">
                            {' '}· {abMeta.short}
                          </span>
                        )}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleProficientSkill(skill.id)}
                          aria-pressed={isProf}
                          className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                            isProf
                              ? 'bg-[#FDF2F4] border-[#A61C3C] text-[#A61C3C]'
                              : 'bg-white border-[#E2E5EB] text-[#525B6D] hover:text-[#14171F]'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              isProf
                                ? 'bg-[#A61C3C] border-[#A61C3C] text-white'
                                : 'bg-white border-[#C7CDD8]'
                            }`}
                          >
                            {isProf && <Check className="w-2.5 h-2.5" />}
                          </span>
                          Proficiente
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleAdvantageSkill(skill.id)}
                          aria-pressed={hasAdv}
                          className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                            hasAdv
                              ? 'bg-[#EDF7F2] border-[#1F7A54] text-[#1F7A54]'
                              : 'bg-white border-[#E2E5EB] text-[#525B6D] hover:text-[#14171F]'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              hasAdv
                                ? 'bg-[#1F7A54] border-[#1F7A54] text-white'
                                : 'bg-white border-[#C7CDD8]'
                            }`}
                          >
                            {hasAdv && <Check className="w-2.5 h-2.5" />}
                          </span>
                          Vantagem
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Error feedback right above submit action so it is never hidden off-screen */}
          {error && (
            <div className="p-3 rounded-xl bg-[#FDF2F4] border border-[#F5CBD4] text-sm text-[#A61C3C]">
              {error}
            </div>
          )}

          {/* Submit */}
          <div className="pt-2 pb-safe flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-[#D4D9E2] bg-white text-sm font-medium text-[#232836] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[1.6] min-h-[48px] px-5 py-2.5 rounded-xl bg-[#A61C3C] text-white text-sm font-semibold hover:bg-[#8E1733] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
            >
              {saving
                ? 'Salvando...'
                : isEditing
                  ? 'Salvar alterações'
                  : 'Criar personagem'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
