import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  type KanaEntry,
  type KanaGroup,
  type KanaScript,
  getKanaByGroup,
  getKanaChar,
} from '../../data/kanaData';
import { type KanaResultPayload, saveKanaResults } from '../../lib/api';
import { shuffleArray } from '../../lib/practice';
import { isSpeechSupported, speakJapanese } from '../../lib/speech';
import { ConfettiBurst } from '../ConfettiBurst';

type KanaQuizMode = 'READ' | 'LISTEN' | 'PAIR';

interface KanaQuizQuestion {
  entry: KanaEntry;
  options: KanaEntry[];
}

interface KanaPracticeModeProps {
  defaultScript: KanaScript;
}

function buildQuizQuestions(target: KanaEntry[], pool: KanaEntry[]): KanaQuizQuestion[] {
  return target.map((entry) => {
    const usedRomaji = new Set<string>([entry.romaji]);
    const distractors: KanaEntry[] = [];
    for (const candidate of shuffleArray(pool)) {
      if (usedRomaji.has(candidate.romaji)) {
        continue;
      }
      usedRomaji.add(candidate.romaji);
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

function splitKanaPairRounds(entries: KanaEntry[]): KanaEntry[][] {
  const uniqueRomajiEntries: KanaEntry[] = [];
  const usedRomaji = new Set<string>();
  for (const item of shuffleArray(entries)) {
    if (usedRomaji.has(item.romaji)) {
      continue;
    }
    usedRomaji.add(item.romaji);
    uniqueRomajiEntries.push(item);
  }
  const rounds: KanaEntry[][] = [];
  for (let i = 0; i < uniqueRomajiEntries.length; i += 5) {
    const slice = uniqueRomajiEntries.slice(i, i + 5);
    if (slice.length >= 2) {
      rounds.push(slice);
    }
  }
  return rounds;
}

export function KanaPracticeMode({ defaultScript }: KanaPracticeModeProps) {
  const queryClient = useQueryClient();
  const [script, setScript] = useState<KanaScript>(defaultScript);
  const [group, setGroup] = useState<KanaGroup | 'all'>('basic');
  const [mode, setMode] = useState<KanaQuizMode>('READ');
  const [limit, setLimit] = useState<10 | 20 | 0>(10);

  const [started, setStarted] = useState(false);
  const [targetEntries, setTargetEntries] = useState<KanaEntry[]>([]);
  const [index, setIndex] = useState(0);
  const [selectedRomaji, setSelectedRomaji] = useState<string | null>(null);
  const [results, setResults] = useState<KanaResultPayload[]>([]);
  const [wrongEntries, setWrongEntries] = useState<KanaEntry[]>([]);
  const [finished, setFinished] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);

  // State for PAIR mode
  const [pairRoundIndex, setPairRoundIndex] = useState(0);
  const [selectedHira, setSelectedHira] = useState<string | null>(null);
  const [selectedKata, setSelectedKata] = useState<string | null>(null);
  const [matchedHira, setMatchedHira] = useState<string[]>([]);
  const [pairMismatch, setPairMismatch] = useState<{ hira: string; kata: string } | null>(null);
  const [pairWrongSet, setPairWrongSet] = useState<Set<string>>(() => new Set());
  const timerRef = useRef<number | null>(null);

  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const lastSavedRef = useRef<KanaResultPayload[]>([]);

  const saveMutation = useMutation({
    mutationFn: (payload: KanaResultPayload[]) => saveKanaResults(payload),
    onMutate: () => setSaveState('saving'),
    onSuccess: () => {
      setSaveState('saved');
      void queryClient.invalidateQueries({ queryKey: ['kana-progress'] });
    },
    onError: () => setSaveState('error'),
  });

  const pool = useMemo(() => getKanaByGroup(group), [group]);

  const quizQuestions = useMemo(
    () => (started && mode !== 'PAIR' ? buildQuizQuestions(targetEntries, pool) : []),
    [started, mode, targetEntries, pool],
  );

  const pairRounds = useMemo(
    () => (started && mode === 'PAIR' ? splitKanaPairRounds(targetEntries) : []),
    [started, mode, targetEntries],
  );

  const currentPairRound = pairRounds[pairRoundIndex] ?? [];
  const shuffledHira = useMemo(() => shuffleArray(currentPairRound), [currentPairRound]);
  const shuffledKata = useMemo(() => shuffleArray(currentPairRound), [currentPairRound]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!started || finished || mode !== 'LISTEN') {
      return;
    }
    const question = quizQuestions[index];
    if (!question) {
      return;
    }
    const res = speakJapanese(getKanaChar(question.entry, script));
    setSpeechError(res.ok ? null : res.reason ?? null);
  }, [started, finished, mode, index, quizQuestions, script]);

  function beginSession(customEntries?: KanaEntry[]) {
    const source = customEntries ?? shuffleArray(pool);
    const chosen = customEntries ? source : limit > 0 ? source.slice(0, limit) : source;
    setTargetEntries(chosen);
    setIndex(0);
    setSelectedRomaji(null);
    setResults([]);
    setWrongEntries([]);
    setFinished(false);
    setSpeechError(null);
    setSaveState('idle');

    setPairRoundIndex(0);
    setSelectedHira(null);
    setSelectedKata(null);
    setMatchedHira([]);
    setPairMismatch(null);
    setPairWrongSet(new Set());
    setStarted(true);
  }

  function finishSession(finalResults: KanaResultPayload[], finalWrong: KanaEntry[]) {
    setResults(finalResults);
    setWrongEntries(finalWrong);
    setFinished(true);
    lastSavedRef.current = finalResults;
    if (finalResults.length > 0) {
      saveMutation.mutate(finalResults);
    }
  }

  if (!started) {
    return (
      <div className="space-y-5 rounded-3xl border border-paper-line bg-white/85 p-5 shadow-xs">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-ink">Chế độ luyện tập</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(
              [
                { id: 'READ', title: 'Nhìn chữ chọn âm', desc: 'Đọc kana → chọn romaji' },
                { id: 'LISTEN', title: 'Nghe âm chọn chữ', desc: 'Phát âm → chọn kana' },
                { id: 'PAIR', title: 'Ghép cặp', desc: 'Hiragana ↔ Katakana' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`rounded-2xl border p-3 text-left transition ${
                  mode === opt.id
                    ? 'border-vermilion bg-vermilion-soft text-vermilion'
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
              Thiết bị hiện tại chưa hỗ trợ Web Speech API — bạn có thể chuyển sang chế độ Nhìn chữ hoặc Ghép cặp.
            </p>
          )}
        </div>

        {mode !== 'PAIR' && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink">Bảng chữ cái</p>
            <div className="grid grid-cols-2 gap-2">
              {(['HIRAGANA', 'KATAKANA'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setScript(item)}
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                    script === item
                      ? 'border-ink bg-ink text-hanji'
                      : 'border-paper-line bg-white text-ink-muted hover:text-ink'
                  }`}
                >
                  {item === 'HIRAGANA' ? 'Hiragana (あ)' : 'Katakana (ア)'}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-semibold text-ink">Nhóm âm</p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'basic', label: 'Cơ bản (46)' },
                { id: 'dakuon', label: 'Đục & bán đục (25)' },
                { id: 'yoon', label: 'Âm ghép (33)' },
                { id: 'all', label: 'Tất cả (104)' },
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

        <div className="space-y-2">
          <p className="text-xs font-semibold text-ink">Số lượng mỗi lượt</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { value: 10, label: '10 chữ' },
                { value: 20, label: '20 chữ' },
                { value: 0, label: 'Tất cả' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setLimit(opt.value)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  limit === opt.value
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
          onClick={() => beginSession()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-vermilion px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
        >
          Bắt đầu luyện
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (finished) {
    const score = results.filter((r) => r.correct).length;
    const total = mode === 'PAIR' ? Math.round(results.length / 2) : results.length;
    const displayScore =
      mode === 'PAIR' ? Math.max(0, total - wrongEntries.length) : score;
    const percent = total > 0 ? Math.round((displayScore / total) * 100) : 0;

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
          <h2 className="text-xl font-bold text-ink">Hoàn thành luyện kana!</h2>
          <p className="text-3xl font-bold text-ink">
            {displayScore} / {total}{' '}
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
                Đã lưu tiến độ bảng chữ cái
              </span>
            )}
            {saveState === 'error' && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-vermilion-soft px-3 py-1.5 text-vermilion">
                <AlertCircle className="h-3.5 w-3.5" />
                <span>Chưa lưu được tiến độ.</span>
                <button
                  type="button"
                  onClick={() => saveMutation.mutate(lastSavedRef.current)}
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
                  key={`${item.hiragana}-${item.katakana}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-vermilion-soft px-3 py-1.5 text-sm font-bold text-vermilion"
                >
                  <span className="font-jp">
                    {mode === 'PAIR'
                      ? `${item.hiragana}/${item.katakana}`
                      : getKanaChar(item, script)}
                  </span>
                  <span className="text-xs font-medium text-ink">({item.romaji})</span>
                </span>
              ))}
            </div>
          </section>
        )}

        <div className="space-y-2.5">
          {wrongEntries.length > 0 && (mode !== 'PAIR' || wrongEntries.length >= 2) && (
            <button
              type="button"
              onClick={() => beginSession(wrongEntries)}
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

  if (mode === 'PAIR') {
    const checkPair = (hira: string, kata: string) => {
      const hiraEntry = currentPairRound.find((item) => item.hiragana === hira);
      if (hiraEntry && hiraEntry.katakana === kata) {
        const nextMatched = [...matchedHira, hira];
        setMatchedHira(nextMatched);
        setSelectedHira(null);
        setSelectedKata(null);

        if (nextMatched.length >= currentPairRound.length) {
          if (pairRoundIndex + 1 >= pairRounds.length) {
            const allEntries = pairRounds.flat();
            const wrongItems = allEntries.filter((item) => pairWrongSet.has(item.hiragana));
            const payload: KanaResultPayload[] = allEntries.flatMap((item) => {
              const ok = !pairWrongSet.has(item.hiragana);
              return [
                { kanaChar: item.hiragana, scriptType: 'HIRAGANA', correct: ok },
                { kanaChar: item.katakana, scriptType: 'KATAKANA', correct: ok },
              ];
            });
            timerRef.current = window.setTimeout(() => {
              finishSession(payload, wrongItems);
            }, 250);
          } else {
            timerRef.current = window.setTimeout(() => {
              setMatchedHira([]);
              setPairRoundIndex((prev) => prev + 1);
            }, 300);
          }
        }
        return;
      }

      setPairWrongSet((prev) => {
        const next = new Set(prev);
        next.add(hira);
        return next;
      });
      setPairMismatch({ hira, kata });
      timerRef.current = window.setTimeout(() => {
        setPairMismatch(null);
        setSelectedHira(null);
        setSelectedKata(null);
      }, 450);
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
          <span>
            Lượt {pairRoundIndex + 1} / {pairRounds.length}
          </span>
          <span>
            Đã ghép {matchedHira.length} / {currentPairRound.length}
          </span>
        </div>

        <p className="text-center text-xs text-ink-muted">
          Chọn Hiragana bên trái và Katakana tương ứng bên phải.
        </p>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2.5">
            {shuffledHira.map((item) => {
              const matched = matchedHira.includes(item.hiragana);
              const selected = selectedHira === item.hiragana;
              const mismatched = pairMismatch?.hira === item.hiragana;
              const style = matched
                ? 'border-jade/30 bg-jade-soft text-jade opacity-70'
                : mismatched
                  ? 'border-vermilion bg-vermilion-soft text-vermilion'
                  : selected
                    ? 'border-ink bg-ink text-hanji'
                    : 'border-paper-line bg-white text-ink hover:border-ink/40';
              return (
                <button
                  key={`h-${item.hiragana}`}
                  type="button"
                  disabled={matched}
                  onClick={() => {
                    if (pairMismatch) return;
                    if (selectedHira === item.hiragana) {
                      setSelectedHira(null);
                      return;
                    }
                    setSelectedHira(item.hiragana);
                    if (selectedKata) checkPair(item.hiragana, selectedKata);
                  }}
                  className={`flex h-14 w-full items-center justify-center gap-1.5 rounded-2xl border font-jp text-2xl font-bold transition ${style}`}
                >
                  {item.hiragana}
                  {matched && <Check className="h-4 w-4" />}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {shuffledKata.map((item) => {
              const matched = matchedHira.includes(item.hiragana);
              const selected = selectedKata === item.katakana;
              const mismatched = pairMismatch?.kata === item.katakana;
              const style = matched
                ? 'border-jade/30 bg-jade-soft text-jade opacity-70'
                : mismatched
                  ? 'border-vermilion bg-vermilion-soft text-vermilion'
                  : selected
                    ? 'border-ink bg-ink text-hanji'
                    : 'border-paper-line bg-white text-ink hover:border-ink/40';
              return (
                <button
                  key={`k-${item.katakana}`}
                  type="button"
                  disabled={matched}
                  onClick={() => {
                    if (pairMismatch) return;
                    if (selectedKata === item.katakana) {
                      setSelectedKata(null);
                      return;
                    }
                    setSelectedKata(item.katakana);
                    if (selectedHira) checkPair(selectedHira, item.katakana);
                  }}
                  className={`flex h-14 w-full items-center justify-center gap-1.5 rounded-2xl border font-jp text-2xl font-bold transition ${style}`}
                >
                  {item.katakana}
                  {matched && <Check className="h-4 w-4" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const question = quizQuestions[index];
  if (!question) {
    return null;
  }

  const answered = selectedRomaji !== null;
  const targetChar = getKanaChar(question.entry, script);
  const isCorrect = selectedRomaji === question.entry.romaji;

  function chooseOption(option: KanaEntry) {
    if (answered) {
      return;
    }
    setSelectedRomaji(option.romaji);
    const ok = option.romaji === question.entry.romaji;
    setResults((prev) => [...prev, { kanaChar: targetChar, scriptType: script, correct: ok }]);
    if (!ok) {
      setWrongEntries((prev) => [...prev, question.entry]);
    }
  }

  function handleNext() {
    if (index + 1 >= quizQuestions.length) {
      finishSession(results, wrongEntries);
      return;
    }
    setSelectedRomaji(null);
    setIndex((prev) => prev + 1);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
        <span>
          Câu {index + 1} / {quizQuestions.length}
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
          <span className="font-jp text-6xl font-bold text-ink">{targetChar}</span>
        ) : (
          <>
            <button
              type="button"
              onClick={() => {
                const res = speakJapanese(targetChar);
                setSpeechError(res.ok ? null : res.reason ?? null);
              }}
              className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-vermilion text-white shadow-sm transition hover:opacity-90"
              aria-label="Nghe lại âm"
            >
              <Volume2 className="h-9 w-9" />
            </button>
            <p className="text-xs text-ink-muted">Bấm loa để nghe lại</p>
            {speechError && (
              <p className="text-xs text-amber-800">{speechError}</p>
            )}
          </>
        )}
      </section>

      <div className="grid grid-cols-2 gap-2.5">
        {question.options.map((option) => {
          const isTarget = option.romaji === question.entry.romaji;
          const isChosen = option.romaji === selectedRomaji;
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
              key={option.romaji}
              type="button"
              disabled={answered}
              onClick={() => chooseOption(option)}
              className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-2xl border p-3 transition ${style}`}
            >
              <span className={mode === 'LISTEN' ? 'font-jp text-3xl font-bold' : 'text-xl font-bold'}>
                {mode === 'LISTEN' ? getKanaChar(option, script) : option.romaji}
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
            <span className="font-jp font-bold text-ink">{targetChar}</span> ={' '}
            <span className="font-semibold text-vermilion">{question.entry.romaji}</span>
          </p>
          <button
            type="button"
            onClick={handleNext}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white hover:opacity-90 ${
              isCorrect ? 'bg-jade' : 'bg-ink'
            }`}
          >
            {index + 1 >= quizQuestions.length ? 'Xem kết quả' : 'Câu tiếp theo'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
