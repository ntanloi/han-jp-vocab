import { describe, expect, it } from 'vitest';
import type { WordItem } from './api';
import { parseCsvToPipeLines, wordsToCsv } from './csv';
import { parseBulkWords } from './text';

describe('csv helpers', () => {
  it('xuất CSV có BOM UTF-8 và thoát dấu ngoặc kép đúng chuẩn', () => {
    const words: WordItem[] = [
      {
        id: 1,
        collectionId: 10,
        term: '学生',
        reading: 'がくせい',
        meaning: 'học sinh, sinh viên',
        exampleSentence: '彼は"学生"です',
        note: 'ghi chú',
        duplicate: false,
        createdAt: '2026-12-28T03:00:00Z',
        updatedAt: '2026-12-28T03:00:00Z',
      },
    ];

    const csv = wordsToCsv(words);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"học sinh, sinh viên"');
    expect(csv).toContain('"彼は""学生""です"');
  });

  it('đọc CSV bỏ header và giữ nguyên dấu phẩy trong ngoặc kép', () => {
    const rawCsv = '\uFEFFterm,reading,meaning,exampleSentence,note\n"学生","がくせい","học sinh, sinh viên","私は学生です",""\n"학교","hakgyo","trường học","",""';
    const pipeText = parseCsvToPipeLines(rawCsv);
    const parsed = parseBulkWords(pipeText, []);

    expect(parsed.validCount).toBe(2);
    expect(parsed.errorCount).toBe(0);
    expect(parsed.rows[0].word?.meaning).toBe('học sinh, sinh viên');
    expect(parsed.rows[1].word?.term).toBe('학교');
  });
});
