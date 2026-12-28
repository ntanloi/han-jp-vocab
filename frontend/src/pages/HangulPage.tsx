import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlphabetStartGuide } from '../components/alphabet/AlphabetStartGuide';
import { HangulDetailModal } from '../components/hangul/HangulDetailModal';
import { HangulPracticeMode } from '../components/hangul/HangulPracticeMode';
import { HangulSyllableBuilder } from '../components/hangul/HangulSyllableBuilder';
import {
  type HangulEntry,
  type HangulGroup,
  getHangulByGroup,
} from '../data/hangulData';
import { type KanaProgressItem, fetchKanaProgress } from '../lib/api';
import { speakText } from '../lib/speech';

const GROUP_SECTIONS: { id: HangulGroup; label: string; desc: string }[] = [
  { id: 'basic_vowel', label: 'Nguyên âm cơ bản (10)', desc: 'Học nhóm này đầu tiên — rất dễ nhớ.' },
  { id: 'basic_consonant', label: 'Phụ âm cơ bản (14)', desc: 'Lưu ý ㅇ đứng đầu âm tiết là âm câm.' },
  { id: 'double_consonant', label: 'Phụ âm căng (5)', desc: 'Đọc căng cổ họng, không bật hơi.' },
  { id: 'compound_vowel', label: 'Nguyên âm ghép (11)', desc: 'Kết hợp từ các nguyên âm cơ bản.' },
];

export function HangulPage() {
  const [tab, setTab] = useState<'chart' | 'combine' | 'practice'>('chart');
  const [selectedEntry, setSelectedEntry] = useState<HangulEntry | null>(null);

  const progressQuery = useQuery({
    queryKey: ['kana-progress', 'HANGUL'],
    queryFn: ({ signal }) => fetchKanaProgress('HANGUL', signal),
    staleTime: 30_000,
  });

  const progressMap = useMemo(() => {
    const map = new Map<string, KanaProgressItem>();
    for (const item of progressQuery.data ?? []) {
      map.set(item.kanaChar, item);
    }
    return map;
  }, [progressQuery.data]);

  const masteredCount = useMemo(() => {
    let count = 0;
    for (const item of progressQuery.data ?? []) {
      if (item.masteryLevel >= 3) {
        count++;
      }
    }
    return count;
  }, [progressQuery.data]);

  function handleTileClick(entry: HangulEntry) {
    speakText(entry.speechText, 'ko-KR');
    setSelectedEntry(entry);
  }

  return (
    <main className="min-h-dvh bg-hanji px-4 py-6 sm:py-10">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        <header className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Trang chủ
            </Link>
            <Link
              to="/alphabet"
              className="text-xs font-medium text-ink-muted underline underline-offset-2 hover:text-ink"
            >
              Hướng dẫn bắt đầu
            </Link>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-ink">
                Bảng chữ cái tiếng Hàn (Hangul)
              </h1>
              <p className="text-xs text-ink-muted">
                Chạm từng chữ để nghe phát âm, xem mẹo đọc và tập ghép âm tiết.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-jade-soft px-3 py-1 text-xs font-semibold text-jade">
              <Volume2 className="h-3.5 w-3.5" />
              Thành thạo: {masteredCount} / 40
            </span>
          </div>
        </header>

        <AlphabetStartGuide language="KO" defaultOpen={masteredCount === 0} />

        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-paper-line bg-washi/80 p-1">
          <button
            type="button"
            onClick={() => setTab('chart')}
            className={`rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm ${
              tab === 'chart' ? 'bg-white text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Bảng chữ cái
          </button>
          <button
            type="button"
            onClick={() => setTab('combine')}
            className={`rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm ${
              tab === 'combine' ? 'bg-white text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Ghép âm
          </button>
          <button
            type="button"
            onClick={() => setTab('practice')}
            className={`rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm ${
              tab === 'practice' ? 'bg-white text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Luyện tập
          </button>
        </div>

        {tab === 'combine' ? (
          <HangulSyllableBuilder />
        ) : tab === 'practice' ? (
          <HangulPracticeMode />
        ) : (
          <div className="space-y-5">
            {GROUP_SECTIONS.map((section) => {
              const entries = getHangulByGroup(section.id);
              return (
                <section key={section.id} className="space-y-2.5">
                  <div>
                    <h2 className="text-sm font-bold text-ink">{section.label}</h2>
                    <p className="text-xs text-ink-muted">{section.desc}</p>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                    {entries.map((entry) => {
                      const progress = progressMap.get(entry.char);
                      const mastery = progress?.masteryLevel ?? 0;
                      return (
                        <button
                          key={entry.char}
                          type="button"
                          onClick={() => handleTileClick(entry)}
                          className={`flex min-h-[70px] flex-col items-center justify-center gap-0.5 rounded-2xl border p-2 text-center transition active:scale-[0.97] sm:min-h-[78px] ${
                            mastery >= 3
                              ? 'border-jade/45 bg-jade-soft/75'
                              : mastery > 0
                                ? 'border-jade/25 bg-white'
                                : 'border-paper-line bg-white/85 hover:border-jade/50'
                          }`}
                        >
                          <span className="font-kr text-2xl font-bold leading-tight text-ink sm:text-3xl">
                            {entry.char}
                          </span>
                          <span className="text-[10px] font-medium text-ink-muted sm:text-[11px]">
                            {entry.roman}
                          </span>
                          <span className="mt-0.5 flex gap-0.5" aria-hidden="true">
                            {[1, 2, 3].map((step) => (
                              <span
                                key={step}
                                className={`h-1 w-2.5 rounded-full ${
                                  mastery >= step ? 'bg-jade' : 'bg-paper-line'
                                }`}
                              />
                            ))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            <footer className="pt-1 text-center text-[11px] text-ink-muted">
              Chất lượng phát âm phụ thuộc giọng đọc tiếng Hàn cài sẵn trên thiết bị (Web Speech API).
            </footer>
          </div>
        )}
      </div>

      {selectedEntry && (
        <HangulDetailModal
          entry={selectedEntry}
          progress={progressMap.get(selectedEntry.char)}
          onClose={() => setSelectedEntry(null)}
        />
      )}
    </main>
  );
}
