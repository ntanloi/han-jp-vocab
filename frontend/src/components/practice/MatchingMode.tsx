import { Check } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Language, WordItem } from '../../lib/api';
import { shuffleArray, splitMatchingRounds } from '../../lib/practice';

interface PracticeFinishPayload {
  correctWordIds: number[];
  wrongWordIds: number[];
  totalQuestions: number;
}

interface MatchingModeProps {
  words: WordItem[];
  language: Language;
  onFinish: (result: PracticeFinishPayload) => void;
}

export function MatchingMode({ words, language, onFinish }: MatchingModeProps) {
  const rounds = useMemo(() => splitMatchingRounds(words), [words]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [selectedTermId, setSelectedTermId] = useState<number | null>(null);
  const [selectedMeaningId, setSelectedMeaningId] = useState<number | null>(null);
  const [matchedIds, setMatchedIds] = useState<number[]>([]);
  const [mismatchPair, setMismatchPair] = useState<{ termId: number; meaningId: number } | null>(
    null,
  );
  const [wrongSet, setWrongSet] = useState<Set<number>>(() => new Set());
  const timeoutRef = useRef<number | null>(null);

  const currentRound = rounds[roundIndex] ?? [];
  const shuffledTerms = useMemo(() => shuffleArray(currentRound), [currentRound]);
  const shuffledMeanings = useMemo(() => shuffleArray(currentRound), [currentRound]);
  const isJa = language === 'JA';

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  function evaluatePair(termId: number, meaningId: number) {
    if (termId === meaningId) {
      const nextMatched = [...matchedIds, termId];
      setMatchedIds(nextMatched);
      setSelectedTermId(null);
      setSelectedMeaningId(null);

      if (nextMatched.length >= currentRound.length) {
        if (roundIndex + 1 >= rounds.length) {
          const allWrong = Array.from(wrongSet);
          const allCorrect = words
            .map((word) => word.id)
            .filter((id) => !wrongSet.has(id));
          timeoutRef.current = window.setTimeout(() => {
            onFinish({
              correctWordIds: allCorrect,
              wrongWordIds: allWrong,
              totalQuestions: words.length,
            });
          }, 300);
        } else {
          timeoutRef.current = window.setTimeout(() => {
            setMatchedIds([]);
            setRoundIndex((prev) => prev + 1);
          }, 350);
        }
      }
      return;
    }

    setWrongSet((prev) => {
      const next = new Set(prev);
      next.add(termId);
      return next;
    });
    setMismatchPair({ termId, meaningId });
    timeoutRef.current = window.setTimeout(() => {
      setMismatchPair(null);
      setSelectedTermId(null);
      setSelectedMeaningId(null);
    }, 450);
  }

  function handleSelectTerm(id: number) {
    if (matchedIds.includes(id) || mismatchPair !== null) {
      return;
    }
    if (selectedTermId === id) {
      setSelectedTermId(null);
      return;
    }
    setSelectedTermId(id);
    if (selectedMeaningId !== null) {
      evaluatePair(id, selectedMeaningId);
    }
  }

  function handleSelectMeaning(id: number) {
    if (matchedIds.includes(id) || mismatchPair !== null) {
      return;
    }
    if (selectedMeaningId === id) {
      setSelectedMeaningId(null);
      return;
    }
    setSelectedMeaningId(id);
    if (selectedTermId !== null) {
      evaluatePair(selectedTermId, id);
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
          <span>
            Lượt {roundIndex + 1} / {rounds.length}
          </span>
          <span>
            Đã ghép {matchedIds.length} / {currentRound.length} cặp
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper-line/70">
          <div
            className="h-full rounded-full bg-ink transition-all duration-300"
            style={{
              width: `${
                ((roundIndex + matchedIds.length / Math.max(1, currentRound.length)) /
                  Math.max(1, rounds.length)) *
                100
              }%`,
            }}
          />
        </div>
      </div>

      <p className="text-center text-xs text-ink-muted">
        Chọn 1 ô từ ở cột trái và 1 ô nghĩa tương ứng ở cột phải.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2.5">
          {shuffledTerms.map((item) => {
            const matched = matchedIds.includes(item.id);
            const selected = selectedTermId === item.id;
            const mismatched = mismatchPair?.termId === item.id;

            let style = 'border-paper-line bg-white text-ink hover:border-ink/40';
            if (matched) {
              style = 'border-jade/30 bg-jade-soft/70 text-jade opacity-70';
            } else if (mismatched) {
              style = 'border-vermilion bg-vermilion-soft text-vermilion';
            } else if (selected) {
              style = 'border-ink bg-ink text-hanji';
            }

            return (
              <button
                key={`term-${item.id}`}
                type="button"
                disabled={matched}
                onClick={() => handleSelectTerm(item.id)}
                className={`flex min-h-14 w-full items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-center text-lg font-bold transition ${style} ${
                  isJa ? 'font-jp' : 'font-kr'
                }`}
              >
                <span className="break-words">{item.term}</span>
                {matched && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          {shuffledMeanings.map((item) => {
            const matched = matchedIds.includes(item.id);
            const selected = selectedMeaningId === item.id;
            const mismatched = mismatchPair?.meaningId === item.id;

            let style = 'border-paper-line bg-white text-ink hover:border-ink/40';
            if (matched) {
              style = 'border-jade/30 bg-jade-soft/70 text-jade opacity-70';
            } else if (mismatched) {
              style = 'border-vermilion bg-vermilion-soft text-vermilion';
            } else if (selected) {
              style = 'border-ink bg-ink text-hanji';
            }

            return (
              <button
                key={`meaning-${item.id}`}
                type="button"
                disabled={matched}
                onClick={() => handleSelectMeaning(item.id)}
                className={`flex min-h-14 w-full items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-center text-xs font-semibold leading-snug transition sm:text-sm ${style}`}
              >
                <span className="break-words">{item.meaning}</span>
                {matched && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
