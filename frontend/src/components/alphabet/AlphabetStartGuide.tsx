import { ChevronDown, ChevronUp, Compass } from 'lucide-react';
import { useState } from 'react';
import type { Language } from '../../lib/api';

interface AlphabetStartGuideProps {
  language: Language;
  defaultOpen?: boolean;
}

const JA_STEPS = [
  {
    title: 'Bước 1: Hiragana âm cơ bản (46 chữ)',
    detail: 'Học theo từng hàng A → K → S → T → N... (mỗi ngày 1–2 hàng). Đây là bảng dùng cho từ gốc Nhật và ngữ pháp.',
  },
  {
    title: 'Bước 2: Âm đục, bán đục & âm ghép',
    detail: 'Nhớ quy tắc dấu ゛ (ga, za, da, ba), dấu ゜ (pa) và ghép chữ nhỏ ゃ/ゅ/ょ (kya, sha, cha).',
  },
  {
    title: 'Bước 3: Katakana (dùng cho từ mượn)',
    detail: 'Vào tab Luyện tập → Ghép Hiragana ↔ Katakana để nhớ nhanh theo cặp tương ứng.',
  },
  {
    title: 'Bước 4: Chạm nghe & xem thứ tự nét SVG',
    detail: 'Mỗi chữ đều có nét viết động từ KanjiVG (nét cơ bản từ trên xuống, từ trái sang phải).',
  },
];

const KO_STEPS = [
  {
    title: 'Bước 1: 10 nguyên âm cơ bản trước',
    detail: 'ㅏ ㅑ ㅓ ㅕ ㅗ ㅛ ㅜ ㅠ ㅡ ㅣ — rất dễ thuộc trong 1 buổi nhờ quy tắc nét dọc/ngang đối xứng.',
  },
  {
    title: 'Bước 2: 14 phụ âm cơ bản',
    detail: 'Nhớ âm thanh từng phụ âm; lưu ý ㅇ đứng đầu âm tiết là âm câm (chỉ đệm cho nguyên âm).',
  },
  {
    title: 'Bước 3: Ghép âm tiết trong tab "Ghép âm"',
    detail: 'Thử ghép phụ âm + nguyên âm (vd: ㄱ + ㅏ = 가, ㅎ + ㅏ + ㄴ = 한) rồi bấm nghe phát âm.',
  },
  {
    title: 'Bước 4: Phụ âm căng, nguyên âm ghép & Batchim',
    detail: 'Học ㄲ ㄸ ㅃ ㅆ ㅉ, 11 nguyên âm ghép và 7 âm cuối (batchim) là đọc được hầu hết từ tiếng Hàn.',
  },
];

export function AlphabetStartGuide({
  language,
  defaultOpen = false,
}: AlphabetStartGuideProps) {
  const [open, setOpen] = useState(defaultOpen);
  const isJa = language === 'JA';
  const steps = isJa ? JA_STEPS : KO_STEPS;

  return (
    <section
      className={`rounded-2xl border ${
        isJa ? 'border-vermilion/25 bg-vermilion-soft/50' : 'border-jade/25 bg-jade-soft/55'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-xs font-bold text-ink sm:text-sm">
          <Compass className={`h-4 w-4 shrink-0 ${isJa ? 'text-vermilion' : 'text-jade'}`} />
          Mới bắt đầu? Nên học bảng {isJa ? 'tiếng Nhật' : 'tiếng Hàn'} từ đâu
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-ink-muted" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" />
        )}
      </button>

      {open && (
        <ol className="space-y-2 border-t border-paper-line/60 px-4 py-3 text-xs leading-relaxed">
          {steps.map((step) => (
            <li key={step.title} className="space-y-0.5">
              <p className="font-semibold text-ink">{step.title}</p>
              <p className="text-ink-muted">{step.detail}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
