import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HangulPracticeMode } from './HangulPracticeMode';

describe('HangulPracticeMode', () => {
  it('chỉ hiển thị chữ cái và không lộ phiên âm tên chữ trước khi chọn đáp án', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <HangulPracticeMode />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu luyện/i }));

    // Prompt must never contain "name" hints like "아 (a)" or "어 (eo)" before answering.
    expect(screen.queryByText(/^[아-이]\s*\([a-z]+\)$/)).not.toBeInTheDocument();
  });
});
