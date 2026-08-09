export type CvDensity = "standard" | "compact";

export interface DensityDecision {
  readonly density: CvDensity;
  readonly fits: boolean;
  readonly overflowSection?: string;
}

export function decideDensity(
  standardFits: boolean,
  compactFits: boolean,
  overflowSection?: string,
): DensityDecision {
  if (standardFits) return { density: "standard", fits: true };
  if (compactFits) return { density: "compact", fits: true };
  return { density: "compact", fits: false, overflowSection };
}

export interface SectionMeasurement {
  readonly id: string;
  readonly bottom: number;
}

export function firstOverflowingSection(
  sections: readonly SectionMeasurement[],
  pageBottom: number,
): string | undefined {
  return sections.find((section) => section.bottom > pageBottom + 0.5)?.id;
}
