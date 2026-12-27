import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ServerStatusCard } from './ServerStatusCard';

describe('ServerStatusCard', () => {
  it('hiển thị trạng thái đang khởi động khi máy chủ phản hồi chậm', () => {
    render(
      <ServerStatusCard
        isLoading={true}
        isWakingSlowly={true}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByText('Đang khởi động máy chủ...')).toBeInTheDocument();
    expect(screen.getByText(/Render có thể mất khoảng 1 phút/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thử lại/i })).toBeDisabled();
  });

  it('hiển thị trạng thái API và DB UP khi kết nối thành công', () => {
    render(
      <ServerStatusCard
        isLoading={false}
        isWakingSlowly={false}
        data={{
          status: 'UP',
          database: 'UP',
          service: 'han-jp-vocab-backend',
          timestamp: '2026-12-25T03:00:00Z',
        }}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByText('Kết nối máy chủ thành công')).toBeInTheDocument();
    expect(screen.getByText('API: UP')).toBeInTheDocument();
    expect(screen.getByText('DB: UP')).toBeInTheDocument();
    expect(screen.getByText('han-jp-vocab-backend')).toBeInTheDocument();
  });

  it('hiển thị lỗi và gọi onRetry khi bấm nút Thử lại', () => {
    const onRetry = vi.fn();

    render(
      <ServerStatusCard
        isLoading={false}
        isWakingSlowly={false}
        error={new Error('Không thể kết nối máy chủ (HTTP 504).')}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText('Chưa kết nối được máy chủ')).toBeInTheDocument();
    expect(screen.getByText(/HTTP 504/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Thử lại/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
