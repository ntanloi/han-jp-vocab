const VARIANT_GROUPS: string[][] = [
  ['shi', 'si'],
  ['chi', 'ti'],
  ['tsu', 'tu'],
  ['fu', 'hu'],
  ['ji', 'zi'],
  ['wo', 'o'],
  ['n', 'nn'],
  ['sha', 'sya'],
  ['shu', 'syu'],
  ['sho', 'syo'],
  ['cha', 'tya'],
  ['chu', 'tyu'],
  ['cho', 'tyo'],
  ['ja', 'jya', 'zya'],
  ['ju', 'jyu', 'zyu'],
  ['jo', 'jyo', 'zyo'],
];

export function normalizeRomaji(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, '');
}

export function getAcceptedRomaji(expectedRomaji: string): string[] {
  const normalized = normalizeRomaji(expectedRomaji);
  for (const group of VARIANT_GROUPS) {
    if (group.includes(normalized)) {
      return [...group];
    }
  }
  return [normalized];
}

export function checkRomajiAnswer(input: string, expectedRomaji: string): boolean {
  const normalizedInput = normalizeRomaji(input);
  if (!normalizedInput) {
    return false;
  }
  return getAcceptedRomaji(expectedRomaji).includes(normalizedInput);
}
