import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CollectionFormModal } from '../components/CollectionFormModal';
import {
  type CollectionPayload,
  type Language,
  type VocabCollection,
  createCollection,
  deleteCollection,
  fetchCollections,
  updateCollection,
} from '../lib/api';

type LanguageFilter = 'ALL' | Language;

function parseLanguageFilter(raw: string | null): LanguageFilter {
  if (raw === 'JA' || raw === 'KO') {
    return raw;
  }
  return 'ALL';
}

export function CollectionsPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchText, setSearchText] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingItem, setEditingItem] = useState<VocabCollection | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const languageFilter = parseLanguageFilter(searchParams.get('language'));

  const collectionsQuery = useQuery({
    queryKey: ['collections', languageFilter],
    queryFn: ({ signal }) =>
      fetchCollections(
        { language: languageFilter === 'ALL' ? undefined : languageFilter },
        signal,
      ),
  });

  const filteredCollections = useMemo(() => {
    const list = collectionsQuery.data ?? [];
    const normalized = searchText.trim().toLowerCase();
    if (!normalized) {
      return list;
    }
    return list.filter(
      (item) =>
        item.title.toLowerCase().includes(normalized) ||
        (item.description ?? '').toLowerCase().includes(normalized),
    );
  }, [collectionsQuery.data, searchText]);

  const createMutation = useMutation({
    mutationFn: (payload: CollectionPayload) => createCollection(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['collections'] });
      setShowCreateModal(false);
      setActionError(null);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: CollectionPayload }) =>
      updateCollection(id, payload),
    onSuccess: (_updated, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['collections'] });
      void queryClient.invalidateQueries({ queryKey: ['collection', variables.id] });
      setEditingItem(null);
      setActionError(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCollection(id),
    onSuccess: (_void, id) => {
      void queryClient.invalidateQueries({ queryKey: ['collections'] });
      queryClient.removeQueries({ queryKey: ['collection', id] });
      queryClient.removeQueries({ queryKey: ['words', id] });
      setConfirmDeleteId(null);
      setActionError(null);
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'Không thể xoá bộ từ.');
    },
  });

  function setFilter(next: LanguageFilter) {
    if (next === 'ALL') {
      setSearchParams({});
    } else {
      setSearchParams({ language: next });
    }
  }

  return (
    <main className="min-h-dvh bg-hanji px-4 py-6 sm:py-10">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Trang chủ
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Bộ từ của bạn</h1>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-hanji transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Tạo bộ từ
          </button>
        </header>

        <section className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Tìm theo tên hoặc mô tả bộ từ..."
              className="w-full rounded-xl border border-paper-line bg-white/85 py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: 'ALL', label: 'Tất cả' },
                { key: 'JA', label: 'Tiếng Nhật' },
                { key: 'KO', label: 'Tiếng Hàn' },
              ] as const
            ).map((tab) => {
              const active = languageFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? tab.key === 'JA'
                        ? 'border-vermilion bg-vermilion-soft text-vermilion'
                        : tab.key === 'KO'
                          ? 'border-jade bg-jade-soft text-jade'
                          : 'border-ink bg-ink text-hanji'
                      : 'border-paper-line bg-white/80 text-ink-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </section>

        {actionError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-vermilion/30 bg-vermilion-soft px-3.5 py-2.5 text-xs text-vermilion"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {collectionsQuery.isPending ? (
          <div className="rounded-2xl border border-paper-line bg-white/70 p-8 text-center text-sm text-ink-muted">
            Đang tải danh sách bộ từ...
          </div>
        ) : collectionsQuery.isError ? (
          <div
            role="alert"
            className="rounded-2xl border border-vermilion/30 bg-vermilion-soft/70 p-6 text-center text-sm text-vermilion"
          >
            {collectionsQuery.error instanceof Error
              ? collectionsQuery.error.message
              : 'Không thể tải danh sách bộ từ.'}
          </div>
        ) : filteredCollections.length === 0 ? (
          <div className="space-y-3 rounded-2xl border border-dashed border-paper-line bg-white/60 p-8 text-center">
            <p className="text-sm font-medium text-ink">
              {searchText.trim()
                ? 'Không tìm thấy bộ từ phù hợp.'
                : 'Bạn chưa có bộ từ nào ở mục này.'}
            </p>
            {!searchText.trim() && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-hanji hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                Tạo bộ từ đầu tiên
              </button>
            )}
          </div>
        ) : (
          <ul className="space-y-3">
            {filteredCollections.map((item) => {
              const isJa = item.language === 'JA';
              return (
                <li
                  key={item.id}
                  className="rounded-2xl border border-paper-line bg-white/85 p-4 shadow-xs transition hover:border-ink/30"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Link to={`/collections/${item.id}`} className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                        <span
                          className={`rounded-full px-2.5 py-0.5 ${
                            isJa
                              ? 'bg-vermilion-soft text-vermilion'
                              : 'bg-jade-soft text-jade'
                          }`}
                        >
                          <span className={isJa ? 'font-jp mr-1' : 'font-kr mr-1'}>
                            {isJa ? 'あ' : '한'}
                          </span>
                          {isJa ? 'Tiếng Nhật' : 'Tiếng Hàn'}
                        </span>
                        <span className="rounded-full bg-washi px-2.5 py-0.5 text-ink-muted">
                          {item.collectionType === 'LESSON' ? 'Lesson' : 'Chủ đề'}
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <h2 className="truncate text-base font-bold text-ink">{item.title}</h2>
                        {item.description && (
                          <p className="line-clamp-2 text-xs text-ink-muted">{item.description}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                        <span className="font-semibold text-ink">{item.wordCount} từ</span>
                        {item.practiceUnlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-jade-soft px-2.5 py-0.5 font-medium text-jade">
                            <Unlock className="h-3 w-3" />
                            {item.multipleChoiceUnlocked
                              ? 'Đã mở khoá luyện tập'
                              : 'Thiếu nghĩa khác nhau cho trắc nghiệm'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-800">
                            <Lock className="h-3 w-3" />
                            Còn thiếu {item.wordsNeeded} từ
                          </span>
                        )}
                      </div>
                    </Link>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Sửa ${item.title}`}
                        onClick={() => setEditingItem(item)}
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-washi hover:text-ink"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      {confirmDeleteId === item.id ? (
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(item.id)}
                          disabled={deleteMutation.isPending}
                          className="rounded-lg bg-vermilion px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                        >
                          Xoá?
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Xoá ${item.title}`}
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-vermilion-soft hover:text-vermilion"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}

                      <Link
                        to={`/collections/${item.id}`}
                        aria-label={`Mở ${item.title}`}
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-washi hover:text-ink"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {showCreateModal && (
        <CollectionFormModal
          defaultLanguage={languageFilter === 'KO' ? 'KO' : 'JA'}
          isSubmitting={createMutation.isPending}
          onClose={() => setShowCreateModal(false)}
          onSubmit={async (payload) => {
            await createMutation.mutateAsync(payload);
          }}
        />
      )}

      {editingItem && (
        <CollectionFormModal
          initial={editingItem}
          isSubmitting={updateMutation.isPending}
          onClose={() => setEditingItem(null)}
          onSubmit={async (payload) => {
            await updateMutation.mutateAsync({ id: editingItem.id, payload });
          }}
        />
      )}
    </main>
  );
}
