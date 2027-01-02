import { useQuery } from '@tanstack/react-query';
import { Award, Check, Flame, Lock, Play, RefreshCw, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  getCurriculumUnits,
  getLocalDateString,
  getOrderedLessons,
  getStageLabel,
  isLessonUnlocked,
} from '../../../data/kanaCurriculum';
import type { KanaScript } from '../../../data/kanaData';
import { fetchLearnState } from '../../../lib/api';

interface LearnPathProps {
  script: KanaScript;
  onChangeScript: (script: KanaScript) => void;
}

export function LearnPath({ script, onChangeScript }: LearnPathProps) {
  const today = useMemo(() => getLocalDateString(), []);

  const learnStateQuery = useQuery({
    queryKey: ['kana-learn-state', today],
    queryFn: ({ signal }) => fetchLearnState(today, signal),
    staleTime: 15_000,
  });

  const units = useMemo(() => getCurriculumUnits(script), [script]);
  const orderedLessons = useMemo(() => getOrderedLessons(script), [script]);

  const lessonMap = useMemo(() => {
    const map = new Map<string, { times: number; bestAccuracy: number }>();
    for (const item of learnStateQuery.data?.lessons ?? []) {
      map.set(item.lessonId, item);
    }
    return map;
  }, [learnStateQuery.data]);

  const completedIds = useMemo(() => new Set(lessonMap.keys()), [lessonMap]);

  const lessonIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    orderedLessons.forEach((lesson, idx) => map.set(lesson.id, idx));
    return map;
  }, [orderedLessons]);

  const streakDays = learnStateQuery.data?.streakDays ?? 0;
  const todayXp = learnStateQuery.data?.todayXp ?? 0;
  const dueCount = learnStateQuery.data?.dueCount ?? 0;

  return (
    <div className="space-y-5">
      <section
        aria-label="Thống kê học kana hôm nay"
        className="space-y-3 rounded-2xl border border-paper-line bg-white/85 p-4 shadow-xs"
      >
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex items-center gap-2.5 rounded-xl bg-vermilion-soft/70 px-3 py-2.5">
            <Flame className="h-5 w-5 shrink-0 text-vermilion" />
            <div>
              <p className="text-[11px] font-medium text-ink-muted">Chuỗi ngày</p>
              <p className="text-base font-bold text-ink">{streakDays} ngày</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-jade-soft/75 px-3 py-2.5">
            <Sparkles className="h-5 w-5 shrink-0 text-jade" />
            <div>
              <p className="text-[11px] font-medium text-ink-muted">XP hôm nay</p>
              <p className="text-base font-bold text-ink">{todayXp} XP</p>
            </div>
          </div>
        </div>

        <Link
          to={dueCount > 0 ? `/kana/review?script=${script}` : '#'}
          aria-disabled={dueCount === 0}
          tabIndex={dueCount === 0 ? -1 : undefined}
          onClick={(e) => {
            if (dueCount === 0) e.preventDefault();
          }}
          className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            dueCount > 0
              ? 'bg-ink text-hanji hover:opacity-90'
              : 'cursor-default border border-paper-line bg-washi/70 text-ink-muted'
          }`}
        >
          <RefreshCw className="h-4 w-4" />
          {dueCount > 0
            ? `Ôn tập (${dueCount} chữ đến hạn)`
            : 'Chưa có chữ đến hạn ôn tập'}
        </Link>
      </section>

      <div className="flex items-center justify-center">
        <div className="inline-flex rounded-xl border border-paper-line bg-white/90 p-1">
          {(['HIRAGANA', 'KATAKANA'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onChangeScript(item)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                script === item
                  ? 'bg-vermilion text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {item === 'HIRAGANA' ? 'Hiragana (あ)' : 'Katakana (ア)'}
            </button>
          ))}
        </div>
      </div>

      {learnStateQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
        >
          <span>Chưa tải được trạng thái lộ trình — bạn vẫn có thể mở bài đầu tiên.</span>
          <button
            type="button"
            onClick={() => void learnStateQuery.refetch()}
            className="rounded-lg bg-amber-900 px-3 py-1 font-semibold text-white hover:opacity-90"
          >
            Thử lại
          </button>
        </div>
      )}

      <div className="space-y-6">
        {units.map((unit, unitIndex) => {
          const prevStage = unitIndex > 0 ? units[unitIndex - 1].stage : null;
          const showStageHeading = unit.stage !== prevStage;

          return (
            <div key={unit.key} className="space-y-3">
              {showStageHeading && (
                <div className="pt-1 text-center">
                  <span className="inline-block rounded-full border border-paper-line bg-washi px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    {getStageLabel(unit.stage)}
                  </span>
                </div>
              )}

              <section className="rounded-3xl border border-paper-line bg-white/85 p-4 shadow-xs">
                <h2 className="mb-4 text-center font-jp text-sm font-bold text-ink">
                  {unit.title}
                </h2>

                <div className="flex flex-col items-center gap-3">
                  {unit.lessons.map((lesson, idx) => {
                    const globalIndex = lessonIndexMap.get(lesson.id) ?? 0;
                    const stats = lessonMap.get(lesson.id);
                    const done = Boolean(stats);
                    const unlocked = isLessonUnlocked(globalIndex, orderedLessons, completedIds);

                    const offsetClass =
                      idx % 3 === 1
                        ? '-translate-x-5 sm:-translate-x-8'
                        : idx % 3 === 2
                          ? 'translate-x-5 sm:translate-x-8'
                          : '';

                    const nodeContent = (
                      <div className={`flex flex-col items-center gap-1.5 ${offsetClass}`}>
                        <span
                          className={`flex h-15 w-15 items-center justify-center rounded-full border-4 shadow-xs transition ${
                            done
                              ? 'border-jade bg-jade text-white'
                              : unlocked
                                ? 'border-vermilion bg-vermilion text-white hover:scale-105'
                                : 'border-paper-line bg-washi text-ink-muted/70'
                          }`}
                        >
                          {done ? (
                            <Check className="h-6 w-6" />
                          ) : !unlocked ? (
                            <Lock className="h-5 w-5" />
                          ) : lesson.isCheckpoint ? (
                            <Award className="h-6 w-6" />
                          ) : (
                            <Play className="ml-0.5 h-5 w-5" />
                          )}
                        </span>
                        <span className="max-w-[180px] text-center text-xs font-semibold leading-snug text-ink">
                          {lesson.title}
                        </span>
                        {done && stats && (
                          <span className="text-[11px] font-medium text-jade">
                            Tốt nhất {stats.bestAccuracy}% · {stats.times} lần
                          </span>
                        )}
                      </div>
                    );

                    if (!unlocked) {
                      return (
                        <div
                          key={lesson.id}
                          aria-disabled="true"
                          aria-label={`${lesson.title} (đang khoá)`}
                        >
                          {nodeContent}
                        </div>
                      );
                    }

                    return (
                      <Link
                        key={lesson.id}
                        to={`/kana/lesson/${lesson.id}`}
                        className="rounded-2xl p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
                      >
                        {nodeContent}
                      </Link>
                    );
                  })}
                </div>
              </section>
            </div>
          );
        })}
      </div>
    </div>
  );
}
