import { type KanaEntry, type KanaScript, ALL_KANA, getKanaChar } from '../../data/kanaData';
import { shuffleArray } from '../practice';

const HIRA_CONFUSABLES: string[][] = [
  ['ぬ', 'め'],
  ['ね', 'れ', 'わ'],
  ['る', 'ろ'],
  ['さ', 'き', 'ち'],
  ['は', 'ほ'],
  ['い', 'り'],
  ['こ', 'に'],
  ['あ', 'お'],
];

const KATA_CONFUSABLES: string[][] = [
  ['シ', 'ツ'],
  ['ソ', 'ン'],
  ['ク', 'ケ', 'タ'],
  ['ウ', 'ワ', 'フ'],
  ['コ', 'ユ'],
  ['ス', 'ヌ'],
  ['チ', 'テ'],
  ['ア', 'マ'],
];

const HIRA_AMBIGUOUS_GROUPS: string[][] = [
  ['じ', 'ぢ'],
  ['ず', 'づ'],
  ['お', 'を'],
];

const KATA_AMBIGUOUS_GROUPS: string[][] = [
  ['ジ', 'ヂ'],
  ['ズ', 'ヅ'],
  ['オ', 'ヲ'],
];

const entryByHira = new Map<string, KanaEntry>();
const entryByKata = new Map<string, KanaEntry>();
for (const entry of ALL_KANA) {
  entryByHira.set(entry.hiragana, entry);
  entryByKata.set(entry.katakana, entry);
}

export function findKanaEntry(kanaChar: string, script: KanaScript): KanaEntry | undefined {
  return script === 'HIRAGANA' ? entryByHira.get(kanaChar) : entryByKata.get(kanaChar);
}

export function getAmbiguousGroup(kanaChar: string, script: KanaScript): string[] {
  const groups = script === 'HIRAGANA' ? HIRA_AMBIGUOUS_GROUPS : KATA_AMBIGUOUS_GROUPS;
  return groups.find((group) => group.includes(kanaChar)) ?? [kanaChar];
}

export function areSoundsAmbiguous(a: string, b: string, script: KanaScript): boolean {
  if (a === b) {
    return true;
  }
  const entryA = findKanaEntry(a, script);
  const entryB = findKanaEntry(b, script);
  if (entryA && entryB && entryA.romaji === entryB.romaji) {
    return true;
  }
  return getAmbiguousGroup(a, script).includes(b);
}

export function getConfusableChars(kanaChar: string, script: KanaScript): string[] {
  const groups = script === 'HIRAGANA' ? HIRA_CONFUSABLES : KATA_CONFUSABLES;
  const set = new Set<string>();
  for (const group of groups) {
    if (group.includes(kanaChar)) {
      for (const ch of group) {
        if (ch !== kanaChar) {
          set.add(ch);
        }
      }
    }
  }
  return Array.from(set);
}

export function pickDistractors(
  targetChar: string,
  script: KanaScript,
  unlockedPool: string[],
  unitChars: string[],
  rng: () => number,
  count = 3,
  forbidSameSound = true,
): string[] {
  const chosen: string[] = [];
  const chosenSet = new Set<string>([targetChar]);

  const canPick = (candidate: string): boolean => {
    if (!candidate || chosenSet.has(candidate)) {
      return false;
    }
    const entry = findKanaEntry(candidate, script);
    if (!entry) {
      return false;
    }
    if (forbidSameSound) {
      if (areSoundsAmbiguous(targetChar, candidate, script)) {
        return false;
      }
      if (chosen.some((existing) => areSoundsAmbiguous(existing, candidate, script))) {
        return false;
      }
    }
    return true;
  };

  const addFrom = (candidates: string[]) => {
    for (const candidate of shuffleArray(candidates, rng)) {
      if (chosen.length >= count) {
        return;
      }
      if (canPick(candidate)) {
        chosen.push(candidate);
        chosenSet.add(candidate);
      }
    }
  };

  const unlockedSet = new Set(unlockedPool);
  const confusablesUnlocked = getConfusableChars(targetChar, script).filter((ch) =>
    unlockedSet.has(ch),
  );
  const sameRowUnlocked = unitChars.filter((ch) => unlockedSet.has(ch));

  // Priority: confusable learned chars -> same unit learned chars -> any learned char -> unit chars
  addFrom(confusablesUnlocked);
  addFrom(sameRowUnlocked);
  addFrom(unlockedPool);
  addFrom(unitChars);

  // Last-resort fallback only if pool itself is tiny (e.g., unit with fewer than 4 distinct sounds)
  if (chosen.length < count) {
    const allScriptChars = ALL_KANA.map((item) => getKanaChar(item, script));
    addFrom(allScriptChars);
  }

  return chosen;
}
