import React, { useState } from 'react';
import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { type CharacterSpell, LIMITS } from '../types/rpg';

interface SpellFormInput {
  name: string;
  duration: string;
  range: string;
  element: string;
  effects: string;
}

interface SpellsListPanelProps {
  spells: CharacterSpell[];
  loading: boolean;
  onAddSpell: (input: SpellFormInput) => Promise<void>;
  onUpdateSpell: (spellId: string, input: SpellFormInput) => Promise<void>;
  onRemoveSpell: (spellId: string) => Promise<void>;
}

const EMPTY_FORM: SpellFormInput = {
  name: '',
  duration: '',
  range: '',
  element: '',
  effects: '',
};

export function SpellsListPanel({
  spells,
  loading,
  onAddSpell,
  onUpdateSpell,
  onRemoveSpell,
}: SpellsListPanelProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState<SpellFormInput>(EMPTY_FORM);
  const [savingAdd, setSavingAdd] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<SpellFormInput>(EMPTY_FORM);
  const [savingEdit, setSavingEdit] = useState(false);

  const handleOpenAdd = () => {
    setEditingId(null);
    setShowAddForm((prev) => !prev);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.name.trim()) return;
    setSavingAdd(true);
    try {
      await onAddSpell(addForm);
      setAddForm(EMPTY_FORM);
      setShowAddForm(false);
    } finally {
      setSavingAdd(false);
    }
  };

  const startEditing = (spell: CharacterSpell) => {
    setShowAddForm(false);
    setEditingId(spell.id);
    setEditForm({
      name: spell.name,
      duration: spell.duration,
      range: spell.range,
      element: spell.element,
      effects: spell.effects,
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm(EMPTY_FORM);
  };

  const handleEditSubmit = async (e: React.FormEvent, spellId: string) => {
    e.preventDefault();
    if (!editForm.name.trim()) return;
    setSavingEdit(true);
    try {
      await onUpdateSpell(spellId, editForm);
      setEditingId(null);
      setEditForm(EMPTY_FORM);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="bg-white border border-[#E2E5EB] rounded-2xl p-4 sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14171F]">
            Magias
          </h2>
          <p className="text-xs text-[#525B6D] tabular-nums">
            {spells.length === 0
              ? 'Cadastre nome, duração, distância, elemento e efeitos'
              : `${spells.length} ${spells.length === 1 ? 'magia cadastrada' : 'magias cadastradas'}`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#A61C3C] text-white text-xs font-semibold hover:bg-[#8E1733] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nova magia
        </button>
      </div>

      {/* Add Spell Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="mb-4 p-4 rounded-2xl bg-[#F5F6F8] border border-[#E2E5EB] space-y-3"
        >
          <div>
            <label
              htmlFor="new-spell-name"
              className="block text-xs font-medium text-[#525B6D] mb-1"
            >
              Nome da magia
            </label>
            <input
              id="new-spell-name"
              type="text"
              value={addForm.name}
              onChange={(e) => setAddForm((prev) => ({ ...prev, name: e.target.value }))}
              maxLength={LIMITS.NAME_MAX}
              placeholder="Ex.: Bola de Fogo, Escudo Arcano"
              required
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label
                htmlFor="new-spell-duration"
                className="block text-xs font-medium text-[#525B6D] mb-1"
              >
                Duração
              </label>
              <input
                id="new-spell-duration"
                type="text"
                value={addForm.duration}
                onChange={(e) =>
                  setAddForm((prev) => ({ ...prev, duration: e.target.value }))
                }
                maxLength={LIMITS.SPELL_DURATION_MAX}
                placeholder="Ex.: Instantânea, 1 min"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C]"
              />
            </div>

            <div>
              <label
                htmlFor="new-spell-range"
                className="block text-xs font-medium text-[#525B6D] mb-1"
              >
                Distância
              </label>
              <input
                id="new-spell-range"
                type="text"
                value={addForm.range}
                onChange={(e) =>
                  setAddForm((prev) => ({ ...prev, range: e.target.value }))
                }
                maxLength={LIMITS.SPELL_RANGE_MAX}
                placeholder="Ex.: 18m, Toque, Pessoal"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C]"
              />
            </div>

            <div>
              <label
                htmlFor="new-spell-element"
                className="block text-xs font-medium text-[#525B6D] mb-1"
              >
                Elemento
              </label>
              <input
                id="new-spell-element"
                type="text"
                value={addForm.element}
                onChange={(e) =>
                  setAddForm((prev) => ({ ...prev, element: e.target.value }))
                }
                maxLength={LIMITS.SPELL_ELEMENT_MAX}
                placeholder="Ex.: Fogo, Gelo, Arcano"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="new-spell-effects"
              className="block text-xs font-medium text-[#525B6D] mb-1"
            >
              Efeitos da magia
            </label>
            <textarea
              id="new-spell-effects"
              value={addForm.effects}
              onChange={(e) =>
                setAddForm((prev) => ({ ...prev, effects: e.target.value }))
              }
              maxLength={LIMITS.SPELL_EFFECTS_MAX}
              rows={3}
              placeholder="Descreva o dano, teste de resistência, área ou efeitos da magia..."
              className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] leading-relaxed placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C] resize-y"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setAddForm(EMPTY_FORM);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium text-[#525B6D] hover:bg-[#ECEEF2] whitespace-nowrap cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingAdd || !addForm.name.trim()}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#14171F] text-white text-xs font-semibold hover:bg-[#232836] disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {savingAdd ? 'Salvando...' : 'Salvar magia'}
            </button>
          </div>
        </form>
      )}

      {/* Spells List */}
      {loading ? (
        <div className="py-6 space-y-2.5">
          <div className="h-14 rounded-xl bg-[#F5F6F8] animate-pulse" />
          <div className="h-14 rounded-xl bg-[#F5F6F8] animate-pulse" />
        </div>
      ) : spells.length === 0 ? (
        <div className="py-8 px-4 text-center rounded-2xl bg-[#F8F9FB] border border-dashed border-[#DDE1EA]">
          <Sparkles className="w-5 h-5 text-[#8A93A5] mx-auto mb-2" />
          <p className="text-sm font-medium text-[#232836]">
            Nenhuma magia na lista ainda
          </p>
          <p className="mt-1 text-xs text-[#525B6D]">
            Toque em &quot;Nova magia&quot; para registrar nome, duração, distância, elemento e efeitos.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#F1F3F6]">
          {spells.map((spell) => {
            const isEditing = editingId === spell.id;

            if (isEditing) {
              return (
                <form
                  key={spell.id}
                  onSubmit={(e) => handleEditSubmit(e, spell.id)}
                  className="py-3.5 space-y-3"
                >
                  <div className="p-4 rounded-2xl bg-[#F5F6F8] border border-[#E2E5EB] space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#525B6D] mb-1">
                        Nome da magia
                      </label>
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, name: e.target.value }))
                        }
                        maxLength={LIMITS.NAME_MAX}
                        required
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] focus:outline-none focus:border-[#A61C3C]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-xs font-medium text-[#525B6D] mb-1">
                          Duração
                        </label>
                        <input
                          type="text"
                          value={editForm.duration}
                          onChange={(e) =>
                            setEditForm((prev) => ({ ...prev, duration: e.target.value }))
                          }
                          maxLength={LIMITS.SPELL_DURATION_MAX}
                          placeholder="Ex.: Instantânea, 1 min"
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#525B6D] mb-1">
                          Distância
                        </label>
                        <input
                          type="text"
                          value={editForm.range}
                          onChange={(e) =>
                            setEditForm((prev) => ({ ...prev, range: e.target.value }))
                          }
                          maxLength={LIMITS.SPELL_RANGE_MAX}
                          placeholder="Ex.: 18m, Toque, Pessoal"
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#525B6D] mb-1">
                          Elemento
                        </label>
                        <input
                          type="text"
                          value={editForm.element}
                          onChange={(e) =>
                            setEditForm((prev) => ({ ...prev, element: e.target.value }))
                          }
                          maxLength={LIMITS.SPELL_ELEMENT_MAX}
                          placeholder="Ex.: Fogo, Gelo, Arcano"
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#525B6D] mb-1">
                        Efeitos da magia
                      </label>
                      <textarea
                        value={editForm.effects}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, effects: e.target.value }))
                        }
                        maxLength={LIMITS.SPELL_EFFECTS_MAX}
                        rows={3}
                        placeholder="Descreva o dano, teste de resistência, área ou efeitos da magia..."
                        className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2E5EB] text-sm text-[#14171F] leading-relaxed placeholder:text-[#8A93A5] focus:outline-none focus:border-[#A61C3C] resize-y"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium text-[#525B6D] hover:bg-[#ECEEF2] whitespace-nowrap cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={savingEdit || !editForm.name.trim()}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-[#A61C3C] text-white text-xs font-semibold hover:bg-[#8E1733] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                      >
                        {savingEdit ? 'Salvando...' : 'Salvar alterações'}
                      </button>
                    </div>
                  </div>
                </form>
              );
            }

            const metaItems: { label: string; value: string }[] = [];
            if (spell.duration) {
              metaItems.push({ label: 'Duração', value: spell.duration });
            }
            if (spell.range) {
              metaItems.push({ label: 'Distância', value: spell.range });
            }
            if (spell.element) {
              metaItems.push({ label: 'Elemento', value: spell.element });
            }

            return (
              <div key={spell.id} className="py-3.5 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm sm:text-[15px] font-semibold text-[#14171F] break-words">
                      {spell.name}
                    </h3>

                    {metaItems.length > 0 && (
                      <p className="mt-1 text-xs text-[#525B6D] leading-relaxed break-words">
                        {metaItems.map((meta, idx) => (
                          <React.Fragment key={meta.label}>
                            {idx > 0 && (
                              <span className="mx-1.5 text-[#B4BCC9]">·</span>
                            )}
                            <span>{meta.label}: </span>
                            <span className="font-medium text-[#14171F]">
                              {meta.value}
                            </span>
                          </React.Fragment>
                        ))}
                      </p>
                    )}

                    {spell.effects && (
                      <p className="mt-2 text-xs sm:text-sm text-[#232836] leading-relaxed whitespace-pre-line break-words">
                        {spell.effects}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditing(spell)}
                      aria-label={`Editar magia ${spell.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#8A93A5] hover:text-[#14171F] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onRemoveSpell(spell.id)}
                      aria-label={`Remover magia ${spell.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#8A93A5] hover:text-[#A61C3C] hover:bg-[#FDF2F4] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
