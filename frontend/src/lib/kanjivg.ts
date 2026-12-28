export interface StrokeNumberLabel {
  text: string;
  transform: string;
}

export interface ParsedKanaSvg {
  viewBox: string;
  paths: string[];
  numbers: StrokeNumberLabel[];
}

const SAFE_PATH_REGEX = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+-]+$/;
const SAFE_MATRIX_REGEX = /^matrix\(\s*[0-9.,\s+-]+\s*\)$/;
const SAFE_VIEWBOX_REGEX = /^[0-9.\s-]+$/;
const SAFE_NUMBER_REGEX = /^\d+$/;

const svgCache = new Map<string, ParsedKanaSvg>();

export function getKanjiVgCodepoint(char: string): string {
  const codePoint = char.codePointAt(0);
  if (codePoint === undefined) {
    return '';
  }
  return codePoint.toString(16).padStart(5, '0');
}

export function getKanjiVgUrl(char: string): string {
  return `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg/kanji/${getKanjiVgCodepoint(char)}.svg`;
}

/**
 * Safely parses KanjiVG SVG XML and extracts only validated path/number primitives
 * so we never inject untrusted raw SVG via dangerouslySetInnerHTML.
 */
export function parseKanjiVgSvg(svgText: string): ParsedKanaSvg {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('Dữ liệu SVG từ KanjiVG không hợp lệ.');
  }

  const svgElement = doc.querySelector('svg');
  const rawViewBox = svgElement?.getAttribute('viewBox')?.trim() ?? '0 0 109 109';
  const viewBox = SAFE_VIEWBOX_REGEX.test(rawViewBox) ? rawViewBox : '0 0 109 109';

  const pathsGroup =
    doc.querySelector('g[id^="kvg:StrokePaths_"]') ?? svgElement;
  const pathElements = pathsGroup ? Array.from(pathsGroup.querySelectorAll('path')) : [];
  const paths = pathElements
    .map((el) => el.getAttribute('d')?.trim() ?? '')
    .filter((d) => d.length > 0 && SAFE_PATH_REGEX.test(d));

  if (paths.length === 0) {
    throw new Error('Không tìm thấy nét vẽ trong dữ liệu KanjiVG.');
  }

  const numbersGroup = doc.querySelector('g[id^="kvg:StrokeNumbers_"]');
  const numberElements = numbersGroup ? Array.from(numbersGroup.querySelectorAll('text')) : [];
  const numbers: StrokeNumberLabel[] = [];
  for (const el of numberElements) {
    const text = el.textContent?.trim() ?? '';
    const transform = el.getAttribute('transform')?.trim() ?? '';
    if (SAFE_NUMBER_REGEX.test(text) && SAFE_MATRIX_REGEX.test(transform)) {
      numbers.push({ text, transform });
    }
  }

  return { viewBox, paths, numbers };
}

export async function fetchKanaSvg(char: string, signal?: AbortSignal): Promise<ParsedKanaSvg> {
  const code = getKanjiVgCodepoint(char);
  const cached = svgCache.get(code);
  if (cached) {
    return cached;
  }

  const response = await fetch(getKanjiVgUrl(char), { signal });
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Chưa có dữ liệu nét viết KanjiVG cho ký tự này.');
    }
    throw new Error(`Không tải được nét viết (HTTP ${response.status}).`);
  }

  const svgText = await response.text();
  const parsed = parseKanjiVgSvg(svgText);
  svgCache.set(code, parsed);
  return parsed;
}
