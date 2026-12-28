import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type HangulEntry, type HangulGroup, getHangulByGroup } from '../../data/hangulData';
import { type KanaResultPayload, saveKanaResults } from '../../lib/api';
import { shuffleArray } from '../../lib/practice';
import { isSpeechSupported, speakText } from '../../lib/speech';
import { ConfettiBurst } from '../ConfettiBurst';

type HangulQuizMode = 'READ' | 'LISTEN';

interface HangulQuestion {
  entry: HangulEntry;
  options: HangulEntry[];
}

function buildQuestions(target: HangulEntry[], pool: HangulEntry[]): HangulQuestion[] {
  return target.map((entry) => {
    const usedChars = new Set<string>([entry.char]);
    const distractors: HangulEntry[] = [];
    for (const candidate of shuffleArray(pool)) {
      if (usedChars.has(candidate.char) || candidate.roman === entry.roman) {
        continue;
      }
      usedChars.add(candidate.char);
      distractors.push(candidate);
      if (distractors.length === 3) {
        break;
      }
    }
    return {
      entry,
      options: shuffleArray([entry, ...distractors]),
    };
  });
}

export function HangulPracticeMode() {
  const queryClient = useQueryClient();
  const [group, setGroup] = useState<HangulGroup | 'all'>('basic_vowel');
  const [mode, setMode] = useState<HangulQuizMode>('READ');
  const [started, setStarted] = useState(false);
  const [targetEntries, setTargetEntries] = useState<HangulEntry[]>([]);
  const [index, setIndex] = useState(0);
  const [selectedChar, setSelectedChar] = useState<string | null>(null);
  const [results, setResults] = useState<KanaResultPayload[]>([]);
  const [wrongEntries, setWrongEntries] = useState<HangulEntry[]>([]);
  const [finished, setFinished] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const lastResultsRef = useRef<KanaResultPayload[]>([]);

  const pool = useMemo(() => getHangulByGroup(group), [group]);
  const questions = useMemo(
    () => (started ? buildQuestions(targetEntries, pool.length >= 4 ? pool : getHangulByGroup('all')) : []),
    [started, targetEntries, pool],
  );

  const saveMutation = useMutation({
    mutationFn: (payload: KanaResultPayload[]) => saveKanaResults(payload),
    onMutate: () => setSaveState('saving'),
    onSuccess: () => {
      setSaveState('saved');
      void queryClient.invalidateQueries({ queryKey: ['kana-progress'] });
      void queryClient.invalidateQueries({ queryKey: ['progress-overview'] });
    },
    onError: () => setSaveState('error'),
  });

  useEffect(() => {
    if (!started || finished || mode !== 'LISTEN') {
      return;
    }
    const q = questions[index];
    if (!q) {
      return;
    }
    const res = speakText(q.entry.speechText, 'ko-KR');
    setSpeechError(res.ok ? null : res.reason ?? null);
  }, [started, finished, mode, index, questions]);

  function begin(custom?: HangulEntry[]) {
    const chosen = custom ?? shuffleArray(pool);
    setTargetEntries(chosen);
    setIndex(0);
    setSelectedChar(null);
    setResults([]);
    setWrongEntries([]);
    setFinished(false);
    setSpeechError(null);
    setSaveState('idle');
    setStarted(true);
  }

  function finish(finalResults: KanaResultPayload[], finalWrong: HangulEntry[]) {
    setResults(finalResults);
    setWrongEntries(finalWrong);
    setFinished(true);
    lastResultsRef.current = finalResults;
    if (finalResults.length > 0) {
      saveMutation.mutate(finalResults);
    }
  }

  if (!started) {
    return (
      <div className="space-y-5 rounded-3xl border border-paper-line bg-white/85 p-5 shadow-xs">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-ink">Chế độ luyện tập</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'READ', title: 'Nhìn chữ chọn âm', desc: 'Jamo → phiên âm' },
                { id: 'LISTEN', title: 'Nghe âm chọn chữ', desc: 'Nghe → chọn jamo' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`rounded-2xl border p-3 text-left transition ${
                  mode === opt.id
                    ? 'border-jade bg-jade-soft text-jade'
                    : 'border-paper-line bg-hanji text-ink hover:bg-washi'
                }`}
              >
                <p className="text-sm font-bold">{opt.title}</p>
                <p className="text-[11px] opacity-80">{opt.desc}</p>
              </button>
            ))}
          </div>
          {mode === 'LISTEN' && !isSpeechSupported() && (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Thiết bị hiện tại chưa hỗ trợ Web Speech API — bạn có thể luyện chế độ Nhìn chữ chọn âm.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-ink">Nhóm chữ cái</p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'basic_vowel', label: 'Nguyên âm cơ bản (10)' },
                { id: 'basic_consonant', label: 'Phụ âm cơ bản (14)' },
                { id: 'double_consonant', label: 'Phụ âm căng (5)' },
                { id: 'compound_vowel', label: 'Nguyên âm ghép (11)' },
                { id: 'all', label: 'Tất cả (40)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setGroup(opt.id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  group === opt.id
                    ? 'border-ink bg-ink text-hanji'
                    : 'border-paper-line bg-white text-ink-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => begin()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-jade px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
        >
          Bắt đầu luyện ({pool.length} chữ)
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (finished) {
    const score = results.filter((r) => r.correct).length;
    const total = results.length;
    const percent = total > 0 ? Math.round((score / total) * 100) : 0;

    return (
      <div className="space-y-4">
        {total > 0 && percent === 100 && <ConfettiBurst />}
        <section className="space-y-3 rounded-3xl border border-paper-line bg-white/90 p-6 text-center shadow-xs">
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
              percent >= 80 ? 'bg-jade-soft text-jade' : 'bg-vermilion-soft text-vermilion'
            }`}
          >
            <Trophy className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-ink">Hoàn thành luyện Hangul!</h2>
          <p className="text-3xl font-bold text-ink">
            {score} / {total}{' '}
            <span className="text-base font-medium text-ink-muted">({percent}%)</span>
          </p>

          <div className="text-xs">
            {saveState === 'saving' && (
              <span className="inline-flex items-center gap-1.5 text-ink-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Đang lưu tiến độ...
              </span>
            )}
            {saveState === 'saved' && (
              <span className="inline-flex items-center gap-1.5 text-jade">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Đã lưu tiến độ Hangul
              </span>
            )}
            {saveState === 'error' && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-vermilion-soft px-3 py-1.5 text-vermilion">
                <AlertCircle className="h-3.5 w-3.5" />
                <span>Chưa lưu được tiến độ.</span>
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

        {wrongEntries.length > 0 && (
          <section className="rounded-2xl border border-paper-line bg-white/85 p-4">
            <h3 className="mb-2 text-sm font-bold text-ink">
              Chữ cần ôn lại ({wrongEntries.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {wrongEntries.map((item) => (
                <span
                  key={item.char}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-vermilion-soft px-3 py-1.5 text-sm font-bold text-vermilion"
                >
                  <span className="font-kr text-lg">{item.char}</span>
                  <span className="text-xs font-medium text-ink">({item.roman})</span>
                </span>
              ))}
            </div>
          </section>
        )}

        <div className="space-y-2.5">
          {wrongEntries.length > 0 && (
            <button
              type="button"
              onClick={() => begin(wrongEntries)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-vermilion px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" />
              Luyện lại chữ sai ({wrongEntries.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setStarted(false)}
            className="inline-flex w-full items-center justify-center rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji hover:opacity-90"
          >
            Chọn lại chế độ luyện
          </button>
        </div>
      </div>
    );
  }

  const question = questions[index];
  if (!question) {
    return null;
  }

  const answered = selectedChar !== null;
  const isCorrect = selectedChar === question.entry.char;

  function choose(option: HangulEntry) {
    if (answered) {
      return;
    }
    setSelectedChar(option.char);
    const ok = option.char === question.entry.char;
    setResults((prev) => [
      ...prev,
      { kanaChar: question.entry.char, scriptType: 'HANGUL', correct: ok },
    ]);
    if (!ok) {
      setWrongEntries((prev) => [...prev, question.entry]);
    }
  }

  function handleNext() {
    if (index + 1 >= questions.length) {
      finish(results, wrongEntries);
      return;
    }
    setSelectedChar(null);
    setIndex((prev) => prev + 1);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
        <span>
          Câu {index + 1} / {questions.length}
        </span>
        <button
          type="button"
          onClick={() => setStarted(false)}
          className="underline underline-offset-2 hover:text-ink"
        >
          Đổi chế độ
        </button>
      </div>

      <section className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-paper-line bg-white/90 px-5 py-8 text-center shadow-xs">
        {mode === 'READ' ? (
          <>
            <span className="font-kr text-6xl font-bold text-ink">{question.entry.char}</span>
            <span className="text-xs text-ink-muted">{question.entry.name}</span>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => {
                const res = speakText(question.entry.speechText, 'ko-KR');
                setSpeechError(res.ok ? null : res.reason ?? null);
              }}
              aria-label="Nghe lại âm"
              className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-jade text-white shadow-sm hover:opacity-90"
            >
              <Volume2 className="h-9 w-9" />
            </button>
            <p className="text-xs text-ink-muted">Bấm loa để nghe lại âm tiết mẫu</p>
            {speechError && <p className="text-xs text-amber-800">{speechError}</p>}
          </>
        )}
      </section>

      <div className="grid grid-cols-2 gap-2.5">
        {question.options.map((option) => {
          const isTarget = option.char === question.entry.char;
          const isChosen = option.char === selectedChar;
          let style = 'border-paper-line bg-white text-ink hover:border-ink/40';
          if (answered) {
            if (isTarget) {
              style = 'border-jade bg-jade-soft text-jade';
            } else if (isChosen) {
              style = 'border-vermilion bg-vermilion-soft text-vermilion';
            } else {
              style = 'border-paper-line/70 bg-white/60 text-ink-muted opacity-65';
            }
          }

          return (
            <button
              key={option.char}
              type="button"
              disabled={answered}
              onClick={() => choose(option)}
              className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-2xl border p-3 transition ${style}`}
            >
              <span className={mode === 'LISTEN' ? 'font-kr text-3xl font-bold' : 'text-lg font-bold'}>
                {mode === 'LISTEN' ? option.char : option.roman}
              </span>
              {answered && isTarget && <CheckCircle2 className="h-4 w-4" />}
              {answered && !isTarget && isChosen && <XCircle className="h-4 w-4" />}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="space-y-2">
          <p className="text-center text-xs text-ink-muted">
            <span className="font-kr font-bold text-ink">{question.entry.char}</span> ={' '}
            <span className="font-semibold text-jade">{question.entry.roman}</span> (
            {question.entry.sample})
          </p>
          <button
            type="button"
            onClick={handleNext}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white hover:opacity-90 ${
              isCorrect ? 'bg-jade' : 'bg-ink'
            }`}
          >
            {index + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
