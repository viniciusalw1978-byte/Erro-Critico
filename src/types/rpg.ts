export type RpgSystem = string;

export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export type ItemCategory = 'Arma' | 'Armadura' | 'Consumível' | 'Equipamento' | 'Tesouro';

export interface Attributes {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
}

export interface CharacterAttack {
  id: string;
  name: string;
  bonus: number;
  damage: string;
  damageType: string;
}

export interface SpellSlotLevel {
  max: number;
  used: number;
}

export interface SpellSlots {
  l1: SpellSlotLevel;
  l2: SpellSlotLevel;
  l3: SpellSlotLevel;
  l4: SpellSlotLevel;
  l5: SpellSlotLevel;
}

export type GearSlotKey =
  | 'helmet'
  | 'cloak'
  | 'chest'
  | 'bracers'
  | 'ring1'
  | 'ring2'
  | 'boots';

export interface EquippedGear {
  helmet: string;
  cloak: string;
  chest: string;
  bracers: string;
  ring1: string;
  ring2: string;
  boots: string;
}

export interface Character {
  id: string;
  ownerId: string;
  name: string;
  system: RpgSystem;
  raceLabel: string;
  classLabel: string;
  race: string;
  charClass: string;
  level: number;
  sex: string;
  height: string;
  languages: string;
  alignment: string;
  background: string;
  experienceBonus: number;
  portraitId: string;
  hpCurrent: number;
  hpMax: number;
  hpTemp: number;
  useMana: boolean;
  mpCurrent: number;
  mpMax: number;
  ac: number;
  speed: string;
  initiativeBonus: number;
  attributes: Attributes;
  proficientSkills: string[];
  proficientSaves: AbilityKey[];
  advantageSkills: string[];
  advantageSaves: AbilityKey[];
  attacks: CharacterAttack[];
  spellSlots: SpellSlots;
  equippedGear: EquippedGear;
  equippedGearEffects: EquippedGear;
  gold: number;
  silver: number;
  copper: number;
  notes: string;
  spellsText: string;
  effectsText: string;
  inventoryText: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  characterId: string;
  name: string;
  quantity: number;
  category: ItemCategory;
  damage: string;
  notes: string;
  equipped: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface CharacterSpell {
  id: string;
  ownerId: string;
  characterId: string;
  name: string;
  duration: string;
  range: string;
  element: string;
  effects: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type RollMode = 'normal' | 'advantage' | 'disadvantage';

export interface DiceRollEntry {
  id: string;
  label: string;
  formula: string;
  rolls: number[];
  keptRoll?: number;
  modifier: number;
  total: number;
  sides: number;
  mode: RollMode;
  isCritSuccess: boolean;
  isCritFail: boolean;
  damageText?: string;
  damageTotal?: number;
  timestamp: number;
}

// Validation limits synchronized verbatim with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  NAME_MAX: 80,
  CATEGORY_MAX: 40,
  MAX_CATEGORIES: 20,
  LABEL_MAX: 40,
  RACE_MAX: 60,
  CLASS_MAX: 60,
  SEX_MAX: 40,
  HEIGHT_MAX: 30,
  LANGUAGES_MAX: 300,
  ALIGNMENT_MAX: 40,
  BACKGROUND_MAX: 60,
  LEVEL_MIN: 0,
  LEVEL_MAX: 30,
  EXP_BONUS_MIN: -5,
  EXP_BONUS_MAX: 30,
  SPEED_MAX: 30,
  PORTRAIT_MAX: 40,
  NOTES_MAX: 4000,
  ITEM_NOTES_MAX: 300,
  SPELL_DURATION_MAX: 60,
  SPELL_RANGE_MAX: 60,
  SPELL_ELEMENT_MAX: 40,
  SPELL_EFFECTS_MAX: 1000,
  ATTACK_NAME_MAX: 60,
  ATTACK_DAMAGE_MAX: 30,
  ATTACK_TYPE_MAX: 30,
  MAX_ATTACKS: 20,
  MAX_SKILLS: 25,
  MAX_SAVES: 6,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

export const DND_SYSTEM_NAME = 'Dungeons and Dragons';

export const DEFAULT_CATEGORIES: string[] = [
  DND_SYSTEM_NAME,
  'Outros',
];

export const RPG_SYSTEMS: string[] = DEFAULT_CATEGORIES;

export function isDndSystem(system: string): boolean {
  const norm = system.trim().toLowerCase();
  return norm === 'dungeons and dragons' || norm === 'd&d' || norm === 'd&d 5e';
}

export const LEVEL_OPTIONS: number[] = Array.from({ length: 31 }, (_, i) => i);

export const EXPERIENCE_BONUS_OPTIONS: number[] = Array.from(
  { length: 36 },
  (_, i) => i - 5
);

export const DND_RACES: string[] = [
  'Anão',
  'Elfo',
  'Halfling',
  'Humano',
  'Draconato',
  'Gnomo',
  'Meio-Elfo',
  'Meio-Orc',
  'Tiefling',
];

export const DND_CLASSES: string[] = [
  'Bárbaro',
  'Bardo',
  'Bruxo',
  'Clérigo',
  'Druida',
  'Feiticeiro',
  'Guerreiro',
  'Ladino',
  'Mago',
  'Monge',
  'Paladino',
  'Patrulheiro',
];

export const DND_ALIGNMENTS: string[] = [
  'Leal e Bom',
  'Neutro e Bom',
  'Caótico e Bom',
  'Leal e Neutro',
  'Neutro',
  'Caótico e Neutro',
  'Leal e Mau',
  'Neutro e Mau',
  'Caótico e Mau',
];

export const DND_BACKGROUNDS: string[] = [
  'Acólito',
  'Mestre de Guilda',
  'Artista',
  'Charlatão',
  'Criminoso',
  'Eremita',
  'Forasteiro',
  'Herói do Povo',
  'Marinheiro',
  'Nobre',
  'Órfão',
  'Sábio',
  'Soldado',
];

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Arma',
  'Armadura',
  'Consumível',
  'Equipamento',
  'Tesouro',
];

export const ABILITY_META: { key: AbilityKey; short: string; name: string }[] = [
  { key: 'str', short: 'FOR', name: 'Força' },
  { key: 'dex', short: 'DES', name: 'Destreza' },
  { key: 'con', short: 'CON', name: 'Constituição' },
  { key: 'int', short: 'INT', name: 'Inteligência' },
  { key: 'wis', short: 'SAB', name: 'Sabedoria' },
  { key: 'cha', short: 'CAR', name: 'Carisma' },
];

export interface SkillDefinition {
  id: string;
  name: string;
  ability: AbilityKey;
}

export const SKILLS_CATALOG: SkillDefinition[] = [
  { id: 'acrobacia', name: 'Acrobacia', ability: 'dex' },
  { id: 'adestrar_animais', name: 'Adestrar Animais', ability: 'wis' },
  { id: 'arcanismo', name: 'Arcanismo', ability: 'int' },
  { id: 'atletismo', name: 'Atletismo', ability: 'str' },
  { id: 'atuacao', name: 'Atuação', ability: 'cha' },
  { id: 'enganacao', name: 'Enganação', ability: 'cha' },
  { id: 'furtividade', name: 'Furtividade', ability: 'dex' },
  { id: 'historia', name: 'História', ability: 'int' },
  { id: 'intimidacao', name: 'Intimidação', ability: 'cha' },
  { id: 'intuicao', name: 'Intuição', ability: 'wis' },
  { id: 'investigacao', name: 'Investigação', ability: 'int' },
  { id: 'medicina', name: 'Medicina', ability: 'wis' },
  { id: 'natureza', name: 'Natureza', ability: 'int' },
  { id: 'percepcao', name: 'Percepção', ability: 'wis' },
  { id: 'persuasao', name: 'Persuasão', ability: 'cha' },
  { id: 'prestidigitacao', name: 'Prestidigitação', ability: 'dex' },
  { id: 'religiao', name: 'Religião', ability: 'int' },
  { id: 'sobrevivencia', name: 'Sobrevivência', ability: 'wis' },
];

export function getModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function formatSigned(val: number): string {
  return val >= 0 ? `+${val}` : `${val}`;
}

export function getProficiencyBonus(level: number): number {
  if (level >= 17) return 6;
  if (level >= 13) return 5;
  if (level >= 9) return 4;
  if (level >= 5) return 3;
  return 2;
}

export function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  const clamped = Math.min(max, Math.max(min, Math.trunc(val)));
  return clamped === 0 ? 0 : clamped;
}

export const GEAR_SLOT_META: {
  key: GearSlotKey;
  label: string;
  placeholder: string;
}[] = [
  { key: 'helmet', label: 'Elmo', placeholder: 'Ex.: Elmo de Aço, Capuz Arcano' },
  { key: 'cloak', label: 'Capa', placeholder: 'Ex.: Capa Élfica, Manto de Viagem' },
  { key: 'chest', label: 'Peitoral', placeholder: 'Ex.: Cota de Malha, Peitoral de Couro' },
  { key: 'bracers', label: 'Braçadeira', placeholder: 'Ex.: Braçadeiras de Defesa' },
  { key: 'ring1', label: 'Anel 1', placeholder: 'Ex.: Anel de Proteção +1' },
  { key: 'ring2', label: 'Anel 2', placeholder: 'Ex.: Anel de Invisibilidade' },
  { key: 'boots', label: 'Botas', placeholder: 'Ex.: Botas Élficas, Botas de Couro' },
];

export function createEmptyEquippedGear(): EquippedGear {
  return {
    helmet: '',
    cloak: '',
    chest: '',
    bracers: '',
    ring1: '',
    ring2: '',
    boots: '',
  };
}

export function normalizeEquippedGear(raw?: Partial<EquippedGear> | null): EquippedGear {
  return {
    helmet: String(raw?.helmet ?? '').trim().slice(0, LIMITS.NAME_MAX),
    cloak: String(raw?.cloak ?? '').trim().slice(0, LIMITS.NAME_MAX),
    chest: String(raw?.chest ?? '').trim().slice(0, LIMITS.NAME_MAX),
    bracers: String(raw?.bracers ?? '').trim().slice(0, LIMITS.NAME_MAX),
    ring1: String(raw?.ring1 ?? '').trim().slice(0, LIMITS.NAME_MAX),
    ring2: String(raw?.ring2 ?? '').trim().slice(0, LIMITS.NAME_MAX),
    boots: String(raw?.boots ?? '').trim().slice(0, LIMITS.NAME_MAX),
  };
}

export function normalizeEquippedGearEffects(
  raw?: Partial<EquippedGear> | null
): EquippedGear {
  return {
    helmet: String(raw?.helmet ?? '').trim().slice(0, LIMITS.ITEM_NOTES_MAX),
    cloak: String(raw?.cloak ?? '').trim().slice(0, LIMITS.ITEM_NOTES_MAX),
    chest: String(raw?.chest ?? '').trim().slice(0, LIMITS.ITEM_NOTES_MAX),
    bracers: String(raw?.bracers ?? '').trim().slice(0, LIMITS.ITEM_NOTES_MAX),
    ring1: String(raw?.ring1 ?? '').trim().slice(0, LIMITS.ITEM_NOTES_MAX),
    ring2: String(raw?.ring2 ?? '').trim().slice(0, LIMITS.ITEM_NOTES_MAX),
    boots: String(raw?.boots ?? '').trim().slice(0, LIMITS.ITEM_NOTES_MAX),
  };
}

export function createEmptySpellSlots(): SpellSlots {
  return {
    l1: { max: 0, used: 0 },
    l2: { max: 0, used: 0 },
    l3: { max: 0, used: 0 },
    l4: { max: 0, used: 0 },
    l5: { max: 0, used: 0 },
  };
}

export function generateSafeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${random}`;
}

export function rollDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

export function rollD20Check(
  label: string,
  modifier: number,
  mode: RollMode = 'normal'
): DiceRollEntry {
  const r1 = rollDie(20);
  const r2 = mode === 'normal' ? null : rollDie(20);
  const rolls = r2 !== null ? [r1, r2] : [r1];
  const kept =
    r2 === null
      ? r1
      : mode === 'advantage'
        ? Math.max(r1, r2)
        : Math.min(r1, r2);
  const total = kept + modifier;

  return {
    id: generateSafeId('roll'),
    label,
    formula: `1d20 ${modifier !== 0 ? formatSigned(modifier) : ''}`.trim(),
    rolls,
    keptRoll: kept,
    modifier,
    total,
    sides: 20,
    mode,
    isCritSuccess: kept === 20,
    isCritFail: kept === 1,
    timestamp: Date.now(),
  };
}

export function rollDamageFormula(formula: string): { total: number; detail: string } {
  const cleaned = formula.replace(/\s+/g, '').toLowerCase();
  const match = cleaned.match(/^(\d+)d(\d+)([+-]\d+)?$/);
  if (!match) {
    const flat = parseInt(cleaned, 10);
    if (Number.isFinite(flat)) {
      return { total: flat, detail: `${flat}` };
    }
    const fallback = rollDie(6);
    return { total: fallback, detail: `[${fallback}]` };
  }

  const count = clampInt(parseInt(match[1], 10), 1, 20);
  const sides = clampInt(parseInt(match[2], 10), 2, 100);
  const bonus = match[3] ? clampInt(parseInt(match[3], 10), -50, 100) : 0;

  const rolls: number[] = [];
  let sum = 0;
  for (let i = 0; i < count; i++) {
    const v = rollDie(sides);
    rolls.push(v);
    sum += v;
  }
  const total = Math.max(1, sum + bonus);
  const bonusStr = bonus !== 0 ? ` ${formatSigned(bonus)}` : '';
  return {
    total,
    detail: `[${rolls.join(', ')}]${bonusStr}`,
  };
}

export function rollFourD6DropLowest(): number {
  const rolls = [rollDie(6), rollDie(6), rollDie(6), rollDie(6)];
  rolls.sort((a, b) => a - b);
  return rolls[1] + rolls[2] + rolls[3];
}

export interface CharacterDraftInput {
  name: string;
  system: RpgSystem;
  raceLabel: string;
  classLabel: string;
  race: string;
  charClass: string;
  level: number;
  sex: string;
  height: string;
  languages: string;
  alignment: string;
  background: string;
  experienceBonus: number;
  portraitId: string;
  hpCurrent: number;
  hpMax: number;
  hpTemp: number;
  useMana: boolean;
  mpCurrent: number;
  mpMax: number;
  ac: number;
  speed: string;
  initiativeBonus: number;
  attributes: Attributes;
  proficientSkills: string[];
  proficientSaves: AbilityKey[];
  advantageSkills: string[];
  advantageSaves: AbilityKey[];
  attacks: CharacterAttack[];
  spellSlots: SpellSlots;
  equippedGear: EquippedGear;
  equippedGearEffects: EquippedGear;
  gold: number;
  silver: number;
  copper: number;
  notes: string;
  spellsText: string;
  effectsText: string;
  inventoryText: string;
}

export function sanitizeCharacterFields(input: CharacterDraftInput): CharacterDraftInput {
  const safeName = input.name.trim().slice(0, LIMITS.NAME_MAX) || 'Sem Nome';
  const safeSystem = input.system.trim().slice(0, LIMITS.CATEGORY_MAX) || DND_SYSTEM_NAME;
  const safePortrait =
    LIMITS.ID_PATTERN.test(input.portraitId) && input.portraitId.length <= LIMITS.PORTRAIT_MAX
      ? input.portraitId
      : 'none';

  const useMana = Boolean(input.useMana);
  const hpMax = clampInt(input.hpMax, 1, 9999);
  const hpCurrent = clampInt(input.hpCurrent, 0, 9999);
  const mpMax = useMana || !isDndSystem(safeSystem) ? clampInt(input.mpMax, 0, 9999) : 0;
  const mpCurrent =
    useMana || !isDndSystem(safeSystem) ? clampInt(input.mpCurrent, 0, Math.max(mpMax, 0)) : 0;

  const safeSlots: SpellSlots = {
    l1: {
      max: clampInt(input.spellSlots.l1.max, 0, 20),
      used: clampInt(input.spellSlots.l1.used, 0, clampInt(input.spellSlots.l1.max, 0, 20)),
    },
    l2: {
      max: clampInt(input.spellSlots.l2.max, 0, 20),
      used: clampInt(input.spellSlots.l2.used, 0, clampInt(input.spellSlots.l2.max, 0, 20)),
    },
    l3: {
      max: clampInt(input.spellSlots.l3.max, 0, 20),
      used: clampInt(input.spellSlots.l3.used, 0, clampInt(input.spellSlots.l3.max, 0, 20)),
    },
    l4: {
      max: clampInt(input.spellSlots.l4.max, 0, 20),
      used: clampInt(input.spellSlots.l4.used, 0, clampInt(input.spellSlots.l4.max, 0, 20)),
    },
    l5: {
      max: clampInt(input.spellSlots.l5.max, 0, 20),
      used: clampInt(input.spellSlots.l5.used, 0, clampInt(input.spellSlots.l5.max, 0, 20)),
    },
  };

  const safeAttacks: CharacterAttack[] = input.attacks
    .slice(0, LIMITS.MAX_ATTACKS)
    .map((atk) => ({
      id: LIMITS.ID_PATTERN.test(atk.id) ? atk.id.slice(0, 64) : generateSafeId('atk'),
      name: atk.name.trim().slice(0, LIMITS.ATTACK_NAME_MAX) || 'Ataque',
      bonus: clampInt(atk.bonus, -20, 50),
      damage: atk.damage.trim().slice(0, LIMITS.ATTACK_DAMAGE_MAX) || '1d6',
      damageType: atk.damageType.trim().slice(0, LIMITS.ATTACK_TYPE_MAX),
    }));

  return {
    name: safeName,
    system: safeSystem,
    raceLabel: (input.raceLabel || 'Raça').trim().slice(0, LIMITS.LABEL_MAX) || 'Raça',
    classLabel: (input.classLabel || 'Classe').trim().slice(0, LIMITS.LABEL_MAX) || 'Classe',
    race: (input.race || '').trim().slice(0, LIMITS.RACE_MAX),
    charClass: (input.charClass || '').trim().slice(0, LIMITS.CLASS_MAX),
    level: clampInt(input.level, LIMITS.LEVEL_MIN, LIMITS.LEVEL_MAX),
    sex: (input.sex || '').trim().slice(0, LIMITS.SEX_MAX),
    height: (input.height || '').trim().slice(0, LIMITS.HEIGHT_MAX),
    languages: (input.languages || '').trim().slice(0, LIMITS.LANGUAGES_MAX),
    alignment: (input.alignment || '').trim().slice(0, LIMITS.ALIGNMENT_MAX),
    background: (input.background || '').trim().slice(0, LIMITS.BACKGROUND_MAX),
    experienceBonus: clampInt(
      input.experienceBonus ?? 0,
      LIMITS.EXP_BONUS_MIN,
      LIMITS.EXP_BONUS_MAX
    ),
    portraitId: safePortrait,
    hpCurrent,
    hpMax,
    hpTemp: clampInt(input.hpTemp, 0, 9999),
    useMana,
    mpCurrent,
    mpMax,
    ac: clampInt(input.ac, 0, 99),
    speed: (input.speed || '').trim().slice(0, LIMITS.SPEED_MAX) || '9m',
    initiativeBonus: clampInt(input.initiativeBonus, -20, 50),
    attributes: {
      str: clampInt(input.attributes.str, 1, 30),
      dex: clampInt(input.attributes.dex, 1, 30),
      con: clampInt(input.attributes.con, 1, 30),
      int: clampInt(input.attributes.int, 1, 30),
      wis: clampInt(input.attributes.wis, 1, 30),
      cha: clampInt(input.attributes.cha, 1, 30),
    },
    proficientSkills: Array.from(new Set(input.proficientSkills))
      .map((s) => s.slice(0, 40))
      .slice(0, LIMITS.MAX_SKILLS),
    proficientSaves: Array.from(new Set(input.proficientSaves)).slice(
      0,
      LIMITS.MAX_SAVES
    ) as AbilityKey[],
    advantageSkills: Array.from(new Set(input.advantageSkills ?? []))
      .map((s) => s.slice(0, 40))
      .slice(0, LIMITS.MAX_SKILLS),
    advantageSaves: Array.from(new Set(input.advantageSaves ?? [])).slice(
      0,
      LIMITS.MAX_SAVES
    ) as AbilityKey[],
    attacks: safeAttacks,
    spellSlots: safeSlots,
    equippedGear: normalizeEquippedGear(input.equippedGear),
    equippedGearEffects: normalizeEquippedGearEffects(input.equippedGearEffects),
    gold: clampInt(input.gold, 0, 9999999),
    silver: clampInt(input.silver, 0, 9999999),
    copper: clampInt(input.copper, 0, 9999999),
    notes: (input.notes || '').slice(0, LIMITS.NOTES_MAX),
    spellsText: (input.spellsText || '').slice(0, LIMITS.NOTES_MAX),
    effectsText: (input.effectsText || '').slice(0, LIMITS.NOTES_MAX),
    inventoryText: (input.inventoryText || '').slice(0, LIMITS.NOTES_MAX),
  };
}

export function getSampleCharacters(): CharacterDraftInput[] {
  return [
    {
      name: 'Brynn Valmont',
      system: DND_SYSTEM_NAME,
      raceLabel: 'Raça',
      classLabel: 'Classe',
      race: 'Humano',
      charClass: 'Guerreiro',
      level: 5,
      sex: 'Feminino',
      height: '1,76m',
      languages: 'Comum, Anão',
      alignment: 'Leal e Bom',
      background: 'Soldado',
      experienceBonus: 3,
      portraitId: 'none',
      hpCurrent: 44,
      hpMax: 49,
      hpTemp: 0,
      useMana: false,
      mpCurrent: 0,
      mpMax: 0,
      ac: 18,
      speed: '9m',
      initiativeBonus: 0,
      attributes: { str: 18, dex: 12, con: 16, int: 10, wis: 12, cha: 11 },
      proficientSkills: ['atletismo', 'intimidacao', 'percepcao', 'sobrevivencia'],
      proficientSaves: ['str', 'con'],
      advantageSkills: [],
      advantageSaves: [],
      attacks: [
        {
          id: 'atk_espada_longa',
          name: 'Espada Longa',
          bonus: 7,
          damage: '1d8+4',
          damageType: 'Cortante',
        },
        {
          id: 'atk_azagaia',
          name: 'Azagaia',
          bonus: 7,
          damage: '1d6+4',
          damageType: 'Perfurante',
        },
      ],
      spellSlots: createEmptySpellSlots(),
      equippedGear: {
        helmet: 'Elmo de Aço',
        cloak: 'Capa da Guarda Norte',
        chest: 'Cota de Malha',
        bracers: 'Braçadeiras de Ferro',
        ring1: 'Anel de Sinete',
        ring2: '',
        boots: 'Botas de Marcha',
      },
      equippedGearEffects: {
        helmet: 'Proteção contra golpes na cabeça',
        cloak: 'Resiste ao frio intenso da fronteira',
        chest: 'CA base 16 (desvantagem em furtividade)',
        bracers: '+1 em testes para aparar ataques',
        ring1: 'Selo oficial da Guarda do Norte',
        ring2: '',
        boots: 'Evita fadiga em marchas longas',
      },
      gold: 84,
      silver: 15,
      copper: 0,
      notes: 'Ex-capitã da guarda da fronteira norte.',
      spellsText: '',
      effectsText: 'Retomar o Fôlego (1x por descanso curto)\nSurto de Ação (1x por descanso curto)',
      inventoryText: 'Cota de malha\nEscudo de aço\nMochila de explorador\n2x Poção de cura',
    },
    {
      name: 'Lyra Calen',
      system: DND_SYSTEM_NAME,
      raceLabel: 'Raça',
      classLabel: 'Classe',
      race: 'Elfo',
      charClass: 'Mago',
      level: 4,
      sex: 'Feminino',
      height: '1,68m',
      languages: 'Comum, Élfico, Dracônico',
      alignment: 'Neutro e Bom',
      background: 'Sábio',
      experienceBonus: 2,
      portraitId: 'none',
      hpCurrent: 22,
      hpMax: 24,
      hpTemp: 0,
      useMana: false,
      mpCurrent: 0,
      mpMax: 0,
      ac: 14,
      speed: '9m',
      initiativeBonus: 2,
      attributes: { str: 8, dex: 14, con: 12, int: 19, wis: 14, cha: 11 },
      proficientSkills: ['arcanismo', 'historia', 'investigacao', 'percepcao'],
      proficientSaves: ['int', 'wis'],
      advantageSkills: [],
      advantageSaves: [],
      attacks: [
        {
          id: 'atk_raio_de_fogo',
          name: 'Raio de Fogo',
          bonus: 6,
          damage: '1d10',
          damageType: 'Fogo',
        },
      ],
      spellSlots: {
        l1: { max: 4, used: 1 },
        l2: { max: 3, used: 0 },
        l3: { max: 0, used: 0 },
        l4: { max: 0, used: 0 },
        l5: { max: 0, used: 0 },
      },
      equippedGear: {
        helmet: 'Diadema Estelar',
        cloak: 'Manto Azul Arcano',
        chest: 'Túnica de Tecido Fino',
        bracers: '',
        ring1: 'Anel de Foco Arcano',
        ring2: '',
        boots: 'Botas Élficas',
      },
      equippedGearEffects: {
        helmet: '+1 em testes de Arcanismo',
        cloak: '+1 em testes de resistência',
        chest: 'Leve, não atrapalha conjuração',
        bracers: '',
        ring1: 'Serve como foco arcano para magias',
        ring2: '',
        boots: 'Passos silenciosos (vantagem em Furtividade)',
      },
      gold: 120,
      silver: 30,
      copper: 8,
      notes: 'Cartógrafa estelar em busca das ruínas do astrolábio antigo.',
      spellsText:
        'Truques: Raio de Fogo, Mãos Mágicas, Prestidigitação\n1º Círculo: Mísseis Mágicos, Escudo Arcano, Armadura Arcana\n2º Círculo: Passo Nebuloso, Invisibilidade',
      effectsText: 'Visão no Escuro 18m\nAncestralidade Feérica (vantagem contra enfeitiçado)',
      inventoryText: 'Grimório encadernado em couro\nFoco arcano (cajado)\nBolsa de componentes',
    },
    {
      name: 'Kaelen Uzuki',
      system: 'Outros',
      raceLabel: 'Linhagem',
      classLabel: 'Clã',
      race: 'Herdeiro da Névoa',
      charClass: 'Clã da Lâmina',
      level: 3,
      sex: 'Masculino',
      height: '1,72m',
      languages: 'Comum, Dialeto Antigo',
      alignment: '',
      background: '',
      experienceBonus: 0,
      portraitId: 'none',
      hpCurrent: 26,
      hpMax: 28,
      hpTemp: 0,
      useMana: true,
      mpCurrent: 14,
      mpMax: 16,
      ac: 15,
      speed: '9m',
      initiativeBonus: 2,
      attributes: { str: 12, dex: 17, con: 13, int: 14, wis: 13, cha: 10 },
      proficientSkills: ['acrobacia', 'furtividade', 'percepcao'],
      proficientSaves: ['dex', 'int'],
      advantageSkills: [],
      advantageSaves: [],
      attacks: [
        {
          id: 'atk_lamina_curta',
          name: 'Lâmina Curta',
          bonus: 5,
          damage: '1d6+3',
          damageType: 'Cortante',
        },
      ],
      spellSlots: createEmptySpellSlots(),
      equippedGear: {
        helmet: '',
        cloak: 'Capa Cinza da Névoa',
        chest: 'Colete de Couro Reforçado',
        bracers: 'Braçadeiras de Couro',
        ring1: '',
        ring2: '',
        boots: 'Botas Silenciosas',
      },
      equippedGearEffects: {
        helmet: '',
        cloak: 'Camuflagem em ambientes com neblina',
        chest: '+2 na Defesa sem reduzir agilidade',
        bracers: 'Reduz em 1 o dano de ataques rápidos',
        ring1: '',
        ring2: '',
        boots: 'Sem ruído ao caminhar em telhados',
      },
      gold: 40,
      silver: 0,
      copper: 0,
      notes: 'Batedor ágil de sistema próprio usando rótulos personalizados de Linhagem e Clã.',
      spellsText: 'Técnica do Passo Silencioso (2 PM)\nLâmina de Névoa (3 PM)',
      effectsText: 'Passos leves: ignora terreno difícil não mágico',
      inventoryText: 'Duas lâminas curtas\nCapa de viagem\n3x Kunai',
    },
  ];
}
