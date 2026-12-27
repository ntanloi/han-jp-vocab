import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RegisterPage } from './RegisterPage';

function renderRegister() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<div>Trang chủ</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('RegisterPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('kiểm tra mật khẩu tối thiểu 8 ký tự và khớp nhau', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(null, { status: 401 }),
    );

    renderRegister();
    fireEvent.change(screen.getByLabelText('Tên hiển thị'), {
      target: { value: 'Lan' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'lan@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), {
      target: { value: '123456' },
    });
    fireEvent.change(screen.getByLabelText('Nhập lại mật khẩu'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Mật khẩu cần từ 8 đến 72 ký tự.',
    );

    fireEvent.change(screen.getByLabelText(/Mật khẩu/), {
      target: { value: 'secret123' },
    });
    fireEvent.change(screen.getByLabelText('Nhập lại mật khẩu'), {
      target: { value: 'secret456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Mật khẩu nhập lại không khớp.',
    );
  });

  it('đăng ký thành công và chuyển về trang chủ', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 2,
            email: 'lan@example.com',
            displayName: 'Lan',
            createdAt: '2026-12-27T04:00:00Z',
          }),
          {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      );

    renderRegister();
    fireEvent.change(screen.getByLabelText('Tên hiển thị'), {
      target: { value: 'Lan' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'lan@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), {
      target: { value: 'secret123' },
    });
    fireEvent.change(screen.getByLabelText('Nhập lại mật khẩu'), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }));

    await waitFor(() => {
      expect(screen.getByText('Trang chủ')).toBeInTheDocument();
    });
  });
});
