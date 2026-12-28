import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Language, WordItem } from '../../lib/api';
import {
  type MultipleChoiceOption,
  type QuizDirection,
  buildMultipleChoiceQuestions,
} from '../../lib/practice';

interface PracticeFinishPayload {
  correctWordIds: number[];
  wrongWordIds: number[];
  totalQuestions: number;
}

interface MultipleChoiceModeProps {
  words: WordItem[];
  poolWords: WordItem[];
  language: Language;
  onFinish: (result: PracticeFinishPayload) => void;
}

export function MultipleChoiceMode({
  words,
  poolWords,
  language,
  onFinish,
}: MultipleChoiceModeProps) {
  const [direction, setDirection] = useState<QuizDirection>('TERM_TO_MEANING');
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [correctIds, setCorrectIds] = useState<number[]>([]);
  const [wrongIds, setWrongIds] = useState<number[]>([]);

  const questions = useMemo(
    () => (started ? buildMultipleChoiceQuestions(words, poolWords, direction) : []),
    [started, words, poolWords, direction],
  );

  const isJa = language === 'JA';

  if (!started) {
    return (
      <div className="space-y-5 rounded-3xl border border-paper-line bg-white/85 p-6 text-center shadow-xs">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-ink">Chọn chiều hỏi</h2>
          <p className="text-xs text-ink-muted">
            Mỗi câu có 1 đáp án đúng và 3 đáp án nhiễu cùng bộ từ.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setDirection('TERM_TO_MEANING')}
            className={`rounded-2xl border p-4 text-sm font-semibold transition ${
              direction === 'TERM_TO_MEANING'
                ? 'border-ink bg-ink text-hanji'
                : 'border-paper-line bg-hanji text-ink hover:bg-washi'
            }`}
          >
            Từ → Nghĩa
          </button>
          <button
            type="button"
            onClick={() => setDirection('MEANING_TO_TERM')}
            className={`rounded-2xl border p-4 text-sm font-semibold transition ${
              direction === 'MEANING_TO_TERM'
                ? 'border-ink bg-ink text-hanji'
                : 'border-paper-line bg-hanji text-ink hover:bg-washi'
            }`}
          >
            Nghĩa → Từ
          </button>
        </div>

        <button
          type="button"
          onClick={() => setStarted(true)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji hover:opacity-90"
        >
          Bắt đầu ({words.length} câu)
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const current = questions[index];
  if (!current) {
    return null;
  }

  const answered = selectedId !== null;
  const chosenOption = current.options.find((opt) => opt.id === selectedId);

  function chooseOption(option: MultipleChoiceOption) {
    if (answered) {
      return;
    }
    setSelectedId(option.id);
    if (option.isCorrect) {
      setCorrectIds((prev) => [...prev, current.word.id]);
    } else {
      setWrongIds((prev) => [...prev, current.word.id]);
    }
  }

  function handleNext() {
    if (index + 1 >= questions.length) {
      onFinish({
        correctWordIds: correctIds,
        wrongWordIds: wrongIds,
        totalQuestions: questions.length,
      });
      return;
    }
    setSelectedId(null);
    setIndex((prev) => prev + 1);
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
          <span>
            Câu {index + 1} / {questions.length}
          </span>
          <span>{direction === 'TERM_TO_MEANING' ? 'Từ → Nghĩa' : 'Nghĩa → Từ'}</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper-line/70">
          <div
            className="h-full rounded-full bg-ink transition-all duration-300"
            style={{ width: `${((index + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <section className="space-y-2 rounded-3xl border border-paper-line bg-white/90 px-5 py-8 text-center shadow-xs">
        <p
          className={`font-bold text-ink ${
            direction === 'TERM_TO_MEANING'
              ? `text-4xl sm:text-5xl ${isJa ? 'font-jp' : 'font-kr'}`
              : 'text-2xl sm:text-3xl'
          }`}
        >
          {current.prompt}
        </p>
        {answered && current.promptSublabel && (
          <p className={`text-sm text-ink-muted ${isJa ? 'font-jp' : ''}`}>
            {current.promptSublabel}
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-2.5">
        {current.options.map((option) => {
          let styleClass =
            'border-paper-line bg-white/85 text-ink hover:border-ink/40 hover:bg-washi/60';
          if (answered) {
            if (option.isCorrect) {
              styleClass = 'border-jade bg-jade-soft text-jade';
            } else if (option.id === selectedId) {
              styleClass = 'border-vermilion bg-vermilion-soft text-vermilion';
            } else {
              styleClass = 'border-paper-line/70 bg-white/50 text-ink-muted opacity-70';
            }
          }

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => chooseOption(option)}
              disabled={answered}
              className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition ${styleClass}`}
            >
              <div className="min-w-0">
                <span
                  className={`block font-semibold ${
                    direction === 'MEANING_TO_TERM'
                      ? `text-lg ${isJa ? 'font-jp' : 'font-kr'}`
                      : 'text-sm'
                  }`}
                >
                  {option.label}
                </span>
                {answered && option.sublabel && (
                  <span className={`block text-xs opacity-80 ${isJa ? 'font-jp' : ''}`}>
                    {option.sublabel}
                  </span>
                )}
              </div>

              {answered && option.isCorrect && <CheckCircle2 className="h-5 w-5 shrink-0" />}
              {answered && !option.isCorrect && option.id === selectedId && (
                <XCircle className="h-5 w-5 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="space-y-3">
          {current.word.exampleSentence && (
            <p className="rounded-xl bg-washi/80 px-3.5 py-2 text-xs leading-relaxed text-ink-muted">
              Ví dụ: {current.word.exampleSentence}
            </p>
          )}
          <button
            type="button"
            onClick={handleNext}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 ${
              chosenOption?.isCorrect ? 'bg-jade' : 'bg-ink'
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
