import type { WordItem } from './api';
import { normalizeText } from './text';

function escapeCsvCell(value: string | null | undefined): string {
  const safe = value ?? '';
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function wordsToCsv(words: WordItem[]): string {
  const header = ['term', 'reading', 'meaning', 'exampleSentence', 'note'].join(',');
  const rows = words.map((word) =>
    [
      escapeCsvCell(word.term),
      escapeCsvCell(word.reading),
      escapeCsvCell(word.meaning),
      escapeCsvCell(word.exampleSentence),
      escapeCsvCell(word.note),
    ].join(','),
  );
  // Prepend UTF-8 BOM so Excel on Windows renders Vietnamese, Japanese and Korean cleanly.
  return `\uFEFF${[header, ...rows].join('\r\n')}`;
}

export function parseCsvToPipeLines(csvText: string): string {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(normalizeText(currentCell));
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(normalizeText(currentCell));
      records.push(currentRow);
      currentRow = [];
      currentCell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(normalizeText(currentCell));
      records.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(normalizeText(currentCell));
    records.push(currentRow);
  }

  const nonEmpty = records.filter((row) => row.some((cell) => cell.length > 0));
  if (nonEmpty.length === 0) {
    return '';
  }

  const firstLower = nonEmpty[0].map((cell) => cell.toLowerCase());
  const looksLikeHeader =
    (firstLower[0] === 'term' || firstLower[0] === 'word' || firstLower[0] === 'từ') &&
    firstLower.some((c) => c === 'meaning' || c === 'nghĩa');
  const dataRows = looksLikeHeader ? nonEmpty.slice(1) : nonEmpty;

  return dataRows
    .map((row) => row.map((cell) => cell.replace(/\|/g, '/')).join(' | '))
    .join('\n');
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const safeName = filename
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-') || 'tu-vung';
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName.endsWith('.csv') ? safeName : `${safeName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
