import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CollectionsPage } from './CollectionsPage';

function renderCollections() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/collections']}>
        <CollectionsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('CollectionsPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hiển thị trạng thái mở khoá và còn thiếu từ, lọc tìm kiếm được', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            id: 1,
            title: 'Bài 1 Chào hỏi',
            language: 'JA',
            collectionType: 'LESSON',
            description: 'Từ cơ bản',
            wordCount: 2,
            distinctMeaningCount: 2,
            practiceUnlocked: false,
            multipleChoiceUnlocked: false,
            wordsNeeded: 2,
            createdAt: '2026-12-27T04:00:00Z',
            updatedAt: '2026-12-27T04:00:00Z',
          },
          {
            id: 2,
            title: 'Ẩm thực Hàn',
            language: 'KO',
            collectionType: 'TOPIC',
            description: null,
            wordCount: 5,
            distinctMeaningCount: 5,
            practiceUnlocked: true,
            multipleChoiceUnlocked: true,
            wordsNeeded: 0,
            createdAt: '2026-12-27T04:00:00Z',
            updatedAt: '2026-12-27T04:00:00Z',
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderCollections();

    expect(await screen.findByText('Bài 1 Chào hỏi')).toBeInTheDocument();
    expect(screen.getByText('Còn thiếu 2 từ')).toBeInTheDocument();
    expect(screen.getByText('Đã mở khoá luyện tập')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Tìm theo tên/), {
      target: { value: 'Ẩm thực' },
    });

    expect(screen.queryByText('Bài 1 Chào hỏi')).not.toBeInTheDocument();
    expect(screen.getByText('Ẩm thực Hàn')).toBeInTheDocument();
  });

  it('mở modal tạo bộ từ khi bấm Tạo bộ từ', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    renderCollections();
    await screen.findByText('Bạn chưa có bộ từ nào ở mục này.');

    fireEvent.click(screen.getByRole('button', { name: 'Tạo bộ từ' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Tạo bộ từ mới')).toBeInTheDocument();
  });
});
