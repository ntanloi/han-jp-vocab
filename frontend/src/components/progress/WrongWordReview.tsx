import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  RotateCcw,
  RotateCw,
  Trophy,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type WordReviewResultPayload, type WrongWordItem, saveWordReview } from '../../lib/api';
import { shuffleArray } from '../../lib/practice';

interface WrongWordReviewProps {
  words: WrongWordItem[];
  onClose: () => void;
}

export function WrongWordReview({ words, onClose }: WrongWordReviewProps) {
  const queryClient = useQueryClient();
  const [deckKey, setDeckKey] = useState(0);
  const deck = useMemo(() => shuffleArray(words), [words, deckKey]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<WordReviewResultPayload[]>([]);
  const [stillWrong, setStillWrong] = useState<WrongWordItem[]>([]);
  const [finished, setFinished] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const lastResultsRef = useRef<WordReviewResultPayload[]>([]);

  const saveMutation = useMutation({
    mutationFn: (payload: WordReviewResultPayload[]) => saveWordReview(payload),
    onMutate: () => setSaveState('saving'),
    onSuccess: () => {
      setSaveState('saved');
      void queryClient.invalidateQueries({ queryKey: ['progress-overview'] });
    },
    onError: () => setSaveState('error'),
  });

  useEffect(() => {
    if (finished) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.code === 'Space') {
        event.preventDefault();
        setFlipped((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [finished]);

  if (finished) {
    const rememberedCount = results.filter((r) => r.correct).length;
    const total = results.length;
    const percent = total > 0 ? Math.round((rememberedCount / total) * 100) : 0;

    return (
      <div className="space-y-4">
        <section className="space-y-3 rounded-3xl border border-paper-line bg-white/90 p-6 text-center shadow-xs">
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
              percent >= 80 ? 'bg-jade-soft text-jade' : 'bg-vermilion-soft text-vermilion'
            }`}
          >
            <Trophy className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-ink">Hoàn thành ôn từ sai!</h2>
          <p className="text-3xl font-bold text-ink">
            {rememberedCount} / {total}{' '}
            <span className="text-base font-medium text-ink-muted">({percent}%)</span>
          </p>

          <div className="text-xs">
            {saveState === 'saving' && (
              <span className="inline-flex items-center gap-1.5 text-ink-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Đang cập nhật tiến độ...
              </span>
            )}
            {saveState === 'saved' && (
              <span className="inline-flex items-center gap-1.5 text-jade">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Đã cập nhật kết quả ôn tập
              </span>
            )}
            {saveState === 'error' && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-vermilion-soft px-3 py-1.5 text-vermilion">
                <AlertCircle className="h-3.5 w-3.5" />
                <span>Chưa lưu được kết quả.</span>
                <button
                  type="button"
                  onClick={() => saveMutation.mutate(lastResultsRef.current)}
                  className="font-semibold underline"
                >
                  Thử lại
                </button>
              </div>
            )}
          </div>
        </section>

        {stillWrong.length > 0 && (
          <section className="rounded-2xl border border-paper-line bg-white/85 p-4">
            <h3 className="mb-2 text-sm font-bold text-ink">
              Vẫn chưa nhớ ({stillWrong.length} từ)
            </h3>
            <ul className="divide-y divide-paper-line/70 text-sm">
              {stillWrong.map((item) => (
                <li key={item.wordId} className="flex items-baseline justify-between gap-3 py-2">
                  <span
                    className={`font-bold text-ink ${
                      item.language === 'JA' ? 'font-jp' : 'font-kr'
                    }`}
                  >
                    {item.term}
                  </span>
                  <span className="text-xs text-ink-muted">{item.meaning}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setFlipped(false);
              setResults([]);
              setStillWrong([]);
              setFinished(false);
              setSaveState('idle');
              setDeckKey((prev) => prev + 1);
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-vermilion px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" />
            Ôn lại lượt nữa
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex w-full items-center justify-center rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji hover:opacity-90"
          >
            Quay về trang tiến độ
          </button>
        </div>
      </div>
    );
  }

  const current = deck[index];
  if (!current) {
    return null;
  }
  const isJa = current.language === 'JA';

  function mark(remembered: boolean) {
    const nextResults = [...results, { wordId: current.wordId, correct: remembered }];
    const nextWrong = remembered ? stillWrong : [...stillWrong, current];

    if (index + 1 >= deck.length) {
      setResults(nextResults);
      setStillWrong(nextWrong);
      setFinished(true);
      lastResultsRef.current = nextResults;
      saveMutation.mutate(nextResults);
      return;
    }

    setResults(nextResults);
    setStillWrong(nextWrong);
    setFlipped(false);
    setIndex((prev) => prev + 1);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
        <span>
          Thẻ {index + 1} / {deck.length}
        </span>
        <button type="button" onClick={onClose} className="underline underline-offset-2 hover:text-ink">
          Dừng ôn
        </button>
      </div>

      <div className="flip-scene">
        <button
          type="button"
          onClick={() => setFlipped((prev) => !prev)}
          className={`flip-card block h-72 w-full cursor-pointer text-center ${
            flipped ? 'flip-card-flipped' : ''
          }`}
        >
          <div className="flip-face absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl border border-paper-line bg-white p-6 shadow-sm">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                isJa ? 'bg-vermilion-soft text-vermilion' : 'bg-jade-soft text-jade'
              }`}
            >
              {isJa ? 'Tiếng Nhật' : 'Tiếng Hàn'} · {current.collectionTitle}
            </span>
            <span
              className={`text-4xl font-bold tracking-wide text-ink sm:text-5xl ${
                isJa ? 'font-jp' : 'font-kr'
              }`}
            >
              {current.term}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <RotateCw className="h-3.5 w-3.5" />
              Chạm để lật xem nghĩa
            </span>
          </div>

          <div className="flip-face flip-face-back absolute inset-0 flex flex-col items-center justify-center gap-2.5 rounded-3xl border border-paper-line bg-washi p-6 shadow-sm">
            {current.reading && (
              <p className={`text-base font-medium text-ink-muted ${isJa ? 'font-jp' : ''}`}>
                {current.reading}
              </p>
            )}
            <p className="text-2xl font-bold text-ink">{current.meaning}</p>
            <p className="text-xs text-ink-muted">
              Trước đó: Sai {current.wrongCount} · Đúng {current.correctCount}
            </p>
          </div>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => mark(false)}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-vermilion/40 bg-vermilion-soft px-4 py-3 text-sm font-semibold text-vermilion hover:bg-vermilion hover:text-white"
        >
          <X className="h-4 w-4" />
          Chưa nhớ
        </button>
        <button
          type="button"
          onClick={() => mark(true)}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-jade/40 bg-jade-soft px-4 py-3 text-sm font-semibold text-jade hover:bg-jade hover:text-white"
        >
          <Check className="h-4 w-4" />
          Đã nhớ
        </button>
      </div>
    </div>
  );
}
