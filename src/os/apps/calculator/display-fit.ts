const UNITS_PER_EM = 4096;
const DEFAULT_ADVANCE = 1608;

const ADVANCES: Readonly<Record<string, number>> = {
  "1": 950,
  "4": 1535,
  "7": 1462,
  ".": 584,
  "-": 1462,
  "+": 1901,
  "×": 1828,
  "÷": 1901,
  E: 1754,
  R: 1901,
  O: 2047,
};

export const DISPLAY_WIDTH = 284;

export interface DisplayFit {
  fontSize: number;
  overflowing: boolean;
}

function measureEm(text: string): number {
  let units = 0;
  for (const char of text.toUpperCase()) units += ADVANCES[char] ?? DEFAULT_ADVANCE;
  return units / UNITS_PER_EM;
}

export function fitDisplay(text: string, maxSize: number, minSize: number): DisplayFit {
  const fitted = DISPLAY_WIDTH / measureEm(text);
  return { fontSize: Math.max(minSize, Math.min(maxSize, fitted)), overflowing: fitted < minSize };
}
