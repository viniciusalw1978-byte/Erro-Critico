/**
 * Phase 0 Payload-First Security TDD Spec for Grimório Firestore Rules.
 * Verifies all "Dirty Dozen" payloads against the Eight Pillars of Hardened Rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const VALID_CHARACTER_BASE = {
  ownerId: 'user_alice',
  name: 'Lyra Valen',
  system: 'D&D 5e',
  race: 'Elfa',
  charClass: 'Maga',
  level: 5,
  portraitId: 'mage',
  hpCurrent: 32,
  hpMax: 32,
  hpTemp: 0,
  mpCurrent: 10,
  mpMax: 10,
  ac: 14,
  speed: '9m',
  initiativeBonus: 0,
  attributes: { str: 8, dex: 14, con: 12, int: 18, wis: 13, cha: 10 },
  proficientSkills: ['arcanismo', 'historia', 'investigacao'],
  proficientSaves: ['int', 'wis'],
  attacks: [
    { id: 'atk_1', name: 'Raio de Fogo', bonus: 7, damage: '2d10', damageType: 'Fogo' },
  ],
  spellSlots: {
    l1: { max: 4, used: 0 },
    l2: { max: 3, used: 0 },
    l3: { max: 2, used: 0 },
    l4: { max: 0, used: 0 },
    l5: { max: 0, used: 0 },
  },
  gold: 45,
  silver: 12,
  copper: 0,
  notes: 'Estudiosa da torre de prata.',
};

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated create',
    operation: 'create',
    path: '/characters/char_1',
    auth: null,
    payload: VALID_CHARACTER_BASE,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email create',
    operation: 'create',
    path: '/characters/char_1',
    auth: { uid: 'user_alice', email_verified: false },
    payload: VALID_CHARACTER_BASE,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity spoofing ownerId on create',
    operation: 'create',
    path: '/characters/char_1',
    auth: { uid: 'user_bob', email_verified: true },
    payload: { ...VALID_CHARACTER_BASE, ownerId: 'user_alice' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-tenant read of another user character',
    operation: 'get',
    path: '/characters/char_alice',
    auth: { uid: 'user_bob', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection on create',
    operation: 'create',
    path: '/characters/char_1',
    auth: { uid: 'user_alice', email_verified: true },
    payload: { ...VALID_CHARACTER_BASE, isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow field injection on update',
    operation: 'update',
    path: '/characters/char_alice',
    auth: { uid: 'user_alice', email_verified: true },
    payload: { godMode: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable ownerId mutation',
    operation: 'update',
    path: '/characters/char_alice',
    auth: { uid: 'user_alice', email_verified: true },
    payload: { ownerId: 'user_bob' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable createdAt mutation',
    operation: 'update',
    path: '/characters/char_alice',
    auth: { uid: 'user_alice', email_verified: true },
    payload: { createdAt: new Date(0) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Forged client timestamp',
    operation: 'create',
    path: '/characters/char_1',
    auth: { uid: 'user_alice', email_verified: true },
    payload: { ...VALID_CHARACTER_BASE, createdAt: '2020-01-01T00:00:00Z', updatedAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'ID poisoning with invalid characters',
    operation: 'create',
    path: '/characters/evil$id..hack',
    auth: { uid: 'user_alice', email_verified: true },
    payload: VALID_CHARACTER_BASE,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value poisoning oversized notes and invalid level',
    operation: 'update',
    path: '/characters/char_alice',
    auth: { uid: 'user_alice', email_verified: true },
    payload: { level: 999, notes: 'x'.repeat(10000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphaned or cross-owner subcollection item create',
    operation: 'create',
    path: '/characters/char_alice/items/item_1',
    auth: { uid: 'user_bob', email_verified: true },
    payload: {
      ownerId: 'user_bob',
      characterId: 'char_alice',
      name: 'Adaga',
      quantity: 1,
      category: 'Arma',
      notes: '',
      equipped: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Cross-owner PII get on /users/{userId}',
    operation: 'get',
    path: '/users/user_alice',
    auth: { uid: 'user_bob', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 14,
    name: 'Ghost role field injection on /users/{userId} create',
    operation: 'create',
    path: '/users/user_bob',
    auth: { uid: 'user_bob', email_verified: true },
    payload: {
      uid: 'user_bob',
      displayName: 'Bob',
      email: 'bob@example.com',
      photoURL: '',
      provider: 'google',
      role: 'admin',
    },
    expected: 'PERMISSION_DENIED',
  },
];
