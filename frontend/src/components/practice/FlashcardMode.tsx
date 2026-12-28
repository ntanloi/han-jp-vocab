import { Check, RotateCw, Volume2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Language, WordItem } from '../../lib/api';
import { shuffleArray } from '../../lib/practice';
import { getSpeechLang, speakText } from '../../lib/speech';

interface PracticeFinishPayload {
  correctWordIds: number[];
  wrongWordIds: number[];
  totalQuestions: number;
}

interface FlashcardModeProps {
  words: WordItem[];
  language: Language;
  onFinish: (result: PracticeFinishPayload) => void;
}

export function FlashcardMode({ words, language, onFinish }: FlashcardModeProps) {
  const deck = useMemo(() => shuffleArray(words), [words]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [correctIds, setCorrectIds] = useState<number[]>([]);
  const [wrongIds, setWrongIds] = useState<number[]>([]);

  const current = deck[index];
  const isJa = language === 'JA';

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.code === 'Space') {
        event.preventDefault();
        setFlipped((prev) => !prev);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!current) {
    return null;
  }

  function mark(remembered: boolean) {
    const nextCorrect = remembered ? [...correctIds, current.id] : correctIds;
    const nextWrong = remembered ? wrongIds : [...wrongIds, current.id];

    if (index + 1 >= deck.length) {
      onFinish({
        correctWordIds: nextCorrect,
        wrongWordIds: nextWrong,
        totalQuestions: deck.length,
      });
      return;
    }

    setCorrectIds(nextCorrect);
    setWrongIds(nextWrong);
    setFlipped(false);
    setIndex((prev) => prev + 1);
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
          <span>
            Thẻ {index + 1} / {deck.length}
          </span>
          <span>Nhấn vào thẻ (hoặc Space) để lật</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper-line/70">
          <div
            className="h-full rounded-full bg-ink transition-all duration-300"
            style={{ width: `${((index + 1) / deck.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="flip-scene">
        <button
          type="button"
          onClick={() => setFlipped((prev) => !prev)}
          aria-label={flipped ? 'Lật lại mặt trước' : 'Lật xem nghĩa'}
          className={`flip-card block h-72 w-full cursor-pointer text-center ${
            flipped ? 'flip-card-flipped' : ''
          }`}
        >
          <div className="flip-face absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl border border-paper-line bg-white p-6 shadow-sm">
            <span
              className={`text-4xl font-bold tracking-wide text-ink sm:text-5xl ${
                isJa ? 'font-jp' : 'font-kr'
              }`}
            >
              {current.term}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <RotateCw className="h-3.5 w-3.5" />
              Chạm để lật xem đáp án
            </span>
            <span
              role="button"
              tabIndex={0}
              aria-label="Nghe phát âm"
              onClick={(event) => {
                event.stopPropagation();
                speakText(isJa ? current.reading || current.term : current.term, getSpeechLang(language));
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.stopPropagation();
                  speakText(isJa ? current.reading || current.term : current.term, getSpeechLang(language));
                }
              }}
              className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-paper-line bg-washi px-3 py-1 text-xs font-medium text-ink hover:bg-paper-line/70"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Nghe
            </span>
          </div>

          <div className="flip-face flip-face-back absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl border border-paper-line bg-washi p-6 shadow-sm">
            {current.reading && (
              <p
                className={`text-base font-medium text-ink-muted ${isJa ? 'font-jp' : ''}`}
              >
                {current.reading}
              </p>
            )}
            <p className="text-2xl font-bold text-ink">{current.meaning}</p>
            {current.exampleSentence && (
              <p className="max-w-sm text-xs leading-relaxed text-ink-muted">
                {current.exampleSentence}
              </p>
            )}
            {current.note && (
              <p className="max-w-sm text-xs italic text-ink-muted">{current.note}</p>
            )}
          </div>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => mark(false)}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-vermilion/40 bg-vermilion-soft px-4 py-3 text-sm font-semibold text-vermilion transition hover:bg-vermilion hover:text-white"
        >
          <X className="h-4 w-4" />
          Chưa nhớ
        </button>
        <button
          type="button"
          onClick={() => mark(true)}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-jade/40 bg-jade-soft px-4 py-3 text-sm font-semibold text-jade transition hover:bg-jade hover:text-white"
        >
          <Check className="h-4 w-4" />
          Đã nhớ
        </button>
      </div>
    </div>
  );
}
