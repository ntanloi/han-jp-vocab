import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { WordItem } from '../../lib/api';
import { FillBlankMode } from './FillBlankMode';

const sampleWord: WordItem = {
  id: 1,
  collectionId: 10,
  term: '学生',
  reading: 'がくせい',
  meaning: 'học sinh',
  exampleSentence: null,
  note: null,
  duplicate: false,
  createdAt: '2026-12-27T04:00:00Z',
  updatedAt: '2026-12-27T04:00:00Z',
};

describe('FillBlankMode', () => {
  it('không nộp bài khi nhấn Enter lúc đang chốt chữ IME, và chấm đúng kana sau compositionEnd', () => {
    const onFinish = vi.fn();
    render(<FillBlankMode words={[sampleWord]} language="JA" onFinish={onFinish} />);

    const input = screen.getByLabelText('Đáp án của bạn');
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: 'がくせい' } });

    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(screen.queryByText('Chính xác!')).not.toBeInTheDocument();

    fireEvent.compositionEnd(input);
    fireEvent.submit(input.closest('form')!);

    expect(screen.getByText('Chính xác!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Xem kết quả' }));
    expect(onFinish).toHaveBeenCalledWith({
      correctWordIds: [1],
      wrongWordIds: [],
      totalQuestions: 1,
    });
  });

  it('báo sai và ghi vào wrongWordIds khi gõ phiên âm Latin cho tiếng Hàn', () => {
    const onFinish = vi.fn();
    const koreanWord: WordItem = {
      ...sampleWord,
      id: 2,
      term: '학생',
      reading: 'haksaeng',
    };

    render(<FillBlankMode words={[koreanWord]} language="KO" onFinish={onFinish} />);

    const input = screen.getByLabelText('Đáp án của bạn');
    fireEvent.change(input, { target: { value: 'haksaeng' } });
    fireEvent.submit(input.closest('form')!);

    expect(screen.getByText('Chưa đúng')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Xem kết quả' }));
    expect(onFinish).toHaveBeenCalledWith({
      correctWordIds: [],
      wrongWordIds: [2],
      totalQuestions: 1,
    });
  });
});
