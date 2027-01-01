import React, { useEffect, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { type Character, LIMITS } from '../types/rpg';

interface CategoryManagerModalProps {
  open: boolean;
  initialFocus?: 'create' | 'edit';
  categories: string[];
  characters: Character[];
  onClose: () => void;
  onAddCategory: (name: string) => Promise<string | null>;
  onRenameCategory: (oldName: string, newName: string) => Promise<string | null>;
  onDeleteCategory: (name: string) => Promise<string | null>;
}

export function CategoryManagerModal({
  open,
  initialFocus = 'create',
  categories,
  characters,
  onClose,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
}: CategoryManagerModalProps) {
  const [newName, setNewName] = useState('');
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setNewName('');
    setEditingName(null);
    setEditDraft('');
    setError(null);
  }, [open]);

  if (!open) return null;

  const countInCategory = (cat: string) =>
    characters.filter((c) => c.system === cat).length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = newName.trim();
    if (!trimmed) {
      setError('Digite o nome da nova categoria.');
      return;
    }
    setBusy(true);
    try {
      const errMsg = await onAddCategory(trimmed);
      if (errMsg) {
        setError(errMsg);
      } else {
        setNewName('');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleStartEdit = (cat: string) => {
    setError(null);
    setEditingName(cat);
    setEditDraft(cat);
  };

  const handleSaveRename = async (oldName: string) => {
    setError(null);
    const trimmed = editDraft.trim();
    if (!trimmed) {
      setError('O nome da categoria não pode ficar vazio.');
      return;
    }
    if (trimmed === oldName) {
      setEditingName(null);
      return;
    }
    setBusy(true);
    try {
      const errMsg = await onRenameCategory(oldName, trimmed);
      if (errMsg) {
        setError(errMsg);
      } else {
        setEditingName(null);
        setEditDraft('');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (cat: string) => {
    setError(null);
    setBusy(true);
    try {
      const errMsg = await onDeleteCategory(cat);
      if (errMsg) {
        setError(errMsg);
      }
      if (editingName === cat) {
        setEditingName(null);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14171F]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[88dvh] bg-white rounded-t-3xl sm:rounded-3xl border border-[#E2E5EB] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-[#D4D9E2]" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#ECEEF2] flex items-center justify-between gap-4">
          <h2
            id="category-modal-title"
            className="font-display text-lg font-semibold text-[#14171F]"
          >
            {initialFocus === 'create' ? 'Criar ou editar categorias' : 'Editar categorias'}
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-[#FDF2F4] border border-[#F5CBD4] text-xs sm:text-sm text-[#A61C3C]">
              {error}
            </div>
          )}

          {/* Create New Category Form */}
          <form onSubmit={handleCreate} className="space-y-2">
            <label
              htmlFor="new-category-input"
              className="block text-xs font-medium text-[#525B6D]"
            >
              Nova categoria ({categories.length}/{LIMITS.MAX_CATEGORIES})
            </label>
            <div className="flex items-center gap-2">
              <input
                id="new-category-input"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={LIMITS.CATEGORY_MAX}
                autoFocus={initialFocus === 'create'}
                placeholder="Ex.: Call of Cthulhu, Pathfinder..."
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C] transition-colors"
              />
              <button
                type="submit"
                disabled={busy || categories.length >= LIMITS.MAX_CATEGORIES}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#A61C3C] text-white text-xs sm:text-sm font-semibold hover:bg-[#8E1733] disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Criar
              </button>
            </div>
          </form>

          {/* Existing Categories List */}
          <div>
            <p className="text-xs font-medium text-[#525B6D] mb-2">
              Categorias existentes
            </p>
            <div className="divide-y divide-[#F1F3F6] border border-[#E2E5EB] rounded-2xl overflow-hidden bg-white">
              {categories.map((cat) => {
                const isEditingThis = editingName === cat;
                const count = countInCategory(cat);

                return (
                  <div
                    key={cat}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-2 min-h-[56px]"
                  >
                    {isEditingThis ? (
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          maxLength={LIMITS.CATEGORY_MAX}
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleSaveRename(cat);
                            } else if (e.key === 'Escape') {
                              setEditingName(null);
                            }
                          }}
                          className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-[#F5F6F8] border border-[#A61C3C] text-sm text-[#14171F] focus:outline-none focus:bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveRename(cat)}
                          disabled={busy}
                          aria-label="Salvar nome da categoria"
                          className="w-10 h-10 shrink-0 rounded-xl bg-[#1F7A54] text-white flex items-center justify-center hover:bg-[#186344] cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingName(null)}
                          aria-label="Cancelar edição"
                          className="w-10 h-10 shrink-0 rounded-xl bg-[#F5F6F8] text-[#525B6D] flex items-center justify-center hover:bg-[#ECEEF2] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[#14171F] truncate">
                            {cat}
                          </p>
                          <p className="text-xs text-[#8A93A5] font-mono-num">
                            {count} {count === 1 ? 'ficha' : 'fichas'}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(cat)}
                            disabled={busy}
                            aria-label={`Editar categoria ${cat}`}
                            className="w-10 h-10 rounded-xl text-[#525B6D] hover:text-[#14171F] hover:bg-[#F5F6F8] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(cat)}
                            disabled={busy || categories.length <= 1}
                            aria-label={`Excluir categoria ${cat}`}
                            className="w-10 h-10 rounded-xl text-[#8A93A5] hover:text-[#A61C3C] hover:bg-[#FDF2F4] disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-[#8A93A5]">
              Ao renomear uma categoria, as fichas dela são atualizadas automaticamente.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#ECEEF2] pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#14171F] text-white text-sm font-semibold hover:bg-[#232836] transition-colors cursor-pointer"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
