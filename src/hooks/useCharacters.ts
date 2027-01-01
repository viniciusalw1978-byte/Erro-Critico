import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type QueryDocumentSnapshot,
  type DocumentData,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  type Character,
  type CharacterDraftInput,
  type CharacterSpell,
  type InventoryItem,
  type ItemCategory,
  clampInt,
  createEmptySpellSlots,
  DEFAULT_CATEGORIES,
  generateSafeId,
  getSampleCharacters,
  isDndSystem,
  ITEM_CATEGORIES,
  LIMITS,
  normalizeEquippedGear,
  normalizeEquippedGearEffects,
  sanitizeCharacterFields,
} from '../types/rpg';

const LOCAL_CHARS_KEY = 'grimorio_local_characters_v1';
const LOCAL_ITEMS_KEY = 'grimorio_local_items_v1';
const LOCAL_SPELLS_KEY = 'erro_critico_local_spells_v1';
const LOCAL_CATEGORIES_KEY = 'erro_critico_categories_v2';

function loadLocalCategories(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_CATEGORIES_KEY);
    if (!raw) return [...DEFAULT_CATEGORIES];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, LIMITS.CATEGORY_MAX))
        .slice(0, LIMITS.MAX_CATEGORIES);
    }
    return [...DEFAULT_CATEGORIES];
  } catch {
    return [...DEFAULT_CATEGORIES];
  }
}

function saveLocalCategories(cats: string[]) {
  try {
    localStorage.setItem(LOCAL_CATEGORIES_KEY, JSON.stringify(cats));
  } catch {
    // ignore storage quota errors
  }
}

function normalizeCharacterRecord(raw: Partial<Character> & { id: string }): Character {
  const system = String(raw.system ?? DEFAULT_CATEGORIES[0]);
  const mpMax = Number(raw.mpMax ?? 0);
  const useMana =
    typeof raw.useMana === 'boolean'
      ? raw.useMana
      : isDndSystem(system)
        ? mpMax > 0
        : true;

  return {
    id: raw.id,
    ownerId: String(raw.ownerId ?? 'local'),
    name: String(raw.name ?? 'Sem Nome'),
    system,
    raceLabel: String(raw.raceLabel ?? 'Raça'),
    classLabel: String(raw.classLabel ?? 'Classe'),
    race: String(raw.race ?? ''),
    charClass: String(raw.charClass ?? ''),
    level: Number(raw.level ?? 1),
    sex: String(raw.sex ?? ''),
    height: String(raw.height ?? ''),
    languages: String(raw.languages ?? ''),
    alignment: String(raw.alignment ?? ''),
    background: String(raw.background ?? ''),
    experienceBonus: Number(raw.experienceBonus ?? 0),
    portraitId: String(raw.portraitId ?? 'none'),
    hpCurrent: Number(raw.hpCurrent ?? 10),
    hpMax: Number(raw.hpMax ?? 10),
    hpTemp: Number(raw.hpTemp ?? 0),
    useMana,
    mpCurrent: Number(raw.mpCurrent ?? 0),
    mpMax,
    ac: Number(raw.ac ?? 10),
    speed: String(raw.speed ?? '9m'),
    initiativeBonus: Number(raw.initiativeBonus ?? 0),
    attributes: raw.attributes ?? { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    proficientSkills: Array.isArray(raw.proficientSkills) ? raw.proficientSkills : [],
    proficientSaves: Array.isArray(raw.proficientSaves) ? raw.proficientSaves : [],
    advantageSkills: Array.isArray(raw.advantageSkills) ? raw.advantageSkills : [],
    advantageSaves: Array.isArray(raw.advantageSaves) ? raw.advantageSaves : [],
    attacks: Array.isArray(raw.attacks) ? raw.attacks : [],
    spellSlots: raw.spellSlots ?? createEmptySpellSlots(),
    equippedGear: normalizeEquippedGear(raw.equippedGear),
    equippedGearEffects: normalizeEquippedGearEffects(raw.equippedGearEffects),
    gold: Number(raw.gold ?? 0),
    silver: Number(raw.silver ?? 0),
    copper: Number(raw.copper ?? 0),
    notes: String(raw.notes ?? ''),
    spellsText: String(raw.spellsText ?? ''),
    effectsText: String(raw.effectsText ?? ''),
    inventoryText: String(raw.inventoryText ?? ''),
    createdAtMs: raw.createdAtMs,
    updatedAtMs: raw.updatedAtMs,
  };
}

function loadLocalCharacters(): Character[] {
  try {
    const raw = localStorage.getItem(LOCAL_CHARS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((item) => normalizeCharacterRecord(item))
      : [];
  } catch {
    return [];
  }
}

function saveLocalCharacters(chars: Character[]) {
  try {
    localStorage.setItem(LOCAL_CHARS_KEY, JSON.stringify(chars));
  } catch {
    // ignore storage quota errors
  }
}

function loadLocalItemsMap(): Record<string, InventoryItem[]> {
  try {
    const raw = localStorage.getItem(LOCAL_ITEMS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalItemsMap(map: Record<string, InventoryItem[]>) {
  try {
    localStorage.setItem(LOCAL_ITEMS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function loadLocalSpellsMap(): Record<string, CharacterSpell[]> {
  try {
    const raw = localStorage.getItem(LOCAL_SPELLS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalSpellsMap(map: Record<string, CharacterSpell[]>) {
  try {
    localStorage.setItem(LOCAL_SPELLS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function mapCharacterDoc(
  docSnap: QueryDocumentSnapshot<DocumentData>,
  fallbackUid: string
): Character {
  const d = docSnap.data();
  return normalizeCharacterRecord({
    id: docSnap.id,
    ownerId: String(d.ownerId ?? fallbackUid),
    name: String(d.name ?? 'Sem Nome'),
    system: String(d.system ?? DEFAULT_CATEGORIES[0]),
    raceLabel: String(d.raceLabel ?? 'Raça'),
    classLabel: String(d.classLabel ?? 'Classe'),
    race: String(d.race ?? ''),
    charClass: String(d.charClass ?? ''),
    level: Number(d.level ?? 1),
    sex: String(d.sex ?? ''),
    height: String(d.height ?? ''),
    languages: String(d.languages ?? ''),
    alignment: String(d.alignment ?? ''),
    background: String(d.background ?? ''),
    experienceBonus: Number(d.experienceBonus ?? 0),
    portraitId: String(d.portraitId ?? 'none'),
    hpCurrent: Number(d.hpCurrent ?? 10),
    hpMax: Number(d.hpMax ?? 10),
    hpTemp: Number(d.hpTemp ?? 0),
    useMana: typeof d.useMana === 'boolean' ? d.useMana : undefined,
    mpCurrent: Number(d.mpCurrent ?? 0),
    mpMax: Number(d.mpMax ?? 0),
    ac: Number(d.ac ?? 10),
    speed: String(d.speed ?? '9m'),
    initiativeBonus: Number(d.initiativeBonus ?? 0),
    attributes: d.attributes ?? { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    proficientSkills: Array.isArray(d.proficientSkills) ? d.proficientSkills : [],
    proficientSaves: Array.isArray(d.proficientSaves) ? d.proficientSaves : [],
    advantageSkills: Array.isArray(d.advantageSkills) ? d.advantageSkills : [],
    advantageSaves: Array.isArray(d.advantageSaves) ? d.advantageSaves : [],
    attacks: Array.isArray(d.attacks) ? d.attacks : [],
    spellSlots: d.spellSlots ?? createEmptySpellSlots(),
    equippedGear: normalizeEquippedGear(d.equippedGear),
    equippedGearEffects: normalizeEquippedGearEffects(d.equippedGearEffects),
    gold: Number(d.gold ?? 0),
    silver: Number(d.silver ?? 0),
    copper: Number(d.copper ?? 0),
    notes: String(d.notes ?? ''),
    spellsText: String(d.spellsText ?? ''),
    effectsText: String(d.effectsText ?? ''),
    inventoryText: String(d.inventoryText ?? ''),
    createdAtMs: tsToMs(d.createdAt),
    updatedAtMs: tsToMs(d.updatedAt),
  });
}

function mapItemDoc(
  docSnap: QueryDocumentSnapshot<DocumentData>,
  fallbackUid: string,
  characterId: string
): InventoryItem {
  const d = docSnap.data();
  return {
    id: docSnap.id,
    ownerId: String(d.ownerId ?? fallbackUid),
    characterId: String(d.characterId ?? characterId),
    name: String(d.name ?? 'Item'),
    quantity: Number(d.quantity ?? 1),
    category: ITEM_CATEGORIES.includes(d.category) ? d.category : 'Equipamento',
    damage: String(d.damage ?? ''),
    notes: String(d.notes ?? ''),
    equipped: Boolean(d.equipped),
    createdAtMs: tsToMs(d.createdAt),
    updatedAtMs: tsToMs(d.updatedAt),
  };
}

function mapSpellDoc(
  docSnap: QueryDocumentSnapshot<DocumentData>,
  fallbackUid: string,
  characterId: string
): CharacterSpell {
  const d = docSnap.data();
  return {
    id: docSnap.id,
    ownerId: String(d.ownerId ?? fallbackUid),
    characterId: String(d.characterId ?? characterId),
    name: String(d.name ?? 'Magia'),
    duration: String(d.duration ?? ''),
    range: String(d.range ?? ''),
    element: String(d.element ?? ''),
    effects: String(d.effects ?? ''),
    createdAtMs: tsToMs(d.createdAt),
    updatedAtMs: tsToMs(d.updatedAt),
  };
}

export function useCharacters() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [characters, setCharacters] = useState<Character[]>([]);
  const confirmedCharsRef = useRef<Map<string, { char: Character; confirmedAt: number }>>(
    new Map()
  );
  const [categories, setCategories] = useState<string[]>(() => loadLocalCategories());
  const [hasCloudSettingsDoc, setHasCloudSettingsDoc] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady) return;

    if (!uid) {
      setCategories(loadLocalCategories());
      setHasCloudSettingsDoc(false);
      return;
    }

    let cancelled = false;
    const settingsRef = doc(db, 'userSettings', uid);
    const applySettingsSnap = (exists: boolean, data?: DocumentData) => {
      if (cancelled) return;
      if (exists && data) {
        setHasCloudSettingsDoc(true);
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          const clean = data.categories
            .filter((x: unknown): x is string => typeof x === 'string' && x.trim().length > 0)
            .map((x: string) => x.trim().slice(0, LIMITS.CATEGORY_MAX))
            .slice(0, LIMITS.MAX_CATEGORIES);
          if (clean.length > 0) {
            setCategories(clean);
            return;
          }
        }
      } else {
        setHasCloudSettingsDoc(false);
        setCategories([...DEFAULT_CATEGORIES]);
      }
    };

    const path = `userSettings/${uid}`;
    const unsubscribe = onSnapshot(
      settingsRef,
      (snap) => {
        applySettingsSnap(snap.exists(), snap.data());
      },
      (error) => {
        getDoc(settingsRef)
          .then((snap) => applySettingsSnap(snap.exists(), snap.data()))
          .catch(() => {
            try {
              handleFirestoreError(error, OperationType.GET, path);
            } catch {
              // logged by handleFirestoreError
            }
          });
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [authReady, uid]);

  useEffect(() => {
    if (!authReady) return;

    if (!uid) {
      confirmedCharsRef.current.clear();
      setCharacters(loadLocalCharacters());
      setLoading(false);
      setSyncError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const path = 'characters';
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );

    const mergeWithConfirmed = (incomingList: Character[], fromCache: boolean): Character[] => {
      const now = Date.now();
      const byId = new Map<string, Character>();
      for (const ch of incomingList) {
        byId.set(ch.id, ch);
      }

      for (const [id, entry] of confirmedCharsRef.current.entries()) {
        if (entry.char.ownerId !== uid) {
          confirmedCharsRef.current.delete(id);
          continue;
        }
        if (byId.has(id)) {
          if (!fromCache) {
            confirmedCharsRef.current.delete(id);
          }
        } else if (fromCache || now - entry.confirmedAt < 10000) {
          byId.set(id, entry.char);
        } else {
          confirmedCharsRef.current.delete(id);
        }
      }

      const merged = Array.from(byId.values());
      merged.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
      return merged;
    };

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (cancelled) return;
        const list = snapshot.docs.map((docSnap) => mapCharacterDoc(docSnap, uid));
        setCharacters(mergeWithConfirmed(list, snapshot.metadata.fromCache));
        setLoading(false);
        setSyncError(null);
      },
      (error) => {
        // Fall back to a direct getDocs read if real-time listeners are unavailable
        getDocs(q)
          .then((snap) => {
            if (cancelled) return;
            const list = snap.docs.map((docSnap) => mapCharacterDoc(docSnap, uid));
            setCharacters(mergeWithConfirmed(list, false));
            setLoading(false);
            setSyncError(null);
          })
          .catch(() => {
            if (cancelled) return;
            setLoading(false);
            setSyncError('Não foi possível carregar suas fichas da nuvem.');
            try {
              handleFirestoreError(error, OperationType.LIST, path);
            } catch {
              // logged by handleFirestoreError
            }
          });
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [authReady, uid]);

  const migrateLocalDrafts = useCallback(async (signedUid: string) => {
    const localDrafts = loadLocalCharacters();
    if (localDrafts.length === 0) return;
    try {
      const nowMs = Date.now();
      const migrated: Character[] = [];
      for (const localChar of localDrafts.slice(0, 10)) {
        const newId = generateSafeId('char');
        const clean = sanitizeCharacterFields(localChar);
        await setDoc(doc(db, 'characters', newId), {
          ...clean,
          ownerId: signedUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        migrated.push({
          ...clean,
          id: newId,
          ownerId: signedUid,
          createdAtMs: nowMs,
          updatedAtMs: nowMs,
        });
      }
      saveLocalCharacters([]);
      for (const ch of migrated) {
        confirmedCharsRef.current.set(ch.id, { char: ch, confirmedAt: Date.now() });
      }
      setCharacters((prev) => {
        const ids = new Set(migrated.map((m) => m.id));
        const next = [...migrated, ...prev.filter((c) => !ids.has(c.id))];
        next.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
        return next;
      });
    } catch (err) {
      console.error('Erro ao migrar fichas locais:', err);
    }
  }, []);

  const saveUserProfile = useCallback(
    async (
      signedUser: User,
      provider: 'google' | 'password',
      displayNameOverride?: string
    ) => {
      const profileRef = doc(db, 'users', signedUser.uid);
      const rawName = (
        displayNameOverride ||
        signedUser.displayName ||
        (signedUser.email ? signedUser.email.split('@')[0] : '') ||
        'Jogador'
      )
        .trim()
        .slice(0, 80);
      const displayName = rawName.length >= 1 ? rawName : 'Jogador';
      const email = String(signedUser.email ?? '').trim().slice(0, 160);
      const photoURL = String(signedUser.photoURL ?? '').trim().slice(0, 500);

      try {
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          await setDoc(profileRef, {
            uid: signedUser.uid,
            displayName,
            email,
            photoURL,
            provider,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const existing = snap.data();
          const changed =
            existing.displayName !== displayName ||
            existing.email !== email ||
            existing.photoURL !== photoURL ||
            existing.provider !== provider;
          if (changed) {
            await updateDoc(profileRef, {
              displayName,
              email,
              photoURL,
              provider,
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (err) {
        console.error('Erro ao salvar perfil do usuário:', err);
      }
    },
    []
  );

  const toInternalEmail = (rawUsername: string) => {
    const clean = rawUsername.trim().replace(/^@+/, '').toLowerCase();
    return clean.includes('@') ? clean : `${clean}@erro-critico.app`;
  };

  const mapAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    const msg = err instanceof Error ? err.message : '';

    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request'
    ) {
      return 'Login com Google cancelado. Tente novamente quando quiser entrar.';
    }
    if (code === 'auth/popup-blocked') {
      return 'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente novamente.';
    }
    if (code === 'auth/unauthorized-domain') {
      return 'Adicione este domínio em Firebase Console → Authentication → Settings → Authorized domains para entrar com Google.';
    }
    if (code === 'auth/email-already-in-use' || msg.includes('email-already-in-use')) {
      return 'Este e-mail já está cadastrado. Acesse a aba "Entrar" ou use "Entrar com Google".';
    }
    if (code === 'auth/invalid-email' || msg.includes('invalid-email')) {
      return 'Informe um endereço de e-mail válido.';
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found' ||
      msg.includes('invalid-credential')
    ) {
      return 'E-mail ou senha incorretos.';
    }
    if (code === 'auth/weak-password' || msg.includes('weak-password')) {
      return 'A senha precisa ter pelo menos 6 caracteres.';
    }
    if (
      code === 'auth/operation-not-allowed' ||
      code === 'auth/configuration-not-found' ||
      msg.includes('operation-not-allowed')
    ) {
      return 'O cadastro por e-mail/senha precisa ser ativado no Firebase Console (Authentication → Sign-in method → E-mail/senha). Enquanto isso, use "Entrar com Google".';
    }
    if (code === 'auth/too-many-requests') {
      return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
    }
    return 'Não foi possível concluir a autenticação. Tente novamente.';
  };

  const loginWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      await saveUserProfile(cred.user, 'google');
      await migrateLocalDrafts(cred.user.uid);
      return true;
    } catch (err) {
      setAuthError(mapAuthError(err));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, [migrateLocalDrafts, saveUserProfile]);

  const registerWithUsername = useCallback(
    async (input: { name: string; username: string; password: string }): Promise<boolean> => {
      setAuthBusy(true);
      setAuthError(null);
      try {
        const email = toInternalEmail(input.username);
        const cred = await createUserWithEmailAndPassword(auth, email, input.password);
        const cleanName = input.name.trim().slice(0, 60);
        await updateProfile(cred.user, { displayName: cleanName });
        setUser({ ...cred.user, displayName: cleanName } as User);
        await saveUserProfile(cred.user, 'password', cleanName);
        await migrateLocalDrafts(cred.user.uid);
        return true;
      } catch (err) {
        setAuthError(mapAuthError(err));
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [migrateLocalDrafts, saveUserProfile]
  );

  const loginWithUsername = useCallback(
    async (input: { username: string; password: string }): Promise<boolean> => {
      setAuthBusy(true);
      setAuthError(null);
      try {
        const email = toInternalEmail(input.username);
        const cred = await signInWithEmailAndPassword(auth, email, input.password);
        await saveUserProfile(cred.user, 'password');
        await migrateLocalDrafts(cred.user.uid);
        return true;
      } catch (err) {
        setAuthError(mapAuthError(err));
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [migrateLocalDrafts, saveUserProfile]
  );

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const createCharacter = useCallback(
    async (draft: CharacterDraftInput): Promise<Character> => {
      const clean = sanitizeCharacterFields(draft);
      const id = generateSafeId('char');
      const activeUid = uid ?? auth.currentUser?.uid ?? null;

      if (!activeUid) {
        const now = Date.now();
        const created: Character = {
          ...clean,
          id,
          ownerId: 'local',
          createdAtMs: now,
          updatedAtMs: now,
        };
        setCharacters((prev) => {
          const next = [created, ...prev];
          saveLocalCharacters(next);
          return next;
        });
        return created;
      }

      const path = `characters/${id}`;
      try {
        await setDoc(doc(db, 'characters', id), {
          ...clean,
          ownerId: activeUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }

      const nowMs = Date.now();
      const created: Character = {
        ...clean,
        id,
        ownerId: activeUid,
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      };
      confirmedCharsRef.current.set(id, { char: created, confirmedAt: nowMs });
      setCharacters((prev) => [created, ...prev.filter((c) => c.id !== id)]);
      setSyncError(null);
      return created;
    },
    [uid]
  );

  const updateCharacterFields = useCallback(
    async (
      characterId: string,
      patch: Partial<CharacterDraftInput>
    ): Promise<void> => {
      const activeUid = uid ?? auth.currentUser?.uid ?? null;
      if (!activeUid) {
        setCharacters((prev) => {
          const next = prev.map((c) => {
            if (c.id !== characterId) return c;
            const merged = sanitizeCharacterFields({ ...c, ...patch });
            return { ...c, ...merged, updatedAtMs: Date.now() };
          });
          next.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
          saveLocalCharacters(next);
          return next;
        });
        return;
      }

      const existingChar = characters.find((c) => c.id === characterId);
      if (!existingChar) return;
      const sanitizedFull = sanitizeCharacterFields({ ...existingChar, ...patch });

      // Only send keys present in patch (+ updatedAt) so action-based Firestore rules pass cleanly
      const payload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      (Object.keys(patch) as (keyof CharacterDraftInput)[]).forEach((key) => {
        payload[key] = sanitizedFull[key];
      });

      const path = `characters/${characterId}`;
      try {
        await updateDoc(doc(db, 'characters', characterId), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }

      const nowMs = Date.now();
      const updatedChar: Character = {
        ...existingChar,
        ...sanitizedFull,
        updatedAtMs: nowMs,
      };
      confirmedCharsRef.current.set(characterId, { char: updatedChar, confirmedAt: nowMs });
      setCharacters((prev) => {
        const next = prev.map((c) => (c.id === characterId ? updatedChar : c));
        next.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
        return next;
      });
    },
    [uid, characters]
  );

  const deleteCharacter = useCallback(
    async (characterId: string): Promise<void> => {
      const activeUid = uid ?? auth.currentUser?.uid ?? null;
      if (!activeUid) {
        setCharacters((prev) => {
          const next = prev.filter((c) => c.id !== characterId);
          saveLocalCharacters(next);
          return next;
        });
        const itemsMap = loadLocalItemsMap();
        delete itemsMap[characterId];
        saveLocalItemsMap(itemsMap);
        const spellsMap = loadLocalSpellsMap();
        delete spellsMap[characterId];
        saveLocalSpellsMap(spellsMap);
        return;
      }

      const path = `characters/${characterId}`;
      try {
        await deleteDoc(doc(db, 'characters', characterId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }

      confirmedCharsRef.current.delete(characterId);
      setCharacters((prev) => prev.filter((c) => c.id !== characterId));
    },
    [uid]
  );

  const loadSampleCharacters = useCallback(async () => {
    const samples = getSampleCharacters();
    const activeUid = uid ?? auth.currentUser?.uid ?? null;
    if (!activeUid) {
      const now = Date.now();
      const created: Character[] = samples.map((s, idx) => ({
        ...sanitizeCharacterFields(s),
        id: generateSafeId(`sample_${idx}`),
        ownerId: 'local',
        createdAtMs: now - idx * 1000,
        updatedAtMs: now - idx * 1000,
      }));
      setCharacters((prev) => {
        const next = [...created, ...prev];
        saveLocalCharacters(next);
        return next;
      });
      return;
    }

    const nowMs = Date.now();
    const createdList: Character[] = [];
    try {
      for (let idx = 0; idx < samples.length; idx++) {
        const id = generateSafeId('char');
        const clean = sanitizeCharacterFields(samples[idx]);
        await setDoc(doc(db, 'characters', id), {
          ...clean,
          ownerId: activeUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        createdList.push({
          ...clean,
          id,
          ownerId: activeUid,
          createdAtMs: nowMs - idx * 1000,
          updatedAtMs: nowMs - idx * 1000,
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'characters');
    }

    for (const ch of createdList) {
      confirmedCharsRef.current.set(ch.id, { char: ch, confirmedAt: Date.now() });
    }
    setCharacters((prev) => {
      const ids = new Set(createdList.map((c) => c.id));
      return [...createdList, ...prev.filter((c) => !ids.has(c.id))];
    });
    setSyncError(null);
  }, [uid]);

  const persistCategories = useCallback(
    async (
      nextCategories: string[],
      reassign?: { from: string; to: string }
    ): Promise<void> => {
      const cleanList = nextCategories
        .map((c) => c.trim().slice(0, LIMITS.CATEGORY_MAX))
        .filter(Boolean)
        .slice(0, LIMITS.MAX_CATEGORIES);

      if (cleanList.length === 0) return;

      const activeUid = uid ?? auth.currentUser?.uid ?? null;
      if (!activeUid) {
        setCategories(cleanList);
        saveLocalCategories(cleanList);
        if (reassign && reassign.from !== reassign.to) {
          setCharacters((prev) => {
            const next = prev.map((c) =>
              c.system === reassign.from
                ? { ...c, system: reassign.to, updatedAtMs: Date.now() }
                : c
            );
            saveLocalCharacters(next);
            return next;
          });
        }
        return;
      }

      const settingsPath = `userSettings/${activeUid}`;
      try {
        if (hasCloudSettingsDoc) {
          await updateDoc(doc(db, 'userSettings', activeUid), {
            categories: cleanList,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'userSettings', activeUid), {
            ownerId: activeUid,
            categories: cleanList,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (reassign && reassign.from !== reassign.to) {
          const affected = characters.filter((c) => c.system === reassign.from);
          await Promise.all(
            affected.map((ch) =>
              updateDoc(doc(db, 'characters', ch.id), {
                system: reassign.to,
                updatedAt: serverTimestamp(),
              })
            )
          );
        }
      } catch (error) {
        handleFirestoreError(
          error,
          hasCloudSettingsDoc ? OperationType.UPDATE : OperationType.CREATE,
          settingsPath
        );
      }

      setHasCloudSettingsDoc(true);
      setCategories(cleanList);
      if (reassign && reassign.from !== reassign.to) {
        setCharacters((prev) =>
          prev.map((c) =>
            c.system === reassign.from
              ? { ...c, system: reassign.to, updatedAtMs: Date.now() }
              : c
          )
        );
      }
    },
    [uid, hasCloudSettingsDoc, characters]
  );

  const addCategory = useCallback(
    async (rawName: string): Promise<string | null> => {
      const name = rawName.trim().slice(0, LIMITS.CATEGORY_MAX);
      if (!name) return 'Informe um nome para a categoria.';
      if (categories.length >= LIMITS.MAX_CATEGORIES) {
        return `Limite máximo de ${LIMITS.MAX_CATEGORIES} categorias atingido.`;
      }
      if (categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
        return 'Já existe uma categoria com esse nome.';
      }
      await persistCategories([...categories, name]);
      return null;
    },
    [categories, persistCategories]
  );

  const renameCategory = useCallback(
    async (oldName: string, rawNewName: string): Promise<string | null> => {
      const newName = rawNewName.trim().slice(0, LIMITS.CATEGORY_MAX);
      if (!newName) return 'Informe um nome válido.';
      if (
        oldName.toLowerCase() !== newName.toLowerCase() &&
        categories.some((c) => c.toLowerCase() === newName.toLowerCase())
      ) {
        return 'Já existe outra categoria com esse nome.';
      }
      const next = categories.map((c) => (c === oldName ? newName : c));
      await persistCategories(next, { from: oldName, to: newName });
      return null;
    },
    [categories, persistCategories]
  );

  const deleteCategory = useCallback(
    async (targetName: string): Promise<string | null> => {
      if (categories.length <= 1) {
        return 'Mantenha pelo menos uma categoria cadastrada.';
      }
      const next = categories.filter((c) => c !== targetName);
      const fallback = next[0] ?? 'Outros';
      await persistCategories(next, { from: targetName, to: fallback });
      return null;
    },
    [categories, persistCategories]
  );

  return {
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
  };
}

export function useCharacterItems(characterId: string, uid: string | null) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!characterId) {
      setItems([]);
      setLoading(false);
      return;
    }

    const activeUid = uid ?? auth.currentUser?.uid ?? null;
    if (!activeUid) {
      const map = loadLocalItemsMap();
      const localList = (map[characterId] ?? []).map((it) => ({
        ...it,
        damage: String(it.damage ?? ''),
      }));
      setItems(localList);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const path = `characters/${characterId}/items`;
    const q = query(
      collection(db, 'characters', characterId, 'items'),
      where('ownerId', '==', activeUid),
      limit(100)
    );

    const sortItems = (list: InventoryItem[]) =>
      list.sort(
        (a, b) => Number(b.equipped) - Number(a.equipped) || a.name.localeCompare(b.name)
      );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (cancelled) return;
        const list = sortItems(
          snapshot.docs.map((docSnap) => mapItemDoc(docSnap, activeUid, characterId))
        );
        setItems(list);
        setLoading(false);
      },
      (error) => {
        getDocs(q)
          .then((snap) => {
            if (cancelled) return;
            const list = sortItems(
              snap.docs.map((docSnap) => mapItemDoc(docSnap, activeUid, characterId))
            );
            setItems(list);
            setLoading(false);
          })
          .catch(() => {
            if (cancelled) return;
            setLoading(false);
            try {
              handleFirestoreError(error, OperationType.LIST, path);
            } catch {
              // logged by handleFirestoreError
            }
          });
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [characterId, uid]);

  const addItem = useCallback(
    async (input: {
      name: string;
      quantity: number;
      category: ItemCategory;
      damage?: string;
      notes: string;
      equipped: boolean;
    }) => {
      const id = generateSafeId('item');
      const cleanName = input.name.trim().slice(0, LIMITS.NAME_MAX) || 'Item';
      const cleanQty = clampInt(input.quantity, 1, 9999);
      const cleanCat: ItemCategory = ITEM_CATEGORIES.includes(input.category)
        ? input.category
        : 'Equipamento';
      const cleanDamage =
        cleanCat === 'Arma'
          ? (input.damage ?? '').trim().slice(0, LIMITS.ATTACK_DAMAGE_MAX)
          : '';
      const cleanNotes = input.notes.trim().slice(0, LIMITS.ITEM_NOTES_MAX);
      const activeUid = uid ?? auth.currentUser?.uid ?? null;

      if (!activeUid) {
        const now = Date.now();
        const created: InventoryItem = {
          id,
          ownerId: 'local',
          characterId,
          name: cleanName,
          quantity: cleanQty,
          category: cleanCat,
          damage: cleanDamage,
          notes: cleanNotes,
          equipped: Boolean(input.equipped),
          createdAtMs: now,
          updatedAtMs: now,
        };
        setItems((prev) => {
          const next = [created, ...prev];
          const map = loadLocalItemsMap();
          map[characterId] = next;
          saveLocalItemsMap(map);
          return next;
        });
        return;
      }

      const path = `characters/${characterId}/items/${id}`;
      try {
        await setDoc(doc(db, 'characters', characterId, 'items', id), {
          ownerId: activeUid,
          characterId,
          name: cleanName,
          quantity: cleanQty,
          category: cleanCat,
          damage: cleanDamage,
          notes: cleanNotes,
          equipped: Boolean(input.equipped),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }

      const nowMs = Date.now();
      const created: InventoryItem = {
        id,
        ownerId: activeUid,
        characterId,
        name: cleanName,
        quantity: cleanQty,
        category: cleanCat,
        damage: cleanDamage,
        notes: cleanNotes,
        equipped: Boolean(input.equipped),
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      };
      setItems((prev) =>
        [created, ...prev.filter((it) => it.id !== id)].sort(
          (a, b) => Number(b.equipped) - Number(a.equipped) || a.name.localeCompare(b.name)
        )
      );
    },
    [characterId, uid]
  );

  const updateItemQuick = useCallback(
    async (itemId: string, patch: { quantity?: number; equipped?: boolean }) => {
      const safePatch: Record<string, unknown> = {};
      if (patch.quantity !== undefined) {
        safePatch.quantity = clampInt(patch.quantity, 1, 9999);
      }
      if (patch.equipped !== undefined) {
        safePatch.equipped = Boolean(patch.equipped);
      }

      const activeUid = uid ?? auth.currentUser?.uid ?? null;
      if (!activeUid) {
        setItems((prev) => {
          const next = prev.map((it) =>
            it.id === itemId ? { ...it, ...safePatch, updatedAtMs: Date.now() } : it
          );
          const map = loadLocalItemsMap();
          map[characterId] = next;
          saveLocalItemsMap(map);
          return next;
        });
        return;
      }

      const path = `characters/${characterId}/items/${itemId}`;
      try {
        await updateDoc(doc(db, 'characters', characterId, 'items', itemId), {
          ...safePatch,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }

      setItems((prev) =>
        prev
          .map((it) =>
            it.id === itemId ? { ...it, ...safePatch, updatedAtMs: Date.now() } : it
          )
          .sort(
            (a, b) => Number(b.equipped) - Number(a.equipped) || a.name.localeCompare(b.name)
          )
      );
    },
    [characterId, uid]
  );

  const updateItemDetails = useCallback(
    async (
      itemId: string,
      input: {
        name: string;
        quantity: number;
        category: ItemCategory;
        damage: string;
        notes: string;
        equipped: boolean;
      }
    ) => {
      const cleanName = input.name.trim().slice(0, LIMITS.NAME_MAX) || 'Item';
      const cleanQty = clampInt(input.quantity, 1, 9999);
      const cleanCat: ItemCategory = ITEM_CATEGORIES.includes(input.category)
        ? input.category
        : 'Equipamento';
      const cleanDamage =
        cleanCat === 'Arma'
          ? input.damage.trim().slice(0, LIMITS.ATTACK_DAMAGE_MAX)
          : '';
      const cleanNotes = input.notes.trim().slice(0, LIMITS.ITEM_NOTES_MAX);

      const safePatch = {
        name: cleanName,
        quantity: cleanQty,
        category: cleanCat,
        damage: cleanDamage,
        notes: cleanNotes,
        equipped: Boolean(input.equipped),
      };

      const activeUid = uid ?? auth.currentUser?.uid ?? null;
      if (!activeUid) {
        setItems((prev) => {
          const next = prev.map((it) =>
            it.id === itemId ? { ...it, ...safePatch, updatedAtMs: Date.now() } : it
          );
          const map = loadLocalItemsMap();
          map[characterId] = next;
          saveLocalItemsMap(map);
          return next;
        });
        return;
      }

      const path = `characters/${characterId}/items/${itemId}`;
      try {
        await updateDoc(doc(db, 'characters', characterId, 'items', itemId), {
          ...safePatch,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }

      setItems((prev) =>
        prev
          .map((it) =>
            it.id === itemId ? { ...it, ...safePatch, updatedAtMs: Date.now() } : it
          )
          .sort(
            (a, b) => Number(b.equipped) - Number(a.equipped) || a.name.localeCompare(b.name)
          )
      );
    },
    [characterId, uid]
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      const activeUid = uid ?? auth.currentUser?.uid ?? null;
      if (!activeUid) {
        setItems((prev) => {
          const next = prev.filter((it) => it.id !== itemId);
          const map = loadLocalItemsMap();
          map[characterId] = next;
          saveLocalItemsMap(map);
          return next;
        });
        return;
      }

      const path = `characters/${characterId}/items/${itemId}`;
      try {
        await deleteDoc(doc(db, 'characters', characterId, 'items', itemId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }

      setItems((prev) => prev.filter((it) => it.id !== itemId));
    },
    [characterId, uid]
  );

  return { items, loading, addItem, updateItemQuick, updateItemDetails, removeItem };
}

export function useCharacterSpells(characterId: string, uid: string | null) {
  const [spells, setSpells] = useState<CharacterSpell[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!characterId) {
      setSpells([]);
      setLoading(false);
      return;
    }

    const activeUid = uid ?? auth.currentUser?.uid ?? null;
    if (!activeUid) {
      const map = loadLocalSpellsMap();
      setSpells(map[characterId] ?? []);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const path = `characters/${characterId}/spells`;
    const q = query(
      collection(db, 'characters', characterId, 'spells'),
      where('ownerId', '==', activeUid),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (cancelled) return;
        const list = snapshot.docs
          .map((docSnap) => mapSpellDoc(docSnap, activeUid, characterId))
          .sort((a, b) => a.name.localeCompare(b.name));
        setSpells(list);
        setLoading(false);
      },
      (error) => {
        getDocs(q)
          .then((snap) => {
            if (cancelled) return;
            const list = snap.docs
              .map((docSnap) => mapSpellDoc(docSnap, activeUid, characterId))
              .sort((a, b) => a.name.localeCompare(b.name));
            setSpells(list);
            setLoading(false);
          })
          .catch(() => {
            if (cancelled) return;
            setLoading(false);
            try {
              handleFirestoreError(error, OperationType.LIST, path);
            } catch {
              // logged by handleFirestoreError
            }
          });
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [characterId, uid]);

  const addSpell = useCallback(
    async (input: {
      name: string;
      duration: string;
      range: string;
      element: string;
      effects: string;
    }) => {
      const id = generateSafeId('spell');
      const cleanName = input.name.trim().slice(0, LIMITS.NAME_MAX) || 'Magia';
      const cleanDuration = input.duration.trim().slice(0, LIMITS.SPELL_DURATION_MAX);
      const cleanRange = input.range.trim().slice(0, LIMITS.SPELL_RANGE_MAX);
      const cleanElement = input.element.trim().slice(0, LIMITS.SPELL_ELEMENT_MAX);
      const cleanEffects = input.effects.trim().slice(0, LIMITS.SPELL_EFFECTS_MAX);
      const activeUid = uid ?? auth.currentUser?.uid ?? null;

      if (!activeUid) {
        const now = Date.now();
        const created: CharacterSpell = {
          id,
          ownerId: 'local',
          characterId,
          name: cleanName,
          duration: cleanDuration,
          range: cleanRange,
          element: cleanElement,
          effects: cleanEffects,
          createdAtMs: now,
          updatedAtMs: now,
        };
        setSpells((prev) => {
          const next = [...prev, created].sort((a, b) => a.name.localeCompare(b.name));
          const map = loadLocalSpellsMap();
          map[characterId] = next;
          saveLocalSpellsMap(map);
          return next;
        });
        return;
      }

      const path = `characters/${characterId}/spells/${id}`;
      try {
        await setDoc(doc(db, 'characters', characterId, 'spells', id), {
          ownerId: activeUid,
          characterId,
          name: cleanName,
          duration: cleanDuration,
          range: cleanRange,
          element: cleanElement,
          effects: cleanEffects,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }

      const nowMs = Date.now();
      const created: CharacterSpell = {
        id,
        ownerId: activeUid,
        characterId,
        name: cleanName,
        duration: cleanDuration,
        range: cleanRange,
        element: cleanElement,
        effects: cleanEffects,
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      };
      setSpells((prev) =>
        [...prev.filter((sp) => sp.id !== id), created].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );
    },
    [characterId, uid]
  );

  const updateSpell = useCallback(
    async (
      spellId: string,
      input: {
        name: string;
        duration: string;
        range: string;
        element: string;
        effects: string;
      }
    ) => {
      const safePatch = {
        name: input.name.trim().slice(0, LIMITS.NAME_MAX) || 'Magia',
        duration: input.duration.trim().slice(0, LIMITS.SPELL_DURATION_MAX),
        range: input.range.trim().slice(0, LIMITS.SPELL_RANGE_MAX),
        element: input.element.trim().slice(0, LIMITS.SPELL_ELEMENT_MAX),
        effects: input.effects.trim().slice(0, LIMITS.SPELL_EFFECTS_MAX),
      };

      const activeUid = uid ?? auth.currentUser?.uid ?? null;
      if (!activeUid) {
        setSpells((prev) => {
          const next = prev
            .map((sp) =>
              sp.id === spellId ? { ...sp, ...safePatch, updatedAtMs: Date.now() } : sp
            )
            .sort((a, b) => a.name.localeCompare(b.name));
          const map = loadLocalSpellsMap();
          map[characterId] = next;
          saveLocalSpellsMap(map);
          return next;
        });
        return;
      }

      const path = `characters/${characterId}/spells/${spellId}`;
      try {
        await updateDoc(doc(db, 'characters', characterId, 'spells', spellId), {
          ...safePatch,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }

      setSpells((prev) =>
        prev
          .map((sp) =>
            sp.id === spellId ? { ...sp, ...safePatch, updatedAtMs: Date.now() } : sp
          )
          .sort((a, b) => a.name.localeCompare(b.name))
      );
    },
    [characterId, uid]
  );

  const removeSpell = useCallback(
    async (spellId: string) => {
      const activeUid = uid ?? auth.currentUser?.uid ?? null;
      if (!activeUid) {
        setSpells((prev) => {
          const next = prev.filter((sp) => sp.id !== spellId);
          const map = loadLocalSpellsMap();
          map[characterId] = next;
          saveLocalSpellsMap(map);
          return next;
        });
        return;
      }

      const path = `characters/${characterId}/spells/${spellId}`;
      try {
        await deleteDoc(doc(db, 'characters', characterId, 'spells', spellId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }

      setSpells((prev) => prev.filter((sp) => sp.id !== spellId));
    },
    [characterId, uid]
  );

  return { spells, loading, addSpell, updateSpell, removeSpell };
}
