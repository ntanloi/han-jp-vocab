import {
  type KanaRow,
  type KanaScript,
  KANA_ROWS,
  getKanaChar,
} from './kanaData';
import { SPECIAL_TILES_BY_SCRIPT, getEligibleWords } from './kanaWords';
import type { LessonDef, LessonStage, UnitDef } from './types';

export interface SpecialRuleCard {
  kanaChar: string;
  romaji: string;
  title: string;
  note: string;
  script: KanaScript;
}

export const SPECIAL_RULES: SpecialRuleCard[] = [
  {
    kanaChar: 'っ',
    romaji: 'âm ngắt (sokuon)',
    title: 'Chữ っ nhỏ (Hiragana)',
    note: 'Nhân đôi phụ âm đứng ngay sau nó và ngắt nhẹ một nhịp. Ví dụ: きって (kitte = tem), がっこう (gakkou = trường học).',
    script: 'HIRAGANA',
  },
  {
    kanaChar: 'おう',
    romaji: 'trường âm Hiragana',
    title: 'Kéo dài nguyên âm trong Hiragana',
    note: 'Thêm あ/い/う/え/お để kéo dài âm: ああ (ā), いい (ī), うう (ū), えい (ē), おう (ō). Ví dụ: せんせい (sensei), がくせい (gakusei).',
    script: 'HIRAGANA',
  },
  {
    kanaChar: 'ッ',
    romaji: 'âm ngắt (sokuon)',
    title: 'Chữ ッ nhỏ (Katakana)',
    note: 'Tương tự っ nhỏ: nhân đôi phụ âm ngay sau. Ví dụ: ベッド (beddo = giường), カップ (kappu = cốc).',
    script: 'KATAKANA',
  },
  {
    kanaChar: 'ー',
    romaji: 'trường âm (chōonpu)',
    title: 'Dấu gạch kéo dài ー (Katakana)',
    note: 'Trong Katakana, dấu ー kéo dài nguyên âm ngay trước nó. Ví dụ: コーヒー (kōhī = cà phê), ケーキ (kēki = bánh kem).',
    script: 'KATAKANA',
  },
];

const CHECKPOINT_AFTER_UNITS = new Set(['S', 'N', 'M', 'W']);

function rowChars(row: KanaRow, script: KanaScript): string[] {
  return row.items
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .map((item) => getKanaChar(item, script));
}

function buildBasicUnits(script: KanaScript): { units: UnitDef[]; learned: string[] } {
  const prefix = script === 'HIRAGANA' ? 'hira' : 'kata';
  const basicRows = KANA_ROWS.filter((row) => row.group === 'basic');
  const nStarRow = basicRows.find((row) => row.label === 'N*');
  const mainRows = basicRows.filter((row) => row.label !== 'N*');

  const units: UnitDef[] = [];
  const learned: string[] = [];

  for (const row of mainRows) {
    const chars =
      row.label === 'W' && nStarRow
        ? [...rowChars(row, script), ...rowChars(nStarRow, script)]
        : rowChars(row, script);
    const unitTitle = `Hàng ${row.label} (${chars.join('')})`;
    const lessons: LessonDef[] = [];

    if (chars.length === 5) {
      const part1 = chars.slice(0, 3);
      const part2 = chars.slice(3, 5);
      const priorBeforeUnit = [...learned];

      const pool1 = [...priorBeforeUnit, ...part1];
      lessons.push({
        id: `${prefix}-basic-${row.label}-1`,
        script,
        stage: 'basic',
        unitKey: row.label,
        unitTitle,
        title: `Bài 1: Làm quen ${part1.join(' ')}`,
        kind: 'intro',
        newChars: part1,
        unitChars: chars,
        priorChars: priorBeforeUnit,
        unlockedPool: pool1,
      });

      const pool2 = [...priorBeforeUnit, ...chars];
      lessons.push({
        id: `${prefix}-basic-${row.label}-2`,
        script,
        stage: 'basic',
        unitKey: row.label,
        unitTitle,
        title: `Bài 2: Thêm ${part2.join(' ')} & trộn hàng ${row.label}`,
        kind: 'mix',
        newChars: part2,
        unitChars: chars,
        priorChars: [...priorBeforeUnit, ...part1],
        unlockedPool: pool2,
      });

      lessons.push({
        id: `${prefix}-basic-${row.label}-3`,
        script,
        stage: 'basic',
        unitKey: row.label,
        unitTitle,
        title: `Bài 3: Nghe & viết cả hàng ${row.label}`,
        kind: 'listen_write',
        newChars: [],
        unitChars: chars,
        priorChars: priorBeforeUnit,
        unlockedPool: pool2,
        allowWrite: true,
      });

      if (getEligibleWords(script, pool2).length > 0) {
        lessons.push({
          id: `${prefix}-basic-${row.label}-4`,
          script,
          stage: 'basic',
          unitKey: row.label,
          unitTitle,
          title: `Bài 4: Ghép từ & ôn tổng hợp`,
          kind: 'word_build',
          newChars: [],
          unitChars: chars,
          priorChars: priorBeforeUnit,
          unlockedPool: pool2,
        });
      }
    } else {
      const priorBeforeUnit = [...learned];
      const poolAll = [...priorBeforeUnit, ...chars];

      lessons.push({
        id: `${prefix}-basic-${row.label}-1`,
        script,
        stage: 'basic',
        unitKey: row.label,
        unitTitle,
        title: `Bài 1: Làm quen ${chars.join(' ')}`,
        kind: 'intro',
        newChars: chars,
        unitChars: chars,
        priorChars: priorBeforeUnit,
        unlockedPool: poolAll,
      });

      lessons.push({
        id: `${prefix}-basic-${row.label}-2`,
        script,
        stage: 'basic',
        unitKey: row.label,
        unitTitle,
        title: `Bài 2: Nghe & viết hàng ${row.label}`,
        kind: 'listen_write',
        newChars: [],
        unitChars: chars,
        priorChars: priorBeforeUnit,
        unlockedPool: poolAll,
        allowWrite: true,
      });

      if (getEligibleWords(script, poolAll).length > 0) {
        lessons.push({
          id: `${prefix}-basic-${row.label}-3`,
          script,
          stage: 'basic',
          unitKey: row.label,
          unitTitle,
          title: `Bài 3: Ghép từ & ôn tổng hợp`,
          kind: 'word_build',
          newChars: [],
          unitChars: chars,
          priorChars: priorBeforeUnit,
          unlockedPool: poolAll,
        });
      }
    }

    learned.push(...chars);

    if (CHECKPOINT_AFTER_UNITS.has(row.label)) {
      lessons.push({
        id: `${prefix}-basic-${row.label}-check`,
        script,
        stage: 'basic',
        unitKey: row.label,
        unitTitle,
        title: `Kiểm tra tổng hợp đến hàng ${row.label}`,
        kind: 'checkpoint',
        newChars: [],
        unitChars: chars,
        priorChars: [...learned],
        unlockedPool: [...learned],
        isCheckpoint: true,
      });
    }

    units.push({
      key: `${prefix}-basic-${row.label}`,
      title: unitTitle,
      script,
      stage: 'basic',
      lessons,
    });
  }

  return { units, learned };
}

function buildDakuonUnits(script: KanaScript, learnedStart: string[]): { units: UnitDef[]; learned: string[] } {
  const prefix = script === 'HIRAGANA' ? 'hira' : 'kata';
  const rows = KANA_ROWS.filter((row) => row.group === 'dakuon');
  const units: UnitDef[] = [];
  const learned = [...learnedStart];

  for (const row of rows) {
    const chars = rowChars(row, script);
    const part1 = chars.slice(0, 3);
    const part2 = chars.slice(3, 5);
    const prior = [...learned];
    const pool1 = [...prior, ...part1];
    const pool2 = [...prior, ...chars];
    const unitTitle = `Âm đục hàng ${row.label} (${chars.join('')})`;

    units.push({
      key: `${prefix}-dakuon-${row.label}`,
      title: unitTitle,
      script,
      stage: 'dakuon',
      lessons: [
        {
          id: `${prefix}-dakuon-${row.label}-1`,
          script,
          stage: 'dakuon',
          unitKey: row.label,
          unitTitle,
          title: `Bài 1: Làm quen ${part1.join(' ')}`,
          kind: 'intro',
          newChars: part1,
          unitChars: chars,
          priorChars: prior,
          unlockedPool: pool1,
        },
        {
          id: `${prefix}-dakuon-${row.label}-2`,
          script,
          stage: 'dakuon',
          unitKey: row.label,
          unitTitle,
          title: `Bài 2: Thêm ${part2.join(' ')} & trộn hàng ${row.label}`,
          kind: 'mix',
          newChars: part2,
          unitChars: chars,
          priorChars: [...prior, ...part1],
          unlockedPool: pool2,
        },
        {
          id: `${prefix}-dakuon-${row.label}-3`,
          script,
          stage: 'dakuon',
          unitKey: row.label,
          unitTitle,
          title: `Bài 3: Nghe & viết cả hàng ${row.label}`,
          kind: 'listen_write',
          newChars: [],
          unitChars: chars,
          priorChars: prior,
          unlockedPool: pool2,
          allowWrite: true,
        },
      ],
    });

    learned.push(...chars);
  }

  return { units, learned };
}

function buildYoonUnits(script: KanaScript, learnedStart: string[]): { units: UnitDef[]; learned: string[] } {
  const prefix = script === 'HIRAGANA' ? 'hira' : 'kata';
  const rows = KANA_ROWS.filter((row) => row.group === 'yoon');
  const units: UnitDef[] = [];
  const learned = [...learnedStart];

  for (let i = 0; i < rows.length; i += 2) {
    const first = rows[i];
    const second = rows[i + 1];
    const unitKey = second ? `${first.label}-${second.label}` : first.label;
    const firstChars = rowChars(first, script);
    const secondChars = second ? rowChars(second, script) : [];
    const allUnitChars = [...firstChars, ...secondChars];
    const unitTitle = `Âm ghép ${unitKey} (${allUnitChars.join(' ')})`;
    const prior = [...learned];

    const lessons: LessonDef[] = [
      {
        id: `${prefix}-yoon-${unitKey}-1`,
        script,
        stage: 'yoon',
        unitKey,
        unitTitle,
        title: `Bài 1: Làm quen ${firstChars.join(' ')}`,
        kind: 'intro',
        newChars: firstChars,
        unitChars: firstChars,
        priorChars: prior,
        unlockedPool: [...prior, ...firstChars],
        allowWrite: false,
      },
    ];

    if (secondChars.length > 0) {
      lessons.push({
        id: `${prefix}-yoon-${unitKey}-2`,
        script,
        stage: 'yoon',
        unitKey,
        unitTitle,
        title: `Bài 2: Thêm ${secondChars.join(' ')} & trộn`,
        kind: 'mix',
        newChars: secondChars,
        unitChars: allUnitChars,
        priorChars: [...prior, ...firstChars],
        unlockedPool: [...prior, ...allUnitChars],
        allowWrite: false,
      });
    }

    units.push({
      key: `${prefix}-yoon-${unitKey}`,
      title: unitTitle,
      script,
      stage: 'yoon',
      lessons,
    });

    learned.push(...allUnitChars);
  }

  return { units, learned };
}

function buildSpecialUnit(script: KanaScript, learnedStart: string[]): UnitDef {
  const prefix = script === 'HIRAGANA' ? 'hira' : 'kata';
  const cards = SPECIAL_RULES.filter((item) => item.script === script);
  const specialPool = [...learnedStart, ...SPECIAL_TILES_BY_SCRIPT[script]];
  return {
    key: `${prefix}-special`,
    title: script === 'HIRAGANA' ? 'Quy tắc đặc biệt (っ, trường âm)' : 'Quy tắc đặc biệt (ッ, ー)',
    script,
    stage: 'special',
    lessons: [
      {
        id: `${prefix}-special-1`,
        script,
        stage: 'special',
        unitKey: 'special',
        unitTitle: 'Quy tắc đặc biệt',
        title:
          script === 'HIRAGANA'
            ? `Làm quen っ, trường âm & ghép từ`
            : `Làm quen ${cards.map((c) => c.kanaChar).join(', ')} & ghép từ`,
        kind: 'special',
        newChars: [],
        unitChars: [],
        priorChars: [...learnedStart],
        unlockedPool: specialPool,
        allowWrite: false,
      },
    ],
  };
}

function buildScriptCurriculum(script: KanaScript): UnitDef[] {
  const basic = buildBasicUnits(script);
  const dakuon = buildDakuonUnits(script, basic.learned);
  const yoon = buildYoonUnits(script, dakuon.learned);
  const special = buildSpecialUnit(script, yoon.learned);
  return [...basic.units, ...dakuon.units, ...yoon.units, special];
}

const CURRICULUM_BY_SCRIPT: Record<KanaScript, UnitDef[]> = {
  HIRAGANA: buildScriptCurriculum('HIRAGANA'),
  KATAKANA: buildScriptCurriculum('KATAKANA'),
};

export function getCurriculumUnits(script: KanaScript): UnitDef[] {
  return CURRICULUM_BY_SCRIPT[script];
}

export function getOrderedLessons(script: KanaScript): LessonDef[] {
  return CURRICULUM_BY_SCRIPT[script].flatMap((unit) => unit.lessons);
}

export function findLessonById(lessonId: string): LessonDef | undefined {
  for (const script of ['HIRAGANA', 'KATAKANA'] as const) {
    const found = getOrderedLessons(script).find((lesson) => lesson.id === lessonId);
    if (found) {
      return found;
    }
  }
  return undefined;
}

export function isLessonUnlocked(
  lessonIndex: number,
  orderedLessons: LessonDef[],
  completedLessonIds: Set<string>,
): boolean {
  if (lessonIndex <= 0) {
    return true;
  }
  const current = orderedLessons[lessonIndex];
  if (completedLessonIds.has(current.id)) {
    return true;
  }
  if (completedLessonIds.has(orderedLessons[lessonIndex - 1].id)) {
    return true;
  }
  for (let i = lessonIndex + 1; i < orderedLessons.length; i++) {
    if (completedLessonIds.has(orderedLessons[i].id)) {
      return true;
    }
  }
  return false;
}

export function getStageLabel(stage: LessonStage): string {
  switch (stage) {
    case 'basic':
      return 'Âm cơ bản';
    case 'dakuon':
      return 'Âm đục & bán đục';
    case 'yoon':
      return 'Âm ghép';
    case 'special':
      return 'Quy tắc đặc biệt';
  }
}

export function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
