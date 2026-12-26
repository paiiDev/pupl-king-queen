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

export function filterVoterCodes(
  codes: VoterCodeRecord[],
  filter: VoterCodeFilter
): VoterCodeRecord[] {
  if (filter === "used") return codes.filter((c) => c.isUsed);
  if (filter === "unused") return codes.filter((c) => !c.isUsed);
  return codes;
}

/**
 * Deletes all voter codes in Supabase where `is_used = false`
 * while strictly keeping all used codes intact.
 */
export async function deleteUnusedVoterCodes(): Promise<{
  deletedCount: number;
  error?: string;
}> {
  const res = await fetch("/api/admin/codes?unusedOnly=true", {
    method: "DELETE",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      deletedCount: 0,
      error: data.error || "Failed to delete unused voter codes.",
    };
  }
  return { deletedCount: Number(data.deletedCount ?? 0) };
}

/**
 * Deletes a single unused voter code by ID in Supabase (`is_used = false`).
 */
export async function deleteVoterCodeById(
  id: number
): Promise<{ deleted: boolean; error?: string }> {
  const res = await fetch(`/api/admin/codes?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      deleted: false,
      error: data.error || "Failed to delete voter code.",
    };
  }
  return { deleted: Boolean(data.deleted) };
}
