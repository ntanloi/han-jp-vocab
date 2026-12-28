import { ArrowRight, CheckCircle2, HelpCircle, Keyboard, XCircle } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useMemo, useRef, useState } from 'react';
import type { Language, WordItem } from '../../lib/api';
import { checkFillBlankAnswer, shuffleArray } from '../../lib/practice';

interface PracticeFinishPayload {
  correctWordIds: number[];
  wrongWordIds: number[];
  totalQuestions: number;
}

interface FillBlankModeProps {
  words: WordItem[];
  language: Language;
  onFinish: (result: PracticeFinishPayload) => void;
}

export function FillBlankMode({ words, language, onFinish }: FillBlankModeProps) {
  const deck = useMemo(() => shuffleArray(words), [words]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showImeGuide, setShowImeGuide] = useState(false);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [correctIds, setCorrectIds] = useState<number[]>([]);
  const [wrongIds, setWrongIds] = useState<number[]>([]);

  const isComposingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const current = deck[index];
  if (!current) {
    return null;
  }

  const isJa = language === 'JA';
  const answered = status !== 'idle';

  function evaluateAnswer() {
    if (answered || !input.trim()) {
      return;
    }
    const isCorrect = checkFillBlankAnswer(input, current, language);
    setStatus(isCorrect ? 'correct' : 'wrong');
    if (isCorrect) {
      setCorrectIds((prev) => [...prev, current.id]);
    } else {
      setWrongIds((prev) => [...prev, current.id]);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isComposingRef.current) {
      return;
    }
    if (answered) {
      handleNext();
      return;
    }
    evaluateAnswer();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // IME (Korean/Japanese) uses Enter to commit characters; never submit mid-composition.
    if (event.key === 'Enter' && (isComposingRef.current || event.nativeEvent.isComposing || event.keyCode === 229)) {
      event.preventDefault();
    }
  }

  function handleNext() {
    if (index + 1 >= deck.length) {
      onFinish({
        correctWordIds: correctIds,
        wrongWordIds: wrongIds,
        totalQuestions: deck.length,
      });
      return;
    }
    setInput('');
    setShowHint(false);
    setStatus('idle');
    setIndex((prev) => prev + 1);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
          <span>
            Câu {index + 1} / {deck.length}
          </span>
          <button
            type="button"
            onClick={() => setShowImeGuide((prev) => !prev)}
            className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-ink"
          >
            <Keyboard className="h-3.5 w-3.5" />
            Bàn phím {isJa ? 'Nhật' : 'Hàn'}
          </button>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper-line/70">
          <div
            className="h-full rounded-full bg-ink transition-all duration-300"
            style={{ width: `${((index + 1) / deck.length) * 100}%` }}
          />
        </div>
      </div>

      {showImeGuide && (
        <div className="space-y-1 rounded-2xl border border-paper-line bg-washi/80 px-4 py-3 text-xs leading-relaxed text-ink-muted">
          <p className="font-semibold text-ink">Hướng dẫn gõ {isJa ? 'tiếng Nhật' : 'tiếng Hàn'}:</p>
          <p>Windows: cài gói ngôn ngữ trong Settings → Time &amp; language, bấm Win + Space để đổi bàn phím.</p>
          <p>Điện thoại: thêm bàn phím {isJa ? 'Japanese (Kana/Romaji)' : 'Korean'} trong cài đặt hệ thống.</p>
          <p>Phím Enter khi đang chốt chữ bộ gõ (IME) sẽ không tự nộp bài.</p>
        </div>
      )}

      <section className="space-y-3 rounded-3xl border border-paper-line bg-white/90 px-5 py-8 text-center shadow-xs">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">Gõ từ tương ứng</p>
        <p className="text-2xl font-bold text-ink sm:text-3xl">{current.meaning}</p>
        <p className="text-xs text-ink-muted">
          {isJa
            ? 'Chấp nhận cả Kanji lẫn Kana (nếu từ có cách đọc).'
            : 'Vui lòng gõ bằng chữ Hangul (không dùng phiên âm Latin).'}
        </p>

        {!answered && current.reading && (
          <div className="pt-1">
            {showHint ? (
              <p className={`text-sm font-medium text-ink-muted ${isJa ? 'font-jp' : ''}`}>
                Gợi ý: {current.reading}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="inline-flex items-center gap-1 rounded-full bg-washi px-3 py-1 text-xs font-medium text-ink-muted hover:text-ink"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                Xem gợi ý cách đọc
              </button>
            )}
          </div>
        )}
      </section>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          ref={inputRef}
          type="text"
          value={input}
          disabled={answered}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onCompositionEnd={() => {
            isComposingRef.current = false;
          }}
          autoFocus
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={isJa ? 'Nhập đáp án (Kanji hoặc Kana)...' : 'Nhập đáp án (chữ Hangul)...'}
          aria-label="Đáp án của bạn"
          className={`w-full rounded-2xl border bg-white px-4 py-3.5 text-center text-2xl font-semibold text-ink placeholder:text-sm placeholder:font-normal placeholder:text-ink-muted/60 focus:outline-none ${
            status === 'correct'
              ? 'border-jade bg-jade-soft/40'
              : status === 'wrong'
                ? 'border-vermilion bg-vermilion-soft/40'
                : 'border-paper-line focus:border-ink'
          } ${isJa ? 'font-jp' : 'font-kr'}`}
        />

        {answered && (
          <div
            role="status"
            className={`space-y-1 rounded-2xl border px-4 py-3 text-sm ${
              status === 'correct'
                ? 'border-jade/30 bg-jade-soft text-jade'
                : 'border-vermilion/30 bg-vermilion-soft text-vermilion'
            }`}
          >
            <p className="flex items-center gap-2 font-semibold">
              {status === 'correct' ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Chính xác!
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 shrink-0" />
                  Chưa đúng
                </>
              )}
            </p>
            <p className="text-xs text-ink">
              Đáp án:{' '}
              <span className={`font-bold ${isJa ? 'font-jp' : 'font-kr'}`}>{current.term}</span>
              {current.reading && (
                <span className={`ml-1.5 text-ink-muted ${isJa ? 'font-jp' : ''}`}>
                  ({current.reading})
                </span>
              )}
            </p>
            {current.exampleSentence && (
              <p className="text-xs text-ink-muted">Ví dụ: {current.exampleSentence}</p>
            )}
          </div>
        )}

        {answered ? (
          <button
            type="button"
            onClick={handleNext}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white hover:opacity-90 ${
              status === 'correct' ? 'bg-jade' : 'bg-ink'
            }`}
          >
            {index + 1 >= deck.length ? 'Xem kết quả' : 'Câu tiếp theo'}
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Kiểm tra đáp án
          </button>
        )}
      </form>
    </div>
  );
}
