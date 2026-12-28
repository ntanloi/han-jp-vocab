import { AlertCircle, AlertTriangle, Loader2, X } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import type { Language, WordItem, WordPayload } from '../lib/api';
import { normalizeKey } from '../lib/text';

interface WordFormModalProps {
  language: Language;
  existingWords: WordItem[];
  initial?: WordItem | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: WordPayload) => Promise<void>;
}

export function WordFormModal({
  language,
  existingWords,
  initial,
  isSubmitting,
  onClose,
  onSubmit,
}: WordFormModalProps) {
  const [term, setTerm] = useState(initial?.term ?? '');
  const [reading, setReading] = useState(initial?.reading ?? '');
  const [meaning, setMeaning] = useState(initial?.meaning ?? '');
  const [exampleSentence, setExampleSentence] = useState(initial?.exampleSentence ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [error, setError] = useState<string | null>(null);

  const isDuplicate = useMemo(() => {
    const key = normalizeKey(term);
    if (!key) {
      return false;
    }
    return existingWords.some(
      (item) => item.id !== initial?.id && normalizeKey(item.term) === key,
    );
  }, [term, existingWords, initial?.id]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!term.trim()) {
      setError('Vui lòng nhập từ vựng.');
      return;
    }
    if (!meaning.trim()) {
      setError('Vui lòng nhập nghĩa của từ.');
      return;
    }

    try {
      await onSubmit({
        term: term.trim(),
        reading: reading.trim() || null,
        meaning: meaning.trim(),
        exampleSentence: exampleSentence.trim() || null,
        note: note.trim() || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu từ vựng.');
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="word-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-3 sm:items-center sm:p-4"
    >
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-paper-line bg-hanji p-5 shadow-lg">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="word-modal-title" className="text-base font-bold text-ink">
            {initial ? 'Chỉnh sửa từ vựng' : 'Thêm từ mới'}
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

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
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
            <label htmlFor="word-term" className="block text-xs font-semibold text-ink">
              Từ vựng *
            </label>
            <input
              id="word-term"
              type="text"
              maxLength={200}
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder={language === 'JA' ? 'Ví dụ: 学生' : 'Ví dụ: 학생'}
              className={`w-full rounded-xl border border-paper-line bg-white px-3.5 py-2.5 text-lg font-medium text-ink placeholder:text-sm placeholder:font-normal placeholder:text-ink-muted/60 focus:border-ink focus:outline-none ${
                language === 'JA' ? 'font-jp' : 'font-kr'
              }`}
            />
            {isDuplicate && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-vermilion">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Từ này đã có trong bộ. Bạn vẫn có thể lưu nếu cố ý muốn giữ.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="word-reading" className="block text-xs font-semibold text-ink">
              Cách đọc (tuỳ chọn)
            </label>
            <input
              id="word-reading"
              type="text"
              maxLength={200}
              value={reading}
              onChange={(e) => setReading(e.target.value)}
              placeholder={language === 'JA' ? 'Ví dụ: がくせい' : 'Ví dụ: haksaeng'}
              className={`w-full rounded-xl border border-paper-line bg-white px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none ${
                language === 'JA' ? 'font-jp' : ''
              }`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="word-meaning" className="block text-xs font-semibold text-ink">
              Nghĩa (tiếng Việt) *
            </label>
            <input
              id="word-meaning"
              type="text"
              maxLength={500}
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              placeholder="Ví dụ: học sinh"
              className="w-full rounded-xl border border-paper-line bg-white px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="word-example" className="block text-xs font-semibold text-ink">
              Câu ví dụ (tuỳ chọn)
            </label>
            <textarea
              id="word-example"
              rows={2}
              maxLength={2000}
              value={exampleSentence}
              onChange={(e) => setExampleSentence(e.target.value)}
              placeholder="Thêm câu ví dụ để dễ nhớ ngữ cảnh..."
              className="w-full rounded-xl border border-paper-line bg-white px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="word-note" className="block text-xs font-semibold text-ink">
              Ghi chú (tuỳ chọn)
            </label>
            <textarea
              id="word-note"
              rows={2}
              maxLength={2000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Mẹo nhớ, từ dễ nhầm..."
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
              {initial ? 'Lưu thay đổi' : 'Thêm từ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
