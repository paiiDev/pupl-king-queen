export type VoterCodeFilter = "all" | "used" | "unused";

export interface VoterCodeInput {
  id: number;
  code: string;
  isUsedForKing: boolean;
  isUsedForPrince: boolean;
  isUsedForMrPopular: boolean;
  isUsedForQueen: boolean;
  isUsedForPrincess: boolean;
  isUsedForMsPopular: boolean;
  isUsed?: boolean;
}

export interface VoterCodeRecord extends VoterCodeInput {
  isUsed: boolean;
}

const STORAGE_KEYS = {
  codes: "pupl_voter_codes_v1",
  deletedIds: "pupl_voter_codes_deleted_ids_v1",
} as const;

export function computeVoterCodeUsed(code: VoterCodeInput): boolean {
  if (typeof code.isUsed === "boolean") {
    return (
      code.isUsed ||
      code.isUsedForKing ||
      code.isUsedForPrince ||
      code.isUsedForMrPopular ||
      code.isUsedForQueen ||
      code.isUsedForPrincess ||
      code.isUsedForMsPopular
    );
  }
  return (
    code.isUsedForKing ||
    code.isUsedForPrince ||
    code.isUsedForMrPopular ||
    code.isUsedForQueen ||
    code.isUsedForPrincess ||
    code.isUsedForMsPopular
  );
}

export function normalizeVoterCode(code: VoterCodeInput): VoterCodeRecord {
  return {
    ...code,
    isUsed: computeVoterCodeUsed(code),
  };
}

function readStoredCodes(): VoterCodeRecord[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.codes);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.map(normalizeVoterCode);
  } catch {
    return null;
  }
}

function writeStoredCodes(codes: VoterCodeRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.codes, JSON.stringify(codes));
  } catch {
    // Ignore storage quota/availability errors in non-browser contexts
  }
}

function readDeletedIds(): Set<number> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.deletedIds);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is number => typeof id === "number"));
  } catch {
    return new Set();
  }
}

function writeDeletedIds(ids: Set<number>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEYS.deletedIds,
      JSON.stringify(Array.from(ids))
    );
  } catch {
    // Ignore storage quota/availability errors
  }
}

const VOTER_CODES_EVENT = "pupl-voter-codes-changed";

function notifyVoterCodesChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(VOTER_CODES_EVENT));
}

export function subscribeToVoterCodes(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(VOTER_CODES_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(VOTER_CODES_EVENT, onStoreChange);
  };
}

export function getDeletedVoterCodeIdsSnapshot(): string {
  if (typeof window === "undefined") return "[]";
  try {
    return window.localStorage.getItem(STORAGE_KEYS.deletedIds) ?? "[]";
  } catch {
    return "[]";
  }
}

export function getServerDeletedVoterCodeIdsSnapshot(): string {
  return "[]";
}

function parseDeletedIds(raw: string): Set<number> {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is number => typeof id === "number"));
  } catch {
    return new Set();
  }
}

/**
 * Returns normalized voter codes filtered against locally deleted IDs.
 * Swap this implementation with a Supabase query when migrating to Supabase.
 */
export function getVoterCodes(
  seedCodes: VoterCodeInput[],
  deletedIdsSnapshot?: string
): VoterCodeRecord[] {
  const deletedIds =
    deletedIdsSnapshot !== undefined
      ? parseDeletedIds(deletedIdsSnapshot)
      : readDeletedIds();

  return seedCodes
    .map(normalizeVoterCode)
    .filter((item) => !deletedIds.has(item.id));
}

/**
 * Loads voter codes from localStorage, seeding or merging with incoming codes
 * while respecting previously deleted unused code IDs.
 * Swap this implementation with a Supabase query when migrating to Supabase.
 */
export function syncVoterCodes(seedCodes: VoterCodeInput[]): VoterCodeRecord[] {
  const normalizedSeed = seedCodes.map(normalizeVoterCode);
  const stored = readStoredCodes();

  if (!stored) {
    writeStoredCodes(normalizedSeed);
    return normalizedSeed;
  }

  const deletedIds = readDeletedIds();
  const seedById = new Map(normalizedSeed.map((item) => [item.id, item]));
  const mergedMap = new Map<number, VoterCodeRecord>();

  for (const existing of stored) {
    if (deletedIds.has(existing.id)) continue;
    const fresh = seedById.get(existing.id);
    mergedMap.set(existing.id, fresh ?? existing);
  }

  for (const seedItem of normalizedSeed) {
    if (deletedIds.has(seedItem.id)) continue;
    if (!mergedMap.has(seedItem.id)) {
      mergedMap.set(seedItem.id, seedItem);
    }
  }

  const merged = Array.from(mergedMap.values()).sort((a, b) => b.id - a.id);
  writeStoredCodes(merged);
  return merged;
}

export function filterVoterCodes(
  codes: VoterCodeRecord[],
  filter: VoterCodeFilter
): VoterCodeRecord[] {
  if (filter === "used") return codes.filter((c) => c.isUsed);
  if (filter === "unused") return codes.filter((c) => !c.isUsed);
  return codes;
}

/**
 * Deletes all voter codes where `isUsed === false` while strictly keeping
 * all used codes intact.
 * Swap with `supabase.from("voter_codes").delete().eq("is_used", false)` later.
 */
export function deleteUnusedVoterCodes(
  currentCodes?: VoterCodeRecord[]
): { codes: VoterCodeRecord[]; deletedCount: number } {
  const source = (currentCodes ?? readStoredCodes() ?? []).map(normalizeVoterCode);
  const keptUsedCodes = source.filter((c) => c.isUsed === true);
  const removedUnusedCodes = source.filter((c) => c.isUsed === false);

  if (removedUnusedCodes.length > 0) {
    const deletedIds = readDeletedIds();
    for (const item of removedUnusedCodes) {
      deletedIds.add(item.id);
    }
    writeDeletedIds(deletedIds);
    writeStoredCodes(keptUsedCodes);
    notifyVoterCodesChanged();
  }

  return {
    codes: keptUsedCodes,
    deletedCount: removedUnusedCodes.length,
  };
}

/**
 * Deletes a single voter code by ID only if `isUsed === false`.
 * Swap with `supabase.from("voter_codes").delete().eq("id", id).eq("is_used", false)` later.
 */
export function deleteVoterCodeById(
  id: number,
  currentCodes?: VoterCodeRecord[]
): { codes: VoterCodeRecord[]; deleted: boolean } {
  const source = (currentCodes ?? readStoredCodes() ?? []).map(normalizeVoterCode);
  const target = source.find((c) => c.id === id);

  if (!target || target.isUsed !== false) {
    return { codes: source, deleted: false };
  }

  const nextCodes = source.filter((c) => c.id !== id);
  const deletedIds = readDeletedIds();
  deletedIds.add(id);
  writeDeletedIds(deletedIds);
  writeStoredCodes(nextCodes);
  notifyVoterCodesChanged();

  return {
    codes: nextCodes,
    deleted: true,
  };
}
