import { describe, expect, it } from 'vitest';
import { normalizeKey, normalizeText, parseBulkWords } from './text';

describe('text utilities', () => {
  it('chuẩn hoá khoảng trắng và Unicode NFC', () => {
    const nfd = 'がくせい'.normalize('NFD');
    expect(normalizeText(`  ${nfd}   học   sinh  `)).toBe('がくせい học sinh');
    expect(normalizeKey(`  ABC  `)).toBe('abc');
  });

  it('phân tích nhiều kiểu dấu tách và phát hiện dòng trùng/lỗi', () => {
    const raw = [
      '学生 | がくせい | học sinh | 私は学生です | ghi chú',
      '先生\tせんせい\tgiáo viên',
      '学校 - trường học',
      '学生 | がくせい | trùng với dữ liệu có sẵn',
      '学校 | trùng trong danh sách dán',
      'dong-khong-co-dau-tach',
    ].join('\n');

    const result = parseBulkWords(raw, ['学生']);

    expect(result.validCount).toBe(5);
    expect(result.duplicateCount).toBe(3);
    expect(result.errorCount).toBe(1);

    expect(result.rows[0].word).toEqual({
      term: '学生',
      reading: 'がくせい',
      meaning: 'học sinh',
      exampleSentence: '私は学生です',
      note: 'ghi chú',
    });
    expect(result.rows[0].duplicateReason).toBe('existing');
    expect(result.rows[1].word?.reading).toBe('せんせい');
    expect(result.rows[2].word?.reading).toBeNull();
    expect(result.rows[2].word?.meaning).toBe('trường học');
    expect(result.rows[3].duplicateReason).toBe('existing');
    expect(result.rows[4].duplicateReason).toBe('batch');
    expect(result.rows[5].error).toBeTruthy();
  });
});
