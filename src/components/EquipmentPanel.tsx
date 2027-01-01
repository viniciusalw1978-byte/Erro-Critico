import React, { useState } from 'react';
import {
  Check,
  Gem,
  Minus,
  Package,
  Pencil,
  Plus,
  Sword,
  Trash2,
  X,
} from 'lucide-react';
import {
  type EquippedGear,
  GEAR_SLOT_META,
  type GearSlotKey,
  type InventoryItem,
  type ItemCategory,
  LIMITS,
} from '../types/rpg';

interface EquipmentPanelProps {
  equippedGear: EquippedGear;
  equippedGearEffects: EquippedGear;
  items: InventoryItem[];
  itemsLoading: boolean;
  onSaveGear: (nextGear: EquippedGear, nextEffects: EquippedGear) => Promise<void>;
  onAddItem: (input: {
    name: string;
    quantity: number;
    category: ItemCategory;
    damage?: string;
    notes: string;
    equipped: boolean;
  }) => Promise<void>;
  onUpdateItemQuick: (
    itemId: string,
    patch: { quantity?: number; equipped?: boolean }
  ) => Promise<void>;
  onUpdateItemDetails: (
    itemId: string,
    input: {
      name: string;
      quantity: number;
      category: ItemCategory;
      damage: string;
      notes: string;
      equipped: boolean;
    }
  ) => Promise<void>;
  onRemoveItem: (itemId: string) => Promise<void>;
}

type EquipmentGroup = 'all' | 'armas' | 'itens' | 'tesouros';

function getItemGroup(category: ItemCategory): 'armas' | 'itens' | 'tesouros' {
  if (category === 'Arma') return 'armas';
  if (category === 'Tesouro') return 'tesouros';
  return 'itens';
}

const GROUP_SECTIONS: {
  id: 'armas' | 'itens' | 'tesouros';
  title: string;
  emptyText: string;
  defaultCategory: ItemCategory;
}[] = [
  {
    id: 'armas',
    title: 'Armas',
    emptyText: 'Nenhuma arma cadastrada.',
    defaultCategory: 'Arma',
  },
  {
    id: 'itens',
    title: 'Itens',
    emptyText: 'Nenhum item guardado.',
    defaultCategory: 'Equipamento',
  },
  {
    id: 'tesouros',
    title: 'Tesouros',
    emptyText: 'Nenhum tesouro guardado.',
    defaultCategory: 'Tesouro',
  },
];

export function EquipmentPanel({
  equippedGear,
  equippedGearEffects,
  items,
  itemsLoading,
  onSaveGear,
  onAddItem,
  onUpdateItemQuick,
  onUpdateItemDetails,
  onRemoveItem,
}: EquipmentPanelProps) {
  // Paper-doll body slot editor state
  const [selectedSlot, setSelectedSlot] = useState<GearSlotKey | null>(null);
  const [slotDraft, setSlotDraft] = useState('');
  const [slotEffectDraft, setSlotEffectDraft] = useState('');
  const [savingSlot, setSavingSlot] = useState(false);

  // Backpack equipment list state
  const [groupFilter, setGroupFilter] = useState<EquipmentGroup>('all');
  const [showAddItem, setShowAddItem] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingEquipped, setEditingEquipped] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState(1);
  const [itemCategory, setItemCategory] = useState<ItemCategory>('Arma');
  const [itemDamage, setItemDamage] = useState('');
  const [itemNotes, setItemNotes] = useState('');

  const equippedEntries = GEAR_SLOT_META.filter(
    (slot) =>
      equippedGear[slot.key].trim().length > 0 ||
      equippedGearEffects[slot.key].trim().length > 0
  );
  const equippedCount = equippedEntries.length;

  const activeSlotMeta = selectedSlot
    ? GEAR_SLOT_META.find((s) => s.key === selectedSlot) ?? null
    : null;

  const handleSelectSlot = (slotKey: GearSlotKey) => {
    if (selectedSlot === slotKey) {
      setSelectedSlot(null);
      setSlotDraft('');
      setSlotEffectDraft('');
      return;
    }
    setSelectedSlot(slotKey);
    setSlotDraft(equippedGear[slotKey] || '');
    setSlotEffectDraft(equippedGearEffects[slotKey] || '');
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;
    setSavingSlot(true);
    try {
      const nextGear: EquippedGear = {
        ...equippedGear,
        [selectedSlot]: slotDraft.trim().slice(0, LIMITS.NAME_MAX),
      };
      const nextEffects: EquippedGear = {
        ...equippedGearEffects,
        [selectedSlot]: slotEffectDraft.trim().slice(0, LIMITS.ITEM_NOTES_MAX),
      };
      await onSaveGear(nextGear, nextEffects);
      setSelectedSlot(null);
      setSlotDraft('');
      setSlotEffectDraft('');
    } finally {
      setSavingSlot(false);
    }
  };

  const handleClearSlot = async () => {
    if (!selectedSlot) return;
    setSavingSlot(true);
    try {
      const nextGear: EquippedGear = {
        ...equippedGear,
        [selectedSlot]: '',
      };
      const nextEffects: EquippedGear = {
        ...equippedGearEffects,
        [selectedSlot]: '',
      };
      await onSaveGear(nextGear, nextEffects);
      setSelectedSlot(null);
      setSlotDraft('');
      setSlotEffectDraft('');
    } finally {
      setSavingSlot(false);
    }
  };

  const resetItemForm = () => {
    setEditingItemId(null);
    setEditingEquipped(false);
    setItemName('');
    setItemQty(1);
    setItemDamage('');
    setItemNotes('');
    setShowAddItem(false);
  };

  const handleStartEditItem = (item: InventoryItem) => {
    setEditingItemId(item.id);
    setEditingEquipped(item.equipped);
    setItemName(item.name);
    setItemQty(item.quantity);
    setItemCategory(
      item.category === 'Arma' || item.category === 'Tesouro'
        ? item.category
        : 'Equipamento'
    );
    setItemDamage(item.damage || '');
    setItemNotes(item.notes || '');
    setShowAddItem(true);
  };

  const handleAddItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    if (editingItemId) {
      await onUpdateItemDetails(editingItemId, {
        name: itemName,
        quantity: itemQty,
        category: itemCategory,
        damage: itemCategory === 'Arma' ? itemDamage : '',
        notes: itemNotes,
        equipped: editingEquipped,
      });
    } else {
      await onAddItem({
        name: itemName,
        quantity: itemQty,
        category: itemCategory,
        damage: itemCategory === 'Arma' ? itemDamage : '',
        notes: itemNotes,
        equipped: false,
      });
    }
    resetItemForm();
  };

  const renderSlotButton = (slotKey: GearSlotKey) => {
    const meta = GEAR_SLOT_META.find((s) => s.key === slotKey)!;
    const value = equippedGear[slotKey];
    const isSelected = selectedSlot === slotKey;
    const isFilled = value.trim().length > 0;

    return (
      <button
        key={slotKey}
        type="button"
        onClick={() => handleSelectSlot(slotKey)}
        className={`w-full min-h-[56px] px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-center ${
          isSelected
            ? 'bg-[#FDF2F4] border-[#A61C3C]'
            : isFilled
              ? 'bg-white border-[#D4D9E2] hover:border-[#A61C3C]'
              : 'bg-[#F5F6F8] border-dashed border-[#D4D9E2] hover:border-[#8A93A5] hover:bg-white'
        }`}
      >
        <span
          className={`text-[11px] font-semibold leading-tight ${
            isSelected ? 'text-[#A61C3C]' : 'text-[#525B6D]'
          }`}
        >
          {meta.label}
        </span>
        <span
          className={`mt-0.5 text-xs leading-tight truncate ${
            isFilled ? 'font-medium text-[#14171F]' : 'text-[#8A93A5]'
          }`}
        >
          {isFilled ? value : 'Vazio'}
        </span>
      </button>
    );
  };

  const visibleSections =
    groupFilter === 'all'
      ? GROUP_SECTIONS
      : GROUP_SECTIONS.filter((sec) => sec.id === groupFilter);

  const groupedItems: Record<'armas' | 'itens' | 'tesouros', InventoryItem[]> = {
    armas: [],
    itens: [],
    tesouros: [],
  };
  for (const it of items) {
    groupedItems[getItemGroup(it.category)].push(it);
  }

  return (
    <div className="bg-white border border-[#E2E5EB] rounded-2xl p-4 sm:p-5">
      <div className="mb-4">
        <h2 className="font-display text-lg font-semibold text-[#14171F]">
          Equipamentos da mochila
        </h2>
        <p className="text-xs text-[#525B6D]">
          Equipe itens no corpo à esquerda e organize armas, itens e tesouros à direita
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(290px,0.95fr)_minmax(0,1.05fr)] gap-5 items-start">
        {/* LEFT SIDE: CORPINHO (BODY EQUIPMENT PAPER DOLL) */}
        <div className="rounded-2xl bg-[#F8F9FB] border border-[#E2E5EB] p-3.5 sm:p-4">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-[#14171F]">Corpo</h3>
            <span className="font-mono-num text-xs text-[#525B6D]">
              {equippedCount}/7 equipados
            </span>
          </div>

          {/* Top Slot: Elmo */}
          <div className="max-w-[164px] mx-auto mb-2.5">
            {renderSlotButton('helmet')}
          </div>

          {/* Middle 3-Column Anatomy: Left Slots | Silhouette | Right Slots */}
          <div className="grid grid-cols-[1fr_76px_1fr] sm:grid-cols-[1fr_88px_1fr] items-center gap-2">
            {/* Left Slots: Capa, Braçadeira, Anel 1 */}
            <div className="space-y-2.5">
              {renderSlotButton('cloak')}
              {renderSlotButton('bracers')}
              {renderSlotButton('ring1')}
            </div>

            {/* Center Body Silhouette SVG */}
            <div className="flex items-center justify-center py-1" aria-hidden="true">
              <svg
                viewBox="0 0 110 230"
                className="w-full max-w-[82px] h-auto"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Cloak backdrop behind shoulders */}
                <path
                  d="M27 56 L16 142 C24 148 34 150 42 148 L44 64 Z"
                  fill={
                    selectedSlot === 'cloak' || equippedGear.cloak
                      ? '#F5CBD4'
                      : '#E8EBF0'
                  }
                  stroke={
                    selectedSlot === 'cloak'
                      ? '#A61C3C'
                      : equippedGear.cloak
                        ? '#A61C3C'
                        : '#C7CDD8'
                  }
                  strokeWidth="1.5"
                />
                {/* Head / Helmet */}
                <circle
                  cx="55"
                  cy="24"
                  r="16"
                  fill={
                    selectedSlot === 'helmet' || equippedGear.helmet
                      ? '#FDF2F4'
                      : '#ECEEF2'
                  }
                  stroke={
                    selectedSlot === 'helmet' || equippedGear.helmet
                      ? '#A61C3C'
                      : '#9AA3B2'
                  }
                  strokeWidth="2"
                />
                {/* Neck */}
                <rect x="49" y="40" width="12" height="9" rx="3" fill="#DDE2EC" />
                {/* Torso / Chest */}
                <path
                  d="M33 52 C33 48 40 46 55 46 C70 46 77 48 77 52 L73 116 C73 121 67 124 55 124 C43 124 37 121 37 116 Z"
                  fill={
                    selectedSlot === 'chest' || equippedGear.chest
                      ? '#FDF2F4'
                      : '#ECEEF2'
                  }
                  stroke={
                    selectedSlot === 'chest' || equippedGear.chest
                      ? '#A61C3C'
                      : '#9AA3B2'
                  }
                  strokeWidth="2"
                />
                {/* Left Arm + Bracer */}
                <path
                  d="M33 55 L19 102 L28 106 L38 70"
                  fill="#ECEEF2"
                  stroke="#9AA3B2"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <rect
                  x="17"
                  y="83"
                  width="12"
                  height="16"
                  rx="4"
                  transform="rotate(14 17 83)"
                  fill={
                    selectedSlot === 'bracers' || equippedGear.bracers
                      ? '#FDF2F4'
                      : '#DDE2EC'
                  }
                  stroke={
                    selectedSlot === 'bracers' || equippedGear.bracers
                      ? '#A61C3C'
                      : '#9AA3B2'
                  }
                  strokeWidth="1.8"
                />
                {/* Right Arm + Bracer */}
                <path
                  d="M77 55 L91 102 L82 106 L72 70"
                  fill="#ECEEF2"
                  stroke="#9AA3B2"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <rect
                  x="80"
                  y="86"
                  width="12"
                  height="16"
                  rx="4"
                  transform="rotate(-14 80 86)"
                  fill={
                    selectedSlot === 'bracers' || equippedGear.bracers
                      ? '#FDF2F4'
                      : '#DDE2EC'
                  }
                  stroke={
                    selectedSlot === 'bracers' || equippedGear.bracers
                      ? '#A61C3C'
                      : '#9AA3B2'
                  }
                  strokeWidth="1.8"
                />
                {/* Left Hand / Ring 1 */}
                <circle
                  cx="21"
                  cy="112"
                  r="7"
                  fill={
                    selectedSlot === 'ring1' || equippedGear.ring1
                      ? '#FDF2F4'
                      : '#ECEEF2'
                  }
                  stroke={
                    selectedSlot === 'ring1' || equippedGear.ring1
                      ? '#A61C3C'
                      : '#9AA3B2'
                  }
                  strokeWidth="2"
                />
                {/* Right Hand / Ring 2 */}
                <circle
                  cx="89"
                  cy="112"
                  r="7"
                  fill={
                    selectedSlot === 'ring2' || equippedGear.ring2
                      ? '#FDF2F4'
                      : '#ECEEF2'
                  }
                  stroke={
                    selectedSlot === 'ring2' || equippedGear.ring2
                      ? '#A61C3C'
                      : '#9AA3B2'
                  }
                  strokeWidth="2"
                />
                {/* Legs */}
                <path
                  d="M39 124 L35 188 L49 188 L53 142 L57 142 L61 188 L75 188 L71 124 Z"
                  fill="#ECEEF2"
                  stroke="#9AA3B2"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                {/* Boots */}
                <path
                  d="M33 188 L50 188 L50 214 C50 218 46 221 38 221 L29 221 C26 221 25 218 26 215 Z"
                  fill={
                    selectedSlot === 'boots' || equippedGear.boots
                      ? '#FDF2F4'
                      : '#DDE2EC'
                  }
                  stroke={
                    selectedSlot === 'boots' || equippedGear.boots
                      ? '#A61C3C'
                      : '#9AA3B2'
                  }
                  strokeWidth="2"
                />
                <path
                  d="M60 188 L77 188 L84 215 C85 218 84 221 81 221 L72 221 C64 221 60 218 60 214 Z"
                  fill={
                    selectedSlot === 'boots' || equippedGear.boots
                      ? '#FDF2F4'
                      : '#DDE2EC'
                  }
                  stroke={
                    selectedSlot === 'boots' || equippedGear.boots
                      ? '#A61C3C'
                      : '#9AA3B2'
                  }
                  strokeWidth="2"
                />
              </svg>
            </div>

            {/* Right Slots: Peitoral, Anel 2, Botas */}
            <div className="space-y-2.5">
              {renderSlotButton('chest')}
              {renderSlotButton('ring2')}
              {renderSlotButton('boots')}
            </div>
          </div>

          {/* Inline Editor for Selected Body Slot */}
          {activeSlotMeta ? (
            <form
              onSubmit={handleSaveSlot}
              className="mt-3.5 pt-3.5 border-t border-[#E2E5EB] space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#14171F]">
                  Equipar em {activeSlotMeta.label}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSlot(null);
                    setSlotDraft('');
                    setSlotEffectDraft('');
                  }}
                  aria-label="Fechar edição do espaço"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#525B6D] hover:bg-[#ECEEF2] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label
                  htmlFor="gear-slot-name-input"
                  className="block text-[11px] font-medium text-[#525B6D] mb-1"
                >
                  Nome do equipamento
                </label>
                <input
                  id="gear-slot-name-input"
                  type="text"
                  value={slotDraft}
                  onChange={(e) => setSlotDraft(e.target.value)}
                  maxLength={LIMITS.NAME_MAX}
                  placeholder={activeSlotMeta.placeholder}
                  autoFocus
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#D4D9E2] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C]"
                />
              </div>

              <div>
                <label
                  htmlFor="gear-slot-effect-input"
                  className="block text-[11px] font-medium text-[#525B6D] mb-1"
                >
                  Efeito do equipamento
                </label>
                <textarea
                  id="gear-slot-effect-input"
                  value={slotEffectDraft}
                  onChange={(e) => setSlotEffectDraft(e.target.value)}
                  maxLength={LIMITS.ITEM_NOTES_MAX}
                  rows={2}
                  placeholder="Ex.: +1 na CA, resistência a fogo, vantagem em furtividade..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D4D9E2] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C] resize-y"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                {equippedGear[activeSlotMeta.key] ||
                equippedGearEffects[activeSlotMeta.key] ? (
                  <button
                    type="button"
                    onClick={handleClearSlot}
                    disabled={savingSlot}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium text-[#A61C3C] hover:bg-[#FDF2F4] cursor-pointer"
                  >
                    Desequipar
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  disabled={savingSlot}
                  className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#A61C3C] text-white text-xs font-semibold hover:bg-[#8E1733] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  {savingSlot ? 'Salvando...' : 'Equipar'}
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-3 text-center text-[11px] text-[#525B6D]">
              Toque em qualquer espaço do corpo para editar nome e efeito
            </p>
          )}

          {/* List of Equipped Body Gear & Effects */}
          <div className="mt-4 pt-3.5 border-t border-[#E2E5EB]">
            <h4 className="text-xs font-semibold text-[#14171F] mb-2">
              Equipamentos e efeitos
            </h4>
            {equippedEntries.length === 0 ? (
              <p className="text-xs text-[#8A93A5]">
                Nenhum equipamento equipado no corpo ainda.
              </p>
            ) : (
              <div className="divide-y divide-[#E8EBF0]">
                {equippedEntries.map((slot) => {
                  const gearName = equippedGear[slot.key];
                  const gearEffect = equippedGearEffects[slot.key];
                  const isSelected = selectedSlot === slot.key;

                  return (
                    <button
                      key={slot.key}
                      type="button"
                      onClick={() => handleSelectSlot(slot.key)}
                      className={`w-full py-2.5 px-2 -mx-2 rounded-xl text-left transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#FDF2F4]' : 'hover:bg-white'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[#14171F] truncate">
                          {gearName || 'Sem nome'}
                        </span>
                        <span className="text-[11px] text-[#525B6D] shrink-0">
                          {slot.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#525B6D] leading-snug whitespace-pre-line break-words">
                        {gearEffect ? (
                          <>
                            <span className="font-medium text-[#232836]">Efeito:</span>{' '}
                            {gearEffect}
                          </>
                        ) : (
                          <span className="text-[#8A93A5]">Sem efeito informado</span>
                        )}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDE: EQUIPMENT LIST (ARMAS, ITENS, TESOUROS) */}
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-[#14171F]">
                Armas, itens e tesouros
              </h3>
              <p className="text-xs text-[#525B6D]">
                {items.length} {items.length === 1 ? 'registro' : 'registros'} na mochila
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (showAddItem) {
                  resetItemForm();
                  return;
                }
                setEditingItemId(null);
                setEditingEquipped(false);
                setItemName('');
                setItemQty(1);
                setItemDamage('');
                setItemNotes('');
                if (groupFilter !== 'all') {
                  const found = GROUP_SECTIONS.find((s) => s.id === groupFilter);
                  if (found) setItemCategory(found.defaultCategory);
                }
                setShowAddItem(true);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#A61C3C] text-white text-xs font-semibold hover:bg-[#8E1733] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Adicionar
            </button>
          </div>

          {/* Group Filter Tabs */}
          <div className="p-1 bg-[#F1F3F6] rounded-xl flex items-center gap-1 overflow-x-auto mb-3.5">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'armas', label: 'Armas' },
                { id: 'itens', label: 'Itens' },
                { id: 'tesouros', label: 'Tesouros' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGroupFilter(tab.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 flex-1 transition-colors cursor-pointer ${
                  groupFilter === tab.id
                    ? 'bg-white text-[#14171F] shadow-xs'
                    : 'text-[#525B6D] hover:text-[#14171F]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Inline Add / Edit Form */}
          {showAddItem && (
            <form
              onSubmit={handleAddItemSubmit}
              className="mb-4 p-3.5 rounded-2xl bg-[#F5F6F8] border border-[#E2E5EB] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#14171F]">
                  {editingItemId
                    ? 'Editar equipamento'
                    : itemCategory === 'Arma'
                      ? 'Nova arma'
                      : itemCategory === 'Tesouro'
                        ? 'Novo tesouro'
                        : 'Novo item'}
                </span>
                <button
                  type="button"
                  onClick={resetItemForm}
                  aria-label="Fechar formulário"
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[#525B6D] hover:bg-[#ECEEF2] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#525B6D] mb-1">
                    {itemCategory === 'Arma' ? 'Nome da arma' : 'Nome'}
                  </label>
                  <input
                    type="text"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    maxLength={LIMITS.NAME_MAX}
                    placeholder={
                      itemCategory === 'Arma'
                        ? 'Ex.: Espada Longa Flamejante, Arco Longo'
                        : itemCategory === 'Tesouro'
                          ? 'Ex.: Rubi de Sangue, Coroa Antiga'
                          : 'Ex.: Poção de Cura, Corda 15m'
                    }
                    required
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:border-[#A61C3C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525B6D] mb-1">
                    Qtd.
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={9999}
                    value={itemQty}
                    onChange={(e) => setItemQty(parseInt(e.target.value, 10) || 1)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] font-mono-num text-sm font-semibold text-[#14171F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#525B6D] mb-1">
                    Tipo
                  </label>
                  <select
                    value={itemCategory}
                    onChange={(e) => setItemCategory(e.target.value as ItemCategory)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F]"
                  >
                    <option value="Arma">Armas</option>
                    <option value="Equipamento">Itens</option>
                    <option value="Tesouro">Tesouros</option>
                  </select>
                </div>

                {itemCategory === 'Arma' ? (
                  <div>
                    <label className="block text-xs font-medium text-[#525B6D] mb-1">
                      Dano da arma
                    </label>
                    <input
                      type="text"
                      value={itemDamage}
                      onChange={(e) => setItemDamage(e.target.value)}
                      maxLength={LIMITS.ATTACK_DAMAGE_MAX}
                      placeholder="Ex.: 1d8+3 cortante"
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] font-mono-num text-sm text-[#14171F] placeholder:font-sans placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C]"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-[#525B6D] mb-1">
                      Observação (opcional)
                    </label>
                    <input
                      type="text"
                      value={itemNotes}
                      onChange={(e) => setItemNotes(e.target.value)}
                      maxLength={LIMITS.ITEM_NOTES_MAX}
                      placeholder={
                        itemCategory === 'Tesouro'
                          ? 'Ex.: Vale 250 PO, pedra rara'
                          : 'Ex.: Recupera 2d4+2 PV'
                      }
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F]"
                    />
                  </div>
                )}
              </div>

              {itemCategory === 'Arma' && (
                <div>
                  <label className="block text-xs font-medium text-[#525B6D] mb-1">
                    Efeitos da arma
                  </label>
                  <textarea
                    value={itemNotes}
                    onChange={(e) => setItemNotes(e.target.value)}
                    maxLength={LIMITS.ITEM_NOTES_MAX}
                    rows={2}
                    placeholder="Ex.: +1d6 de fogo, Versátil (1d10), brilha perto de inimigos..."
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C] resize-y"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={resetItemForm}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium text-[#525B6D] hover:bg-[#ECEEF2] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#14171F] text-white text-xs font-semibold hover:bg-[#232836] cursor-pointer"
                >
                  {editingItemId ? 'Salvar alterações' : 'Salvar'}
                </button>
              </div>
            </form>
          )}

          {/* Grouped Lists: Armas, Itens, Tesouros */}
          {itemsLoading ? (
            <p className="py-6 text-center text-sm text-[#525B6D]">
              Carregando equipamentos...
            </p>
          ) : (
            <div className="space-y-4">
              {visibleSections.map((section) => {
                const sectionItems = groupedItems[section.id];
                const IconComponent =
                  section.id === 'armas'
                    ? Sword
                    : section.id === 'tesouros'
                      ? Gem
                      : Package;

                return (
                  <div
                    key={section.id}
                    className="pt-3 first:pt-0 border-t first:border-t-0 border-[#ECEEF2]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#14171F]">
                        <IconComponent className="w-3.5 h-3.5 text-[#A61C3C]" />
                        <span>{section.title}</span>
                        <span className="font-mono-num font-normal text-[#8A93A5]">
                          · {sectionItems.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingItemId(null);
                          setEditingEquipped(false);
                          setItemName('');
                          setItemQty(1);
                          setItemDamage('');
                          setItemNotes('');
                          setItemCategory(section.defaultCategory);
                          setShowAddItem(true);
                        }}
                        className="text-xs font-medium text-[#A61C3C] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        + {section.title === 'Armas' ? 'Arma' : section.title === 'Tesouros' ? 'Tesouro' : 'Item'}
                      </button>
                    </div>

                    {sectionItems.length === 0 ? (
                      <p className="py-2.5 text-xs text-[#8A93A5]">{section.emptyText}</p>
                    ) : (
                      <div className="divide-y divide-[#F1F3F6]">
                        {sectionItems.map((item) => {
                          const isWeapon = section.id === 'armas';
                          return (
                            <div
                              key={item.id}
                              className="py-2.5 flex items-start justify-between gap-2"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateItemQuick(item.id, {
                                    equipped: !item.equipped,
                                  })
                                }
                                aria-label={
                                  item.equipped ? 'Marcar como guardado' : 'Marcar como em uso'
                                }
                                className={`w-9 h-9 mt-0.5 shrink-0 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                                  item.equipped
                                    ? 'bg-[#14171F] text-white'
                                    : 'bg-[#F5F6F8] text-[#8A93A5] hover:text-[#14171F]'
                                }`}
                              >
                                <IconComponent className="w-4 h-4" />
                              </button>

                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-[#14171F] truncate">
                                  {item.name}
                                </p>
                                {isWeapon ? (
                                  <div className="mt-0.5 space-y-0.5">
                                    <p className="text-xs text-[#525B6D]">
                                      {item.equipped ? 'Em uso' : 'Arma'}
                                      {item.damage ? (
                                        <>
                                          {' · '}Dano{' '}
                                          <strong className="font-mono-num text-[#14171F]">
                                            {item.damage}
                                          </strong>
                                        </>
                                      ) : null}
                                    </p>
                                    {item.notes && (
                                      <p className="text-xs text-[#525B6D] leading-snug whitespace-pre-line break-words">
                                        <span className="font-medium text-[#232836]">
                                          Efeitos:
                                        </span>{' '}
                                        {item.notes}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <p className="text-xs text-[#525B6D] truncate">
                                    {item.equipped ? 'Em uso' : section.title}
                                    {item.notes ? ` · ${item.notes}` : ''}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleStartEditItem(item)}
                                  aria-label={`Editar ${item.name}`}
                                  className="w-8 h-8 rounded-lg text-[#525B6D] hover:text-[#14171F] hover:bg-[#F5F6F8] flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (item.quantity > 1) {
                                      void onUpdateItemQuick(item.id, {
                                        quantity: item.quantity - 1,
                                      });
                                    }
                                  }}
                                  aria-label="Diminuir quantidade"
                                  className="w-8 h-8 rounded-lg bg-[#F5F6F8] hover:bg-[#ECEEF2] flex items-center justify-center text-[#232836] cursor-pointer"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-6 text-center font-mono-num text-xs font-semibold text-[#14171F]">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onUpdateItemQuick(item.id, {
                                      quantity: item.quantity + 1,
                                    })
                                  }
                                  aria-label="Aumentar quantidade"
                                  className="w-8 h-8 rounded-lg bg-[#F5F6F8] hover:bg-[#ECEEF2] flex items-center justify-center text-[#232836] cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void onRemoveItem(item.id)}
                                  aria-label={`Remover ${item.name}`}
                                  className="w-8 h-8 rounded-lg text-[#8A93A5] hover:text-[#A61C3C] hover:bg-[#FDF2F4] flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
