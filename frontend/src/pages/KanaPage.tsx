import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlphabetStartGuide } from '../components/alphabet/AlphabetStartGuide';
import { KanaDetailModal } from '../components/kana/KanaDetailModal';
import { KanaPracticeMode } from '../components/kana/KanaPracticeMode';
import { LearnPath } from '../components/kana/learn/LearnPath';
import {
  type KanaEntry,
  type KanaGroup,
  type KanaScript,
  getKanaChar,
  getKanaRowsByGroup,
} from '../data/kanaData';
import { type KanaProgressItem, fetchKanaProgress } from '../lib/api';
import { speakJapanese } from '../lib/speech';

export function KanaPage() {
  const [tab, setTab] = useState<'path' | 'chart' | 'practice'>('path');
  const [script, setScript] = useState<KanaScript>('HIRAGANA');
  const [group, setGroup] = useState<KanaGroup>('basic');
  const [selectedEntry, setSelectedEntry] = useState<KanaEntry | null>(null);

  const progressQuery = useQuery({
    queryKey: ['kana-progress'],
    queryFn: ({ signal }) => fetchKanaProgress(undefined, signal),
    staleTime: 30_000,
  });

  const progressMap = useMemo(() => {
    const map = new Map<string, KanaProgressItem>();
    for (const item of progressQuery.data ?? []) {
      map.set(`${item.scriptType}:${item.kanaChar}`, item);
    }
    return map;
  }, [progressQuery.data]);

  const rows = useMemo(() => getKanaRowsByGroup(group), [group]);

  const masteredCount = useMemo(() => {
    let count = 0;
    for (const row of rows) {
      for (const item of row.items) {
        if (!item) continue;
        const progress = progressMap.get(`${script}:${getKanaChar(item, script)}`);
        if ((progress?.masteryLevel ?? 0) >= 3) {
          count++;
        }
      }
    }
    return count;
  }, [rows, progressMap, script]);

  const groupTotal = group === 'basic' ? 46 : group === 'dakuon' ? 25 : 33;

  function handleTileClick(entry: KanaEntry) {
    speakJapanese(getKanaChar(entry, script));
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
                Bảng chữ cái tiếng Nhật
              </h1>
              <p className="text-xs text-ink-muted">
                Chạm vào chữ để nghe phát âm, xem romaji và thứ tự nét viết.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-vermilion-soft px-3 py-1 text-xs font-semibold text-vermilion">
              <Volume2 className="h-3.5 w-3.5" />
              Hiragana · Katakana
            </span>
          </div>
        </header>

        <AlphabetStartGuide
          language="JA"
          defaultOpen={(progressQuery.data ?? []).every((i) => i.scriptType === 'HANGUL')}
        />

        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-paper-line bg-washi/80 p-1">
          <button
            type="button"
            onClick={() => setTab('path')}
            className={`rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm ${
              tab === 'path' ? 'bg-white text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Lộ trình
          </button>
          <button
            type="button"
            onClick={() => setTab('chart')}
            className={`rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm ${
              tab === 'chart' ? 'bg-white text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Bảng tổng quan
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

        {tab === 'path' ? (
          <LearnPath script={script} onChangeScript={setScript} />
        ) : tab === 'practice' ? (
          <KanaPracticeMode defaultScript={script} />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-paper-line bg-white/90 p-1">
                {(['HIRAGANA', 'KATAKANA'] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setScript(item)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                      script === item
                        ? 'bg-vermilion text-white'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {item === 'HIRAGANA' ? 'Hiragana (あ)' : 'Katakana (ア)'}
                  </button>
                ))}
              </div>

              <span className="text-xs font-medium text-ink-muted">
                Thành thạo: <strong className="text-jade">{masteredCount}</strong> / {groupTotal}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'basic', label: 'Âm cơ bản (46)' },
                  { id: 'dakuon', label: 'Âm đục & bán đục (25)' },
                  { id: 'yoon', label: 'Âm ghép (33)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGroup(opt.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    group === opt.id
                      ? 'border-ink bg-ink text-hanji'
                      : 'border-paper-line bg-white/80 text-ink-muted hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <section aria-label="Bảng ký tự kana" className="space-y-2">
              {rows.map((row, rowIndex) => (
                <div
                  key={`${group}-${row.label}-${rowIndex}`}
                  className={`grid gap-1.5 sm:gap-2 ${
                    row.columns === 5 ? 'grid-cols-5' : 'grid-cols-3'
                  }`}
                >
                  {row.items.map((item, idx) => {
                    if (!item) {
                      return <div key={`empty-${row.label}-${rowIndex}-${idx}`} aria-hidden="true" />;
                    }
                    const ch = getKanaChar(item, script);
                    const progress = progressMap.get(`${script}:${ch}`);
                    const mastery = progress?.masteryLevel ?? 0;

                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => handleTileClick(item)}
                        className={`flex min-h-[68px] flex-col items-center justify-center gap-0.5 rounded-2xl border p-2 text-center transition active:scale-[0.97] sm:min-h-[76px] ${
                          mastery >= 3
                            ? 'border-jade/40 bg-jade-soft/70'
                            : mastery > 0
                              ? 'border-vermilion/35 bg-white'
                              : 'border-paper-line bg-white/85 hover:border-vermilion/50'
                        }`}
                      >
                        <span className="font-jp text-2xl font-bold leading-tight text-ink sm:text-3xl">
                          {ch}
                        </span>
                        <span className="text-[11px] font-medium text-ink-muted">
                          {item.romaji}
                        </span>
                        <span className="mt-0.5 flex gap-0.5" aria-hidden="true">
                          {[1, 2, 3].map((step) => (
                            <span
                              key={step}
                              className={`h-1 w-2.5 rounded-full ${
                                mastery >= step
                                  ? mastery === 3
                                    ? 'bg-jade'
                                    : 'bg-vermilion'
                                  : 'bg-paper-line'
                              }`}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </section>

            <footer className="pt-2 text-center text-[11px] leading-relaxed text-ink-muted">
              Dữ liệu thứ tự nét SVG từ{' '}
              <a
                href="https://kanjivg.tagaini.net/"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2 hover:text-ink"
              >
                KanjiVG
              </a>{' '}
              (Copyright © 2009–2013 Ulrich Apel, giấy phép CC BY-SA 3.0). Chất lượng phát âm phụ
              thuộc giọng đọc tiếng Nhật cài sẵn trên thiết bị.
            </footer>
          </div>
        )}
      </div>

      {selectedEntry && (
        <KanaDetailModal
          entry={selectedEntry}
          script={script}
          progress={progressMap.get(`${script}:${getKanaChar(selectedEntry, script)}`)}
          onClose={() => setSelectedEntry(null)}
        />
      )}
    </main>
  );
}
