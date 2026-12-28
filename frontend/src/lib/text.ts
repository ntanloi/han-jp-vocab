import type { WordPayload } from './api';

export function normalizeText(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  return value.normalize('NFC').trim().replace(/\s+/g, ' ');
}

export function normalizeKey(value: string | null | undefined): string {
  return normalizeText(value).toLowerCase();
}

export type DuplicateReason = 'existing' | 'batch' | null;

export interface ParsedWordRow {
  lineNumber: number;
  raw: string;
  word: WordPayload | null;
  error: string | null;
  duplicateReason: DuplicateReason;
}

export interface BulkParseResult {
  rows: ParsedWordRow[];
  validCount: number;
  errorCount: number;
  duplicateCount: number;
}

function splitLine(line: string): string[] {
  if (line.includes('\t')) {
    return line.split('\t').map((part) => normalizeText(part));
  }
  if (line.includes('|')) {
    return line.split('|').map((part) => normalizeText(part));
  }
  if (line.includes(';')) {
    return line.split(';').map((part) => normalizeText(part));
  }
  if (line.includes(' - ')) {
    return line.split(' - ').map((part) => normalizeText(part));
  }
  return [normalizeText(line)];
}

export function parseBulkWords(rawText: string, existingTerms: string[]): BulkParseResult {
  const existingKeys = new Set(existingTerms.map((term) => normalizeKey(term)).filter(Boolean));
  const seenBatchKeys = new Set<string>();
  const lines = rawText.split(/\r?\n/);

  const rows: ParsedWordRow[] = [];
  let validCount = 0;
  let errorCount = 0;
  let duplicateCount = 0;

  lines.forEach((originalLine, index) => {
    const trimmed = originalLine.trim();
    if (!trimmed) {
      return;
    }

    const lineNumber = index + 1;
    const cols = splitLine(trimmed);

    if (cols.length < 2) {
      errorCount++;
      rows.push({
        lineNumber,
        raw: trimmed,
        word: null,
        error: 'Thiếu dấu tách cột (dùng Tab, |, ; hoặc " - ").',
        duplicateReason: null,
      });
      return;
    }

    let term = '';
    let reading: string | null = null;
    let meaning = '';
    let exampleSentence: string | null = null;
    let note: string | null = null;

    if (cols.length === 2) {
      [term, meaning] = cols;
    } else if (cols.length === 3) {
      [term, reading, meaning] = cols;
      reading = reading || null;
    } else if (cols.length === 4) {
      [term, reading, meaning, exampleSentence] = cols;
      reading = reading || null;
      exampleSentence = exampleSentence || null;
    } else {
      term = cols[0];
      reading = cols[1] || null;
      meaning = cols[2];
      exampleSentence = cols[3] || null;
      note = cols.slice(4).filter(Boolean).join(' · ') || null;
    }

    if (!term || !meaning) {
      errorCount++;
      rows.push({
        lineNumber,
        raw: trimmed,
        word: null,
        error: !term ? 'Thiếu từ vựng.' : 'Thiếu nghĩa.',
        duplicateReason: null,
      });
      return;
    }

    const termKey = normalizeKey(term);
    let duplicateReason: DuplicateReason = null;
    if (existingKeys.has(termKey)) {
      duplicateReason = 'existing';
      duplicateCount++;
    } else if (seenBatchKeys.has(termKey)) {
      duplicateReason = 'batch';
      duplicateCount++;
    } else {
      seenBatchKeys.add(termKey);
    }

    validCount++;
    rows.push({
      lineNumber,
      raw: trimmed,
      word: {
        term,
        reading,
        meaning,
        exampleSentence,
        note,
      },
      error: null,
      duplicateReason,
    });
  });

  return {
    rows,
    validCount,
    errorCount,
    duplicateCount,
  };
}
