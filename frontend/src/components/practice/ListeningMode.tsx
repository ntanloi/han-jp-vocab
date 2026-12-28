import { ArrowRight, CheckCircle2, Volume2, XCircle } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import type { Language, WordItem } from '../../lib/api';
import {
  type MultipleChoiceOption,
  buildMultipleChoiceQuestions,
  checkFillBlankAnswer,
  shuffleArray,
} from '../../lib/practice';
import { getSpeechLang, isSpeechSupported, speakText } from '../../lib/speech';

interface PracticeFinishPayload {
  correctWordIds: number[];
  wrongWordIds: number[];
  totalQuestions: number;
}

interface ListeningModeProps {
  words: WordItem[];
  poolWords: WordItem[];
  language: Language;
  onFinish: (result: PracticeFinishPayload) => void;
}

type ListeningStyle = 'CHOOSE' | 'TYPE';

export function ListeningMode({
  words,
  poolWords,
  language,
  onFinish,
}: ListeningModeProps) {
  const [style, setStyle] = useState<ListeningStyle>('CHOOSE');
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [typedStatus, setTypedStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [correctIds, setCorrectIds] = useState<number[]>([]);
  const [wrongIds, setWrongIds] = useState<number[]>([]);

  const isComposingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isJa = language === 'JA';
  const speechLang = getSpeechLang(language);

  const questions = useMemo(
    () => (started && style === 'CHOOSE' ? buildMultipleChoiceQuestions(words, poolWords, 'TERM_TO_MEANING') : []),
    [started, style, words, poolWords],
  );
  const typedDeck = useMemo(
    () => (started && style === 'TYPE' ? shuffleArray(words) : []),
    [started, style, words],
  );

  const total = style === 'CHOOSE' ? questions.length : typedDeck.length;
  const currentWord = style === 'CHOOSE' ? questions[index]?.word : typedDeck[index];

  useEffect(() => {
    if (!started || !currentWord) {
      return;
    }
    const textToSpeak = isJa ? currentWord.reading || currentWord.term : currentWord.term;
    const result = speakText(textToSpeak, speechLang);
    setSpeechError(result.ok ? null : result.reason ?? null);
  }, [started, index, currentWord, isJa, speechLang]);

  function replayAudio() {
    if (!currentWord) {
      return;
    }
    const textToSpeak = isJa ? currentWord.reading || currentWord.term : currentWord.term;
    const result = speakText(textToSpeak, speechLang);
    setSpeechError(result.ok ? null : result.reason ?? null);
  }

  if (!started) {
    return (
      <div className="space-y-5 rounded-3xl border border-paper-line bg-white/85 p-6 text-center shadow-xs">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-ink">Chọn kiểu luyện nghe</h2>
          <p className="text-xs text-ink-muted">
            Nghe phát âm {isJa ? 'tiếng Nhật' : 'tiếng Hàn'} qua Web Speech API rồi chọn nghĩa hoặc
            gõ lại từ.
          </p>
        </div>

        {!isSpeechSupported() && (
          <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            Trình duyệt hiện tại chưa hỗ trợ phát âm tự động (Web Speech API).
          </p>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setStyle('CHOOSE')}
            className={`rounded-2xl border p-4 text-sm font-semibold transition ${
              style === 'CHOOSE'
                ? 'border-ink bg-ink text-hanji'
                : 'border-paper-line bg-hanji text-ink hover:bg-washi'
            }`}
          >
            Nghe &amp; chọn nghĩa
          </button>
          <button
            type="button"
            onClick={() => setStyle('TYPE')}
            className={`rounded-2xl border p-4 text-sm font-semibold transition ${
              style === 'TYPE'
                ? 'border-ink bg-ink text-hanji'
                : 'border-paper-line bg-hanji text-ink hover:bg-washi'
            }`}
          >
            Nghe &amp; gõ từ (IME)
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

  if (!currentWord) {
    return null;
  }

  const answered = style === 'CHOOSE' ? selectedId !== null : typedStatus !== 'idle';

  function handleNext() {
    if (index + 1 >= total) {
      onFinish({
        correctWordIds: correctIds,
        wrongWordIds: wrongIds,
        totalQuestions: total,
      });
      return;
    }
    setSelectedId(null);
    setTypedInput('');
    setTypedStatus('idle');
    setIndex((prev) => prev + 1);
    if (style === 'TYPE') {
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }

  function handleChoose(option: MultipleChoiceOption) {
    if (answered) {
      return;
    }
    setSelectedId(option.id);
    if (option.isCorrect) {
      setCorrectIds((prev) => [...prev, currentWord!.id]);
    } else {
      setWrongIds((prev) => [...prev, currentWord!.id]);
    }
  }

  function handleTypeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isComposingRef.current) {
      return;
    }
    if (answered) {
      handleNext();
      return;
    }
    if (!typedInput.trim()) {
      return;
    }
    const ok = checkFillBlankAnswer(typedInput, currentWord!, language);
    setTypedStatus(ok ? 'correct' : 'wrong');
    if (ok) {
      setCorrectIds((prev) => [...prev, currentWord!.id]);
    } else {
      setWrongIds((prev) => [...prev, currentWord!.id]);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (
      event.key === 'Enter' &&
      (isComposingRef.current || event.nativeEvent.isComposing || event.keyCode === 229)
    ) {
      event.preventDefault();
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
          <span>
            Câu {index + 1} / {total}
          </span>
          <span>{style === 'CHOOSE' ? 'Nghe → Chọn nghĩa' : 'Nghe → Gõ từ'}</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper-line/70">
          <div
            className="h-full rounded-full bg-ink transition-all duration-300"
            style={{ width: `${((index + 1) / Math.max(1, total)) * 100}%` }}
          />
        </div>
      </div>

      <section className="flex flex-col items-center gap-3 rounded-3xl border border-paper-line bg-white/90 px-5 py-8 text-center shadow-xs">
        <button
          type="button"
          onClick={replayAudio}
          aria-label="Nghe lại phát âm"
          className={`inline-flex h-20 w-20 items-center justify-center rounded-full text-white shadow-sm transition hover:opacity-90 ${
            isJa ? 'bg-vermilion' : 'bg-jade'
          }`}
        >
          <Volume2 className="h-9 w-9" />
        </button>
        <p className="text-xs text-ink-muted">Bấm vào loa để nghe lại</p>
        {speechError && (
          <p className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs text-amber-900">{speechError}</p>
        )}
        {answered && (
          <div className="space-y-0.5 pt-1">
            <p className={`text-2xl font-bold text-ink ${isJa ? 'font-jp' : 'font-kr'}`}>
              {currentWord.term}
            </p>
            {currentWord.reading && (
              <p className={`text-xs text-ink-muted ${isJa ? 'font-jp' : ''}`}>
                {currentWord.reading}
              </p>
            )}
          </div>
        )}
      </section>

      {style === 'CHOOSE' ? (
        <div className="grid grid-cols-1 gap-2.5">
          {questions[index].options.map((option) => {
            let className =
              'border-paper-line bg-white/85 text-ink hover:border-ink/40 hover:bg-washi/60';
            if (answered) {
              if (option.isCorrect) {
                className = 'border-jade bg-jade-soft text-jade';
              } else if (option.id === selectedId) {
                className = 'border-vermilion bg-vermilion-soft text-vermilion';
              } else {
                className = 'border-paper-line/70 bg-white/50 text-ink-muted opacity-70';
              }
            }
            return (
              <button
                key={option.id}
                type="button"
                disabled={answered}
                onClick={() => handleChoose(option)}
                className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition ${className}`}
              >
                <span>{option.label}</span>
                {answered && option.isCorrect && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                {answered && !option.isCorrect && option.id === selectedId && (
                  <XCircle className="h-5 w-5 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <form onSubmit={handleTypeSubmit} className="space-y-3">
          <input
            ref={inputRef}
            type="text"
            value={typedInput}
            disabled={answered}
            onChange={(e) => setTypedInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={() => {
              isComposingRef.current = false;
            }}
            autoFocus
            spellCheck={false}
            placeholder={isJa ? 'Gõ Kanji hoặc Kana bạn nghe được' : 'Gõ chữ Hangul bạn nghe được'}
            className={`w-full rounded-2xl border bg-white px-4 py-3.5 text-center text-2xl font-semibold text-ink placeholder:text-sm placeholder:font-normal placeholder:text-ink-muted/60 focus:outline-none ${
              typedStatus === 'correct'
                ? 'border-jade bg-jade-soft/40'
                : typedStatus === 'wrong'
                  ? 'border-vermilion bg-vermilion-soft/40'
                  : 'border-paper-line focus:border-ink'
            } ${isJa ? 'font-jp' : 'font-kr'}`}
          />

          {answered && (
            <p
              className={`rounded-xl px-3.5 py-2 text-center text-xs font-semibold ${
                typedStatus === 'correct'
                  ? 'bg-jade-soft text-jade'
                  : 'bg-vermilion-soft text-vermilion'
              }`}
            >
              {typedStatus === 'correct'
                ? `Chính xác! Nghĩa: ${currentWord.meaning}`
                : `Chưa đúng. Đáp án: ${currentWord.term} (${currentWord.meaning})`}
            </p>
          )}

          {!answered && (
            <button
              type="submit"
              disabled={!typedInput.trim()}
              className="inline-flex w-full items-center justify-center rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji hover:opacity-90 disabled:opacity-50"
            >
              Kiểm tra
            </button>
          )}
        </form>
      )}

      {answered && (
        <button
          type="button"
          onClick={handleNext}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-hanji hover:opacity-90"
        >
          {index + 1 >= total ? 'Xem kết quả' : 'Câu tiếp theo'}
          <ArrowRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
