import { describe, expect, it } from 'vitest';
import { getKanjiVgCodepoint, getKanjiVgUrl, parseKanjiVgSvg } from './kanjivg';

describe('kanjivg helper', () => {
  it('tính đúng mã hex 5 chữ số cho URL KanjiVG', () => {
    expect(getKanjiVgCodepoint('あ')).toBe('03042');
    expect(getKanjiVgCodepoint('ア')).toBe('030a2');
    expect(getKanjiVgUrl('あ')).toBe('https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg/kanji/03042.svg');
  });

  it('trích xuất an toàn nét vẽ và số thứ tự từ SVG KanjiVG, bỏ phần tử không hợp lệ', () => {
    const sampleSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 109 109">
        <g id="kvg:StrokePaths_03042">
          <path d="M31,33 c1,1 5,2 10,1" />
          <path d="INVALID_SCRIPT()" />
        </g>
        <g id="kvg:StrokeNumbers_03042">
          <text transform="matrix(1 0 0 1 24 34)">1</text>
          <text transform="rotate(999)">bad</text>
        </g>
        <script>alert(1)</script>
      </svg>
    `;

    const parsed = parseKanjiVgSvg(sampleSvg);
    expect(parsed.viewBox).toBe('0 0 109 109');
    expect(parsed.paths).toEqual(['M31,33 c1,1 5,2 10,1']);
    expect(parsed.numbers).toEqual([{ text: '1', transform: 'matrix(1 0 0 1 24 34)' }]);
  });
});
