import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ClipboardPaste,
  Download,
  Headphones,
  Keyboard,
  Layers,
  ListChecks,
  Lock,
  Pencil,
  Plus,
  Search,
  Shuffle,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BulkImportModal } from '../components/BulkImportModal';
import { CollectionFormModal } from '../components/CollectionFormModal';
import { WordFormModal } from '../components/WordFormModal';
import {
  type BatchCreateWordsPayload,
  type CollectionPayload,
  type WordItem,
  type WordPayload,
  createWord,
  createWordsBatch,
  deleteWord,
  fetchCollection,
  fetchWords,
  updateCollection,
  updateWord,
} from '../lib/api';
import { triggerCsvDownload, wordsToCsv } from '../lib/csv';
import { getModeAvailability } from '../lib/practice';
import { getSpeechLang, speakText } from '../lib/speech';

export function CollectionDetailPage() {
  const { id } = useParams();
  const collectionId = Number(id);
  const isValidId = Number.isInteger(collectionId) && collectionId > 0;

  const queryClient = useQueryClient();
  const [searchText, setSearchText] = useState('');
  const [showAddWord, setShowAddWord] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [showEditCollection, setShowEditCollection] = useState(false);
  const [editingWord, setEditingWord] = useState<WordItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warning'; text: string } | null>(null);

  const collectionQuery = useQuery({
    queryKey: ['collection', collectionId],
    queryFn: ({ signal }) => fetchCollection(collectionId, signal),
    enabled: isValidId,
  });

  const wordsQuery = useQuery({
    queryKey: ['words', collectionId],
    queryFn: ({ signal }) => fetchWords(collectionId, signal),
    enabled: isValidId,
  });

  const filteredWords = useMemo(() => {
    const list = wordsQuery.data ?? [];
    const normalized = searchText.trim().toLowerCase();
    if (!normalized) {
      return list;
    }
    return list.filter(
      (item) =>
        item.term.toLowerCase().includes(normalized) ||
        (item.reading ?? '').toLowerCase().includes(normalized) ||
        item.meaning.toLowerCase().includes(normalized),
    );
  }, [wordsQuery.data, searchText]);

  function refreshCollectionData() {
    void queryClient.invalidateQueries({ queryKey: ['words', collectionId] });
    void queryClient.invalidateQueries({ queryKey: ['collection', collectionId] });
    void queryClient.invalidateQueries({ queryKey: ['collections'] });
  }

  const updateCollectionMutation = useMutation({
    mutationFn: (payload: CollectionPayload) => updateCollection(collectionId, payload),
    onSuccess: () => {
      refreshCollectionData();
      setShowEditCollection(false);
    },
  });

  const createWordMutation = useMutation({
    mutationFn: (payload: WordPayload) => createWord(collectionId, payload),
    onSuccess: (created) => {
      refreshCollectionData();
      setShowAddWord(false);
      setNotice(
        created.duplicate
          ? {
              tone: 'warning',
              text: `Đã thêm "${created.term}" (cảnh báo: từ này bị trùng trong bộ).`,
            }
          : { tone: 'info', text: `Đã thêm từ "${created.term}".` },
      );
    },
  });

  const batchMutation = useMutation({
    mutationFn: (payload: BatchCreateWordsPayload) => createWordsBatch(collectionId, payload),
    onSuccess: (result) => {
      refreshCollectionData();
      setShowBulkImport(false);
      const duplicateNote =
        result.duplicateTerms.length > 0
          ? ` (${result.skippedCount} dòng trùng đã được bỏ qua.)`
          : '';
      setNotice({
        tone: result.duplicateTerms.length > 0 ? 'warning' : 'info',
        text: `Đã thêm ${result.createdCount} từ${duplicateNote}`,
      });
    },
  });

  const updateWordMutation = useMutation({
    mutationFn: ({ wordId, payload }: { wordId: number; payload: WordPayload }) =>
      updateWord(wordId, payload),
    onSuccess: (updated) => {
      refreshCollectionData();
      setEditingWord(null);
      setNotice(
        updated.duplicate
          ? {
              tone: 'warning',
              text: `Đã lưu "${updated.term}" (cảnh báo: từ này đang trùng với từ khác trong bộ).`,
            }
          : null,
      );
    },
  });

  const deleteWordMutation = useMutation({
    mutationFn: (wordId: number) => deleteWord(wordId),
    onSuccess: () => {
      refreshCollectionData();
      setConfirmDeleteId(null);
    },
  });

  if (!isValidId) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-hanji px-4">
        <div className="space-y-3 text-center">
          <p className="text-sm font-semibold text-vermilion">Mã bộ từ không hợp lệ.</p>
          <Link to="/collections" className="text-sm font-medium text-ink underline">
            Quay về danh sách bộ từ
          </Link>
        </div>
      </main>
    );
  }

  const collection = collectionQuery.data;
  const words = wordsQuery.data ?? [];
  const isJa = collection?.language === 'JA';

  return (
    <main className="min-h-dvh bg-hanji px-4 py-6 sm:py-10">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        <Link
          to="/collections"
          className="inline-flex w-fit items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Danh sách bộ từ
        </Link>

        {collectionQuery.isPending ? (
          <div className="rounded-2xl border border-paper-line bg-white/70 p-8 text-center text-sm text-ink-muted">
            Đang tải bộ từ...
          </div>
        ) : collectionQuery.isError || !collection ? (
          <div
            role="alert"
            className="space-y-2 rounded-2xl border border-vermilion/30 bg-vermilion-soft p-6 text-center text-sm text-vermilion"
          >
            <p>
              {collectionQuery.error instanceof Error
                ? collectionQuery.error.message
                : 'Không tìm thấy bộ từ.'}
            </p>
            <Link to="/collections" className="inline-block font-semibold text-ink underline">
              Quay về danh sách bộ từ
            </Link>
          </div>
        ) : (
          <>
            <section className="space-y-4 rounded-2xl border border-paper-line bg-white/85 p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                    <span
                      className={`rounded-full px-2.5 py-0.5 ${
                        isJa ? 'bg-vermilion-soft text-vermilion' : 'bg-jade-soft text-jade'
                      }`}
                    >
                      <span className={isJa ? 'font-jp mr-1' : 'font-kr mr-1'}>
                        {isJa ? 'あ' : '한'}
                      </span>
                      {isJa ? 'Tiếng Nhật' : 'Tiếng Hàn'}
                    </span>
                    <span className="rounded-full bg-washi px-2.5 py-0.5 text-ink-muted">
                      {collection.collectionType === 'LESSON' ? 'Lesson' : 'Chủ đề'}
                    </span>
                    <span className="text-ink-muted">{collection.wordCount} từ</span>
                  </div>

                  <h1 className="text-2xl font-bold tracking-tight text-ink">{collection.title}</h1>
                  {collection.description && (
                    <p className="text-sm text-ink-muted">{collection.description}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowEditCollection(true)}
                  aria-label="Chỉnh sửa bộ từ"
                  className="shrink-0 rounded-xl border border-paper-line bg-washi p-2 text-ink-muted hover:text-ink"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Chế độ luyện tập
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { slug: 'flashcard', type: 'FLASHCARD', label: 'Flashcard', hint: 'Lật thẻ 3D', Icon: Layers },
                      { slug: 'multiple-choice', type: 'MULTIPLE_CHOICE', label: 'Trắc nghiệm', hint: '4 đáp án, 2 chiều', Icon: ListChecks },
                      { slug: 'fill-blank', type: 'FILL_BLANK', label: 'Điền từ', hint: 'Gõ chữ (IME)', Icon: Keyboard },
                      { slug: 'matching', type: 'MATCHING', label: 'Ghép từ', hint: 'Nối 4–6 cặp', Icon: Shuffle },
                      { slug: 'listening', type: 'LISTENING', label: 'Nghe', hint: 'Nghe phát âm', Icon: Headphones },
                    ] as const
                  ).map(({ slug, type, label, hint, Icon }) => {
                    const availability = getModeAvailability(type, words);
                    if (!availability.unlocked) {
                      return (
                        <div
                          key={slug}
                          className="flex flex-col gap-1 rounded-2xl border border-paper-line bg-washi/60 p-3 opacity-75"
                        >
                          <div className="flex items-center justify-between text-ink-muted">
                            <Icon className="h-4 w-4" />
                            <Lock className="h-3.5 w-3.5" />
                          </div>
                          <p className="text-sm font-semibold text-ink">{label}</p>
                          <p className="text-[11px] leading-snug text-amber-800">
                            {availability.reason}
                          </p>
                        </div>
                      );
                    }

                    return (
                      <Link
                        key={slug}
                        to={`/collections/${collection.id}/practice/${slug}`}
                        className={`flex flex-col gap-1 rounded-2xl border p-3 transition hover:border-ink/50 ${
                          isJa
                            ? 'border-vermilion/25 bg-vermilion-soft/45'
                            : 'border-jade/25 bg-jade-soft/50'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 ${isJa ? 'text-vermilion' : 'text-jade'}`}
                        />
                        <p className="text-sm font-semibold text-ink">{label}</p>
                        <p className="text-[11px] text-ink-muted">{hint}</p>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddWord(true)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-hanji hover:opacity-90 sm:flex-none"
                >
                  <Plus className="h-4 w-4" />
                  Thêm từ
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkImport(true)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-paper-line bg-washi px-4 py-2.5 text-sm font-semibold text-ink hover:bg-paper-line/60 sm:flex-none"
                >
                  <ClipboardPaste className="h-4 w-4" />
                  Dán / CSV
                </button>
                {words.length > 0 && (
                  <button
                    type="button"
                    onClick={() => triggerCsvDownload(collection.title, wordsToCsv(words))}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-paper-line bg-white px-3.5 py-2.5 text-sm font-semibold text-ink hover:bg-washi"
                  >
                    <Download className="h-4 w-4" />
                    Xuất CSV
                  </button>
                )}
              </div>
            </section>

            {notice && (
              <div
                role="status"
                className={`flex items-start justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  notice.tone === 'warning'
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-jade/30 bg-jade-soft text-jade'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {notice.tone === 'warning' && <AlertTriangle className="h-4 w-4 shrink-0" />}
                  {notice.text}
                </span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="font-semibold underline"
                >
                  Ẩn
                </button>
              </div>
            )}

            {words.length > 0 && (
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Tìm từ, cách đọc hoặc nghĩa..."
                  className="w-full rounded-xl border border-paper-line bg-white/85 py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
                />
              </div>
            )}

            {wordsQuery.isPending ? (
              <div className="rounded-2xl border border-paper-line bg-white/70 p-6 text-center text-sm text-ink-muted">
                Đang tải từ vựng...
              </div>
            ) : wordsQuery.isError ? (
              <div
                role="alert"
                className="flex items-center justify-center gap-2 rounded-2xl border border-vermilion/30 bg-vermilion-soft p-6 text-sm text-vermilion"
              >
                <AlertCircle className="h-4 w-4" />
                Không thể tải danh sách từ vựng.
              </div>
            ) : filteredWords.length === 0 ? (
              <div className="space-y-2 rounded-2xl border border-dashed border-paper-line bg-white/60 p-8 text-center">
                <p className="text-sm font-medium text-ink">
                  {searchText.trim()
                    ? 'Không tìm thấy từ nào phù hợp.'
                    : 'Bộ từ này chưa có từ nào.'}
                </p>
                {!searchText.trim() && (
                  <p className="text-xs text-ink-muted">
                    Bấm <strong>Thêm từ</strong> hoặc <strong>Dán nhiều dòng</strong> để bắt đầu.
                  </p>
                )}
              </div>
            ) : (
              <ul className="space-y-2.5">
                {filteredWords.map((word) => (
                  <li
                    key={word.id}
                    className={`rounded-2xl border p-4 shadow-xs ${
                      word.duplicate
                        ? 'border-amber-300 bg-amber-50/60'
                        : 'border-paper-line bg-white/85'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span
                            className={`text-xl font-bold text-ink ${
                              isJa ? 'font-jp' : 'font-kr'
                            }`}
                          >
                            {word.term}
                          </span>
                          {word.reading && (
                            <span
                              className={`text-sm text-ink-muted ${isJa ? 'font-jp' : ''}`}
                            >
                              {word.reading}
                            </span>
                          )}
                          {word.duplicate && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              <AlertTriangle className="h-3 w-3" />
                              Trùng từ
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-medium text-ink">{word.meaning}</p>
                        {word.exampleSentence && (
                          <p className="text-xs leading-relaxed text-ink-muted">
                            Ví dụ: {word.exampleSentence}
                          </p>
                        )}
                        {word.note && (
                          <p className="text-xs leading-relaxed text-ink-muted">
                            Ghi chú: {word.note}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Nghe ${word.term}`}
                          onClick={() =>
                            speakText(
                              isJa ? word.reading || word.term : word.term,
                              getSpeechLang(collection.language),
                            )
                          }
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-washi hover:text-ink"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Sửa ${word.term}`}
                          onClick={() => setEditingWord(word)}
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-washi hover:text-ink"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {confirmDeleteId === word.id ? (
                          <button
                            type="button"
                            onClick={() => deleteWordMutation.mutate(word.id)}
                            disabled={deleteWordMutation.isPending}
                            className="rounded-lg bg-vermilion px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                          >
                            Xoá?
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Xoá ${word.term}`}
                            onClick={() => setConfirmDeleteId(word.id)}
                            className="rounded-lg p-1.5 text-ink-muted hover:bg-vermilion-soft hover:text-vermilion"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {showAddWord && (
              <WordFormModal
                language={collection.language}
                existingWords={words}
                isSubmitting={createWordMutation.isPending}
                onClose={() => setShowAddWord(false)}
                onSubmit={async (payload) => {
                  await createWordMutation.mutateAsync(payload);
                }}
              />
            )}

            {editingWord && (
              <WordFormModal
                language={collection.language}
                existingWords={words}
                initial={editingWord}
                isSubmitting={updateWordMutation.isPending}
                onClose={() => setEditingWord(null)}
                onSubmit={async (payload) => {
                  await updateWordMutation.mutateAsync({ wordId: editingWord.id, payload });
                }}
              />
            )}

            {showBulkImport && (
              <BulkImportModal
                language={collection.language}
                existingWords={words}
                isSubmitting={batchMutation.isPending}
                onClose={() => setShowBulkImport(false)}
                onSubmit={async (payload) => {
                  await batchMutation.mutateAsync(payload);
                }}
              />
            )}

            {showEditCollection && (
              <CollectionFormModal
                initial={collection}
                isSubmitting={updateCollectionMutation.isPending}
                onClose={() => setShowEditCollection(false)}
                onSubmit={async (payload) => {
                  await updateCollectionMutation.mutateAsync(payload);
                }}
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}
