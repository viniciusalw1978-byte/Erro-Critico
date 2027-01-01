# Security Specification — Erro-Critico (Fichas de RPG)

## 1. Data Invariants & Relationship Mapping
- **Master Source of Truth**: `/characters/{characterId}` is owned strictly by `ownerId == request.auth.uid`.
- **Verified Identity**: All writes require `request.auth != null` and either `request.auth.token.email_verified == true` or Firebase `password` provider authentication.
- **Subcollection Master Gate**: `/characters/{characterId}/items/{itemId}` can only be read or mutated if the parent `/characters/{characterId}` document exists and its `ownerId == request.auth.uid`.
- **No PII in Firestore**: No emails, phone numbers, or addresses are persisted in Firestore documents.
- **Temporal Integrity**: `createdAt` must equal `request.time` on creation and remain immutable forever; `updatedAt` must equal `request.time` on creation and every update.
- **Bounded Collections & Strings**: Every string has an explicit `.size()` ceiling; arrays (`proficientSkills <= 25`, `proficientSaves <= 6`, `attacks <= 20`) are strictly bounded and type-checked.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Reading or creating `/characters/char_1` with `auth == null`.
2. **Unverified Email Write**: Creating `/characters/char_1` with `email_verified: false`.
3. **Identity Spoofing on Create**: User `uid_a` creates `/characters/char_1` with `ownerId: "uid_b"`.
4. **Cross-Tenant List Scraping**: User `uid_b` queries `/characters` without scoping to `ownerId == uid_b` (or targeting `uid_a`'s docs).
5. **Shadow / Ghost Field Injection on Create**: Creating `/characters/char_1` with extra key `isAdmin: true`.
6. **Shadow / Ghost Field Injection on Update**: Updating `/characters/char_1` with extra key `godMode: true`.
7. **Immutable Field Hijack (`ownerId`)**: Updating `ownerId` from `uid_a` to `uid_b`.
8. **Immutable Field Hijack (`createdAt`)**: Updating `createdAt` to a new timestamp.
9. **Client Timestamp Forgery**: Creating or updating with a client-fabricated timestamp instead of `request.time`.
10. **ID Poisoning**: Creating `/characters/../../../evil$id` or a >128 char document ID.
11. **Value Poisoning / Resource Exhaustion**: Updating `notes` with a 50,000-character string or `level: 999` or `attacks` list > 20 items.
12. **Orphaned / Cross-Owner Subcollection Write**: User `uid_b` creating `/characters/{uid_a_char}/items/item_1`, or `uid_a` creating an item whose `characterId` does not match the path variable or whose parent character does not exist.
