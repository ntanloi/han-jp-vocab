import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProgressPage } from './ProgressPage';

function renderProgress() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/progress']}>
        <ProgressPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('ProgressPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hiển thị thống kê, tab SRS đến hạn, lịch sử làm bài và tab ôn từ sai', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          summary: {
            totalCollections: 2,
            totalWords: 12,
            practicedWords: 8,
            totalAttempts: 4,
            totalCorrectAnswers: 16,
            totalQuestionsAnswered: 20,
            accuracyPercent: 80,
            wrongWordsCount: 1,
            dueWordsCount: 1,
            kanaMasteredCount: 10,
            kanaTotalCount: 208,
            hangulMasteredCount: 6,
            hangulTotalCount: 40,
          },
          recentAttempts: [
            {
              id: 1,
              collectionId: 10,
              collectionTitle: 'Bài 1 Chào hỏi',
              language: 'JA',
              quizType: 'MULTIPLE_CHOICE',
              score: 3,
              totalQuestions: 4,
              durationSeconds: 22,
              wrongCount: 1,
              wrongWordIds: [101],
              completedAt: '2026-12-28T03:00:00Z',
            },
          ],
          wrongWords: [
            {
              wordId: 101,
              collectionId: 10,
              collectionTitle: 'Bài 1 Chào hỏi',
              language: 'JA',
              term: '先生',
              reading: 'せんせい',
              meaning: 'giáo viên',
              correctCount: 1,
              wrongCount: 3,
              lastPracticedAt: '2026-12-28T03:00:00Z',
              nextReviewAt: '2026-12-28T01:00:00Z',
            },
          ],
          dueWords: [
            {
              wordId: 101,
              collectionId: 10,
              collectionTitle: 'Bài 1 Chào hỏi',
              language: 'JA',
              term: '先生',
              reading: 'せんせい',
              meaning: 'giáo viên',
              correctCount: 1,
              wrongCount: 3,
              lastPracticedAt: '2026-12-28T03:00:00Z',
              nextReviewAt: '2026-12-28T01:00:00Z',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderProgress();

    expect(await screen.findByText('80%')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ôn 1 từ đến hạn hôm nay (SRS)' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Lịch sử (1)' }));
    expect(screen.getByText('Bài 1 Chào hỏi')).toBeInTheDocument();
    expect(screen.getByText('3/4')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Từ sai (1)' }));
    expect(screen.getByText('先生')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ôn lại tất cả từ sai (1 từ)' })).toBeInTheDocument();
  });
});
