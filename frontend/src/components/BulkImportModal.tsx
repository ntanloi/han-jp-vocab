import { AlertCircle, AlertTriangle, CheckCircle2, Loader2, Upload, X } from 'lucide-react';
import { type ChangeEvent, type FormEvent, useMemo, useRef, useState } from 'react';
import type { BatchCreateWordsPayload, Language, WordItem } from '../lib/api';
import { parseCsvToPipeLines } from '../lib/csv';
import { parseBulkWords } from '../lib/text';

interface BulkImportModalProps {
  language: Language;
  existingWords: WordItem[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: BatchCreateWordsPayload) => Promise<void>;
}

export function BulkImportModal({
  language,
  existingWords,
  isSubmitting,
  onClose,
  onSubmit,
}: BulkImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    try {
      const content = await file.text();
      const nextText = file.name.toLowerCase().endsWith('.csv')
        ? parseCsvToPipeLines(content)
        : content.replace(/^\uFEFF/, '');
      setRawText((prev) => (prev.trim() ? `${prev.trim()}\n${nextText}` : nextText));
      setError(null);
    } catch {
      setError('Không đọc được file. Hãy chọn file CSV hoặc TXT mã hoá UTF-8.');
    }
  }

  const existingTerms = useMemo(() => existingWords.map((item) => item.term), [existingWords]);
  const parsed = useMemo(() => parseBulkWords(rawText, existingTerms), [rawText, existingTerms]);

  const rowsToSend = useMemo(() => {
    return parsed.rows.filter(
      (row) => row.word !== null && (!skipDuplicates || row.duplicateReason === null),
    );
  }, [parsed.rows, skipDuplicates]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (rowsToSend.length === 0) {
      setError('Không có dòng hợp lệ nào để thêm.');
      return;
    }
    if (rowsToSend.length > 500) {
      setError('Mỗi lần chỉ nhập tối đa 500 từ. Vui lòng tách thành nhiều lượt.');
      return;
    }

    try {
      await onSubmit({
        words: rowsToSend.map((row) => row.word!),
        skipDuplicates,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể nhập danh sách từ.');
    }
  }

  const placeholder =
    language === 'JA'
      ? '学生 | がくせい | học sinh\n先生 | せんせい | giáo viên | 私は先生です\n学校 | trường học'
      : '학생 | haksaeng | học sinh\n선생님 | seonsaengnim | giáo viên\n학교 | trường học';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-3 sm:items-center sm:p-4"
    >
      <div className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-paper-line bg-hanji p-5 shadow-lg">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 id="bulk-modal-title" className="text-base font-bold text-ink">
              Dán nhanh nhiều dòng
            </h2>
            <p className="text-xs text-ink-muted">
              Hỗ trợ dấu tách <code className="rounded bg-washi px-1">|</code>,{' '}
              <code className="rounded bg-washi px-1">Tab</code> (từ Excel/Sheets),{' '}
              <code className="rounded bg-washi px-1">;</code> hoặc{' '}
              <code className="rounded bg-washi px-1"> - </code> (2 đến 5 cột).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-ink-muted hover:bg-washi hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="bulk-input" className="block text-xs font-semibold text-ink">
                Mỗi dòng: từ | cách đọc | nghĩa | ví dụ | ghi chú (hoặc: từ | nghĩa)
              </label>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  onChange={(e) => {
                    void handleFileSelect(e);
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-paper-line bg-white px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-washi"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Nhập file CSV / TXT
                </button>
              </div>
            </div>
            <textarea
              id="bulk-input"
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={placeholder}
              className={`w-full rounded-xl border border-paper-line bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none ${
                language === 'JA' ? 'font-jp' : 'font-kr'
              }`}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={skipDuplicates}
              onChange={(e) => setSkipDuplicates(e.target.checked)}
              className="h-4 w-4 rounded border-paper-line accent-ink"
            />
            Bỏ qua các dòng bị trùng từ (khuyên bật)
          </label>

          {parsed.rows.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-jade-soft px-2.5 py-0.5 font-medium text-jade">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {parsed.validCount} hợp lệ
                </span>
                {parsed.duplicateCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {parsed.duplicateCount} trùng từ
                  </span>
                )}
                {parsed.errorCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-vermilion-soft px-2.5 py-0.5 font-medium text-vermilion">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {parsed.errorCount} lỗi định dạng
                  </span>
                )}
              </div>

              <div className="max-h-48 overflow-y-auto rounded-xl border border-paper-line bg-white">
                <ul className="divide-y divide-paper-line/70 text-xs">
                  {parsed.rows.slice(0, 50).map((row) => (
                    <li
                      key={`${row.lineNumber}-${row.raw}`}
                      className="flex items-start justify-between gap-2 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <span className="mr-2 text-ink-muted">#{row.lineNumber}</span>
                        {row.word ? (
                          <>
                            <span
                              className={`font-semibold text-ink ${
                                language === 'JA' ? 'font-jp' : 'font-kr'
                              }`}
                            >
                              {row.word.term}
                            </span>
                            {row.word.reading && (
                              <span className="ml-1.5 text-ink-muted">({row.word.reading})</span>
                            )}
                            <span className="mx-1.5 text-ink-muted">→</span>
                            <span className="text-ink">{row.word.meaning}</span>
                          </>
                        ) : (
                          <span className="text-vermilion">{row.error}</span>
                        )}
                      </div>

                      {row.duplicateReason === 'existing' && (
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                          Đã có
                        </span>
                      )}
                      {row.duplicateReason === 'batch' && (
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                          Trùng dòng trên
                        </span>
                      )}
                      {row.error && (
                        <span className="shrink-0 rounded-full bg-vermilion-soft px-2 py-0.5 font-medium text-vermilion">
                          Lỗi
                        </span>
                      )}
                    </li>
                  ))}
                  {parsed.rows.length > 50 && (
                    <li className="px-3 py-2 text-center text-ink-muted">
                      ...và {parsed.rows.length - 50} dòng nữa
                    </li>
                  )}
                </ul>
              </div>
            </div>
          )}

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
              disabled={isSubmitting || rowsToSend.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-hanji hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Thêm {rowsToSend.length} từ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
