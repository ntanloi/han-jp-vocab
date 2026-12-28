import { Volume2 } from 'lucide-react';
import { useState } from 'react';
import {
  BATCHIM_RULES,
  COMMON_BATCHIM_CHOICES,
  composeHangul,
} from '../../data/hangulData';
import { speakText } from '../../lib/speech';

const BASIC_CONSONANTS = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const BASIC_VOWELS = ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ'];

export function HangulSyllableBuilder() {
  const [consonant, setConsonant] = useState('ㅎ');
  const [vowel, setVowel] = useState('ㅏ');
  const [batchim, setBatchim] = useState('ㄴ');
  const [speechError, setSpeechError] = useState<string | null>(null);

  const syllable = composeHangul(consonant, vowel, batchim) ?? '가';

  function handleSpeak(text: string) {
    const res = speakText(text, 'ko-KR');
    setSpeechError(res.ok ? null : res.reason ?? null);
  }

  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-3xl border border-paper-line bg-white/85 p-5 shadow-xs">
        <div className="text-center">
          <p className="text-xs font-medium text-ink-muted">
            Chọn phụ âm đầu + nguyên âm (+ phụ âm cuối) để ghép âm tiết:
          </p>
          <div className="mt-3 flex items-center justify-center gap-2 text-sm text-ink-muted">
            <span className="font-kr text-lg font-bold text-ink">{consonant}</span>
            <span>+</span>
            <span className="font-kr text-lg font-bold text-ink">{vowel}</span>
            {batchim && (
              <>
                <span>+</span>
                <span className="font-kr text-lg font-bold text-ink">{batchim}</span>
              </>
            )}
            <span>=</span>
            <span className="font-kr text-5xl font-bold text-jade">{syllable}</span>
          </div>
          <button
            type="button"
            onClick={() => handleSpeak(syllable)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-jade px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Nghe &ldquo;{syllable}&rdquo;
          </button>
          {speechError && (
            <p className="mt-2 text-xs text-amber-800">{speechError}</p>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-ink">1. Phụ âm đầu</p>
          <div className="flex flex-wrap gap-1.5">
            {BASIC_CONSONANTS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setConsonant(c)}
                className={`h-10 w-10 rounded-xl border font-kr text-lg font-bold transition ${
                  consonant === c
                    ? 'border-jade bg-jade text-white'
                    : 'border-paper-line bg-hanji text-ink hover:border-jade/50'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-ink">2. Nguyên âm</p>
          <div className="flex flex-wrap gap-1.5">
            {BASIC_VOWELS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVowel(v)}
                className={`h-10 w-10 rounded-xl border font-kr text-lg font-bold transition ${
                  vowel === v
                    ? 'border-ink bg-ink text-hanji'
                    : 'border-paper-line bg-hanji text-ink hover:border-ink/50'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-ink">3. Phụ âm cuối — Batchim (tuỳ chọn)</p>
          <div className="flex flex-wrap gap-1.5">
            {COMMON_BATCHIM_CHOICES.map((b) => (
              <button
                key={b || 'none'}
                type="button"
                onClick={() => setBatchim(b)}
                className={`h-10 min-w-10 rounded-xl border px-2.5 text-sm font-bold transition ${
                  batchim === b
                    ? 'border-vermilion bg-vermilion-soft text-vermilion'
                    : 'border-paper-line bg-hanji text-ink hover:border-vermilion/50'
                } ${b ? 'font-kr text-lg' : 'text-xs'}`}
              >
                {b || 'Không'}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-2.5 rounded-2xl border border-paper-line bg-white/85 p-4 shadow-xs">
        <h2 className="text-sm font-bold text-ink">7 nhóm âm cuối (Batchim) dễ nhớ</h2>
        <p className="text-xs text-ink-muted">
          Tất cả phụ âm đứng cuối âm tiết tiếng Hàn đều rút gọn về 7 âm đọc sau. Bấm ví dụ để nghe:
        </p>
        <ul className="divide-y divide-paper-line/70 text-xs">
          {BATCHIM_RULES.map((rule) => (
            <li key={rule.sound} className="flex items-center justify-between gap-3 py-2">
              <div>
                <span className="font-bold text-jade">-{rule.sound}</span>
                <span className="ml-2 font-kr text-ink-muted">{rule.consonants}</span>
              </div>
              <button
                type="button"
                onClick={() => handleSpeak(rule.exampleWord)}
                className="inline-flex items-center gap-1.5 rounded-full border border-paper-line bg-washi px-2.5 py-1 font-medium text-ink hover:bg-paper-line/60"
              >
                <span className="font-kr text-sm font-bold">{rule.exampleWord}</span>
                <span className="text-ink-muted">({rule.exampleMeaning})</span>
                <Volume2 className="h-3 w-3 text-jade" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
