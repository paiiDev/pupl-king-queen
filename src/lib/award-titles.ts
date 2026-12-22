export const MALE_TITLES = ["King", "Prince", "Mr. Popular"] as const;
export const FEMALE_TITLES = ["Queen", "Princess", "Ms. Popular"] as const;
export const ALL_TITLES = [...MALE_TITLES, ...FEMALE_TITLES] as const;

export type MaleTitle = (typeof MALE_TITLES)[number];
export type FemaleTitle = (typeof FEMALE_TITLES)[number];
export type AwardTitle = (typeof ALL_TITLES)[number];

export type Division = "Male" | "Female";

export const TITLE_TO_USED_FIELD: Record<
  AwardTitle,
  | "isUsedForKing"
  | "isUsedForPrince"
  | "isUsedForMrPopular"
  | "isUsedForQueen"
  | "isUsedForPrincess"
  | "isUsedForMsPopular"
> = {
  King: "isUsedForKing",
  Prince: "isUsedForPrince",
  "Mr. Popular": "isUsedForMrPopular",
  Queen: "isUsedForQueen",
  Princess: "isUsedForPrincess",
  "Ms. Popular": "isUsedForMsPopular",
};

export function getTitlesForDivision(division: string): readonly AwardTitle[] {
  if (division === "Male") return MALE_TITLES;
  if (division === "Female") return FEMALE_TITLES;
  return [];
}

export function isValidTitleForDivision(
  title: string,
  division: string
): title is AwardTitle {
  const valid = getTitlesForDivision(division);
  return (valid as readonly string[]).includes(title);
}
