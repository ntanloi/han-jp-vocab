import { AlertCircle, Loader2, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import type { CollectionPayload, CollectionType, Language, VocabCollection } from '../lib/api';

interface CollectionFormModalProps {
  initial?: VocabCollection | null;
  defaultLanguage?: Language;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: CollectionPayload) => Promise<void>;
}

export function CollectionFormModal({
  initial,
  defaultLanguage = 'JA',
  isSubmitting,
  onClose,
  onSubmit,
}: CollectionFormModalProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [language, setLanguage] = useState<Language>(initial?.language ?? defaultLanguage);
  const [collectionType, setCollectionType] = useState<CollectionType>(
    initial?.collectionType ?? 'LESSON',
  );
  const [description, setDescription] = useState(initial?.description ?? '');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Vui lòng nhập tên bộ từ.');
      return;
    }

    try {
      await onSubmit({
        title: trimmedTitle,
        language,
        collectionType,
        description: description.trim() || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu bộ từ.');
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="collection-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-3 sm:items-center sm:p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-paper-line bg-hanji p-5 shadow-lg">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="collection-modal-title" className="text-base font-bold text-ink">
            {initial ? 'Chỉnh sửa bộ từ' : 'Tạo bộ từ mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-ink-muted hover:bg-washi hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-vermilion/30 bg-vermilion-soft px-3 py-2 text-xs text-vermilion"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="collection-title" className="block text-xs font-semibold text-ink">
              Tên bộ từ
            </label>
            <input
              id="collection-title"
              type="text"
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Bài 1 - Chào hỏi"
              className="w-full rounded-xl border border-paper-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-ink">Ngôn ngữ</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLanguage('JA')}
                className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  language === 'JA'
                    ? 'border-vermilion bg-vermilion-soft text-vermilion'
                    : 'border-paper-line bg-white text-ink-muted hover:text-ink'
                }`}
              >
                <span className="font-jp mr-1.5 font-bold">あ</span>Tiếng Nhật
              </button>
              <button
                type="button"
                onClick={() => setLanguage('KO')}
                className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  language === 'KO'
                    ? 'border-jade bg-jade-soft text-jade'
                    : 'border-paper-line bg-white text-ink-muted hover:text-ink'
                }`}
              >
                <span className="font-kr mr-1.5 font-bold">한</span>Tiếng Hàn
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-ink">Kiểu bộ từ</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCollectionType('LESSON')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  collectionType === 'LESSON'
                    ? 'border-ink bg-ink text-hanji'
                    : 'border-paper-line bg-white text-ink-muted hover:text-ink'
                }`}
              >
                Lesson (Bài học)
              </button>
              <button
                type="button"
                onClick={() => setCollectionType('TOPIC')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  collectionType === 'TOPIC'
                    ? 'border-ink bg-ink text-hanji'
                    : 'border-paper-line bg-white text-ink-muted hover:text-ink'
                }`}
              >
                Chủ đề
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="collection-desc" className="block text-xs font-semibold text-ink">
              Mô tả (tuỳ chọn)
            </label>
            <textarea
              id="collection-desc"
              rows={2}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú nguồn sách hoặc mục tiêu ôn tập..."
              className="w-full rounded-xl border border-paper-line bg-white px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-paper-line bg-washi px-4 py-2 text-sm font-medium text-ink hover:bg-paper-line/60"
            >
              Huỷ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-hanji hover:opacity-90 disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {initial ? 'Lưu thay đổi' : 'Tạo bộ từ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
