import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Lock } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FillBlankMode } from '../components/practice/FillBlankMode';
import { FlashcardMode } from '../components/practice/FlashcardMode';
import { ListeningMode } from '../components/practice/ListeningMode';
import { MatchingMode } from '../components/practice/MatchingMode';
import { MultipleChoiceMode } from '../components/practice/MultipleChoiceMode';
import { PracticeResult } from '../components/practice/PracticeResult';
import {
  type CreateAttemptPayload,
  type WordItem,
  createAttempt,
  fetchCollection,
  fetchWords,
} from '../lib/api';
import { type QuizType, getModeAvailability } from '../lib/practice';

const MODE_MAP: Record<string, { type: QuizType; title: string }> = {
  flashcard: { type: 'FLASHCARD', title: 'Flashcard' },
  'multiple-choice': { type: 'MULTIPLE_CHOICE', title: 'Trắc nghiệm' },
  'fill-blank': { type: 'FILL_BLANK', title: 'Điền từ' },
  matching: { type: 'MATCHING', title: 'Ghép từ' },
  listening: { type: 'LISTENING', title: 'Nghe' },
};

interface FinishedState {
  score: number;
  totalQuestions: number;
  durationSeconds: number;
  correctWordIds: number[];
  wrongWordIds: number[];
  wrongWords: WordItem[];
}

export function PracticePage() {
  const { id, mode } = useParams();
  const collectionId = Number(id);
  const modeInfo = mode ? MODE_MAP[mode] : undefined;
  const isValidParams = Number.isInteger(collectionId) && collectionId > 0 && Boolean(modeInfo);

  const [sessionKey, setSessionKey] = useState(0);
  const [retryWords, setRetryWords] = useState<WordItem[] | null>(null);
  const [finished, setFinished] = useState<FinishedState | null>(null);
  const [saveState, setSaveState] = useState<'saving' | 'saved' | 'error'>('saving');
  const [saveError, setSaveError] = useState<string | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const lastPayloadRef = useRef<CreateAttemptPayload | null>(null);

  const collectionQuery = useQuery({
    queryKey: ['collection', collectionId],
    queryFn: ({ signal }) => fetchCollection(collectionId, signal),
    enabled: isValidParams,
  });

  const wordsQuery = useQuery({
    queryKey: ['words', collectionId],
    queryFn: ({ signal }) => fetchWords(collectionId, signal),
    enabled: isValidParams,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: CreateAttemptPayload) => createAttempt(payload),
    onMutate: () => {
      setSaveState('saving');
      setSaveError(null);
    },
    onSuccess: () => {
      setSaveState('saved');
    },
    onError: (err) => {
      setSaveState('error');
      setSaveError(err instanceof Error ? err.message : 'Chưa lưu được kết quả lên máy chủ.');
    },
  });

  if (!isValidParams || !modeInfo) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-hanji px-4">
        <div className="space-y-3 text-center">
          <p className="text-sm font-semibold text-vermilion">Chế độ luyện tập không hợp lệ.</p>
          <Link to="/collections" className="text-sm font-medium text-ink underline">
            Quay về danh sách bộ từ
          </Link>
        </div>
      </main>
    );
  }

  const collection = collectionQuery.data;
  const allWords = wordsQuery.data ?? [];
  const targetWords = retryWords ?? allWords;

  function handleFinish(result: {
    correctWordIds: number[];
    wrongWordIds: number[];
    totalQuestions: number;
  }) {
    const durationSeconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    const uniqueWrongIds = Array.from(new Set(result.wrongWordIds));
    const wrongIdSet = new Set(uniqueWrongIds);
    const uniqueCorrectIds = Array.from(new Set(result.correctWordIds)).filter(
      (wordId) => !wrongIdSet.has(wordId),
    );
    const wrongWords = allWords.filter((word) => wrongIdSet.has(word.id));
    const score = uniqueCorrectIds.length;

    setFinished({
      score,
      totalQuestions: result.totalQuestions,
      durationSeconds,
      correctWordIds: uniqueCorrectIds,
      wrongWordIds: uniqueWrongIds,
      wrongWords,
    });

    const payload: CreateAttemptPayload = {
      collectionId,
      quizType: modeInfo!.type,
      score,
      totalQuestions: result.totalQuestions,
      durationSeconds,
      correctWordIds: uniqueCorrectIds,
      wrongWordIds: uniqueWrongIds,
    };
    lastPayloadRef.current = payload;
    saveMutation.mutate(payload);
  }

  function startSession(nextRetryWords: WordItem[] | null) {
    setRetryWords(nextRetryWords);
    setFinished(null);
    startedAtRef.current = Date.now();
    setSessionKey((prev) => prev + 1);
  }

  if (collectionQuery.isPending || wordsQuery.isPending) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-hanji px-4">
        <p className="text-sm text-ink-muted">Đang chuẩn bị bài luyện tập...</p>
      </main>
    );
  }

  if (collectionQuery.isError || wordsQuery.isError || !collection) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-hanji px-4">
        <div className="space-y-3 rounded-2xl border border-vermilion/30 bg-vermilion-soft p-6 text-center text-sm text-vermilion">
          <p>Không thể tải dữ liệu bài luyện tập.</p>
          <Link to={`/collections/${collectionId}`} className="inline-block font-semibold text-ink underline">
            Quay về bộ từ
          </Link>
        </div>
      </main>
    );
  }

  const availability = getModeAvailability(modeInfo.type, allWords);

  return (
    <main className="min-h-dvh bg-hanji px-4 py-6 sm:py-10">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-5">
        <header className="flex items-center justify-between gap-3">
          <Link
            to={`/collections/${collectionId}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {collection.title}
          </Link>
          <span className="rounded-full bg-washi px-3 py-1 text-xs font-semibold text-ink">
            {modeInfo.title}
            {retryWords ? ' · Ôn từ sai' : ''}
          </span>
        </header>

        {!availability.unlocked ? (
          <section className="space-y-3 rounded-3xl border border-amber-300 bg-amber-50 p-6 text-center">
            <Lock className="mx-auto h-7 w-7 text-amber-800" />
            <h1 className="text-lg font-bold text-ink">Chế độ này chưa mở khoá</h1>
            <p className="text-sm text-amber-900">{availability.reason}</p>
            <Link
              to={`/collections/${collectionId}`}
              className="inline-flex items-center justify-center rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-hanji hover:opacity-90"
            >
              Quay lại thêm từ
            </Link>
          </section>
        ) : finished ? (
          <PracticeResult
            collectionId={collectionId}
            language={collection.language}
            score={finished.score}
            totalQuestions={finished.totalQuestions}
            durationSeconds={finished.durationSeconds}
            wrongWords={finished.wrongWords}
            saveState={saveState}
            saveError={saveError}
            onRetrySave={() => {
              if (lastPayloadRef.current) {
                saveMutation.mutate(lastPayloadRef.current);
              }
            }}
            onRetryWrong={() => startSession(finished.wrongWords)}
            onRestartAll={() => startSession(null)}
          />
        ) : modeInfo.type === 'FLASHCARD' ? (
          <FlashcardMode
            key={sessionKey}
            words={targetWords}
            language={collection.language}
            onFinish={handleFinish}
          />
        ) : modeInfo.type === 'MULTIPLE_CHOICE' ? (
          <MultipleChoiceMode
            key={sessionKey}
            words={targetWords}
            poolWords={allWords}
            language={collection.language}
            onFinish={handleFinish}
          />
        ) : modeInfo.type === 'FILL_BLANK' ? (
          <FillBlankMode
            key={sessionKey}
            words={targetWords}
            language={collection.language}
            onFinish={handleFinish}
          />
        ) : modeInfo.type === 'LISTENING' ? (
          <ListeningMode
            key={sessionKey}
            words={targetWords}
            poolWords={allWords}
            language={collection.language}
            onFinish={handleFinish}
          />
        ) : (
          <MatchingMode
            key={sessionKey}
            words={targetWords}
            language={collection.language}
            onFinish={handleFinish}
          />
        )}
      </div>
    </main>
  );
}
