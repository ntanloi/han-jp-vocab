import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  type LessonCompletePayload,
  LessonPlayer,
} from '../components/kana/learn/LessonPlayer';
import { findLessonById, getLocalDateString } from '../data/kanaCurriculum';
import type { KanaScript } from '../data/kanaData';
import {
  type CreateKanaSessionPayload,
  fetchKanaProgress,
  recordKanaSession,
} from '../lib/api';
import { generateLesson, generateReviewLesson } from '../lib/kanaLesson/generator';
import type { KanaProgressMap, ProgressLookupEntry } from '../lib/kanaLesson/types';
import { hasJapaneseVoice, subscribeVoicesChanged } from '../lib/speech';

const JA_VOICE_TIP_DISMISSED_KEY = 'kana_ja_voice_tip_dismissed';

function readVoiceTipDismissed(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(JA_VOICE_TIP_DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function KanaLessonPage() {
  const { lessonId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isReviewMode = !lessonId;
  const lesson = lessonId ? findLessonById(lessonId) : undefined;
  const scriptParam = searchParams.get('script');
  const reviewScript: KanaScript = scriptParam === 'KATAKANA' ? 'KATAKANA' : 'HIRAGANA';
  const activeScript: KanaScript = isReviewMode ? reviewScript : (lesson?.script ?? 'HIRAGANA');

  const [voiceAvailable, setVoiceAvailable] = useState<boolean>(() => hasJapaneseVoice());
  const [voiceChecked, setVoiceChecked] = useState<boolean>(() => hasJapaneseVoice());
  const [voiceTipDismissed, setVoiceTipDismissed] = useState<boolean>(() => readVoiceTipDismissed());
  const [listeningDisabled, setListeningDisabled] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [savedXp, setSavedXp] = useState<number | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const lastPayloadRef = useRef<CreateKanaSessionPayload | null>(null);

  useEffect(() => {
    const syncVoice = () => {
      const available = hasJapaneseVoice();
      setVoiceAvailable(available);
      if (available) {
        setVoiceChecked(true);
      }
    };
    syncVoice();
    const unsubscribe = subscribeVoicesChanged(() => {
      syncVoice();
      setVoiceChecked(true);
    });
    // Wait briefly so browsers loading voices asynchronously do not flash a false warning.
    const timer = window.setTimeout(() => setVoiceChecked(true), 400);
    return () => {
      unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  function dismissVoiceTip() {
    setVoiceTipDismissed(true);
    try {
      window.localStorage.setItem(JA_VOICE_TIP_DISMISSED_KEY, 'true');
    } catch {
      // Ignore storage errors in private browsing mode.
    }
  }

  const progressQuery = useQuery({
    queryKey: ['kana-progress'],
    queryFn: ({ signal }) => fetchKanaProgress(undefined, signal),
    staleTime: 15_000,
  });

  const progressMap = useMemo<KanaProgressMap>(() => {
    const map: KanaProgressMap = new Map();
    for (const item of progressQuery.data ?? []) {
      if (item.scriptType === 'HANGUL') continue;
      const entry: ProgressLookupEntry = {
        kanaChar: item.kanaChar,
        scriptType: item.scriptType,
        masteryLevel: item.masteryLevel,
        strength: item.strength ?? item.masteryLevel,
        nextReviewAt: item.nextReviewAt ?? null,
        correctCount: item.correctCount,
        wrongCount: item.wrongCount,
      };
      map.set(`${item.scriptType}:${item.kanaChar}`, entry);
    }
    return map;
  }, [progressQuery.data]);

  const exercises = useMemo(() => {
    if (!progressQuery.data && !progressQuery.isError) {
      return null;
    }
    const nowMs = Date.now();
    const opts = {
      hasJapaneseVoice: voiceAvailable,
      disableListening: listeningDisabled,
      nowMs,
    };

    if (isReviewMode) {
      const learned = Array.from(progressMap.values()).filter(
        (item) => item.scriptType === activeScript,
      );
      const due = learned
        .filter((item) => !item.nextReviewAt || Date.parse(item.nextReviewAt) <= nowMs)
        .sort((a, b) => a.strength - b.strength)
        .map((item) => item.kanaChar);
      const allLearnedChars = learned.map((item) => item.kanaChar);
      return generateReviewLesson(activeScript, due, allLearnedChars, Math.random, opts);
    }

    if (!lesson) {
      return [];
    }
    return generateLesson(lesson, progressMap, Math.random, opts);
    // Intentionally freeze exercise list once loaded so mid-session refetches do not reshuffle questions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(progressQuery.data || progressQuery.isError), isReviewMode, lesson?.id, activeScript]);

  const sessionMutation = useMutation({
    mutationFn: (payload: CreateKanaSessionPayload) => recordKanaSession(payload),
    onMutate: () => {
      setSaveState('saving');
      setSaveError(null);
    },
    onSuccess: (response) => {
      setSaveState('saved');
      setSavedXp(response.xp);
      void queryClient.invalidateQueries({ queryKey: ['kana-progress'] });
      void queryClient.invalidateQueries({ queryKey: ['kana-learn-state'] });
      void queryClient.invalidateQueries({ queryKey: ['progress-overview'] });
    },
    onError: (err) => {
      setSaveState('error');
      setSaveError(err instanceof Error ? err.message : 'Chưa lưu được phiên học.');
    },
  });

  const handleComplete = useCallback(
    (result: LessonCompletePayload) => {
      const payload: CreateKanaSessionPayload = {
        sessionId: result.sessionId,
        lessonId: isReviewMode ? null : (lesson?.id ?? null),
        activityDate: getLocalDateString(),
        accuracyPercent: result.accuracyPercent,
        results: result.results,
      };
      lastPayloadRef.current = payload;
      sessionMutation.mutate(payload);
    },
    [isReviewMode, lesson?.id, sessionMutation],
  );

  if (!isReviewMode && !lesson) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-hanji px-4">
        <div className="space-y-3 text-center">
          <p className="text-sm font-semibold text-vermilion">Không tìm thấy bài học này.</p>
          <Link to="/kana" className="text-sm font-medium text-ink underline">
            Quay về lộ trình kana
          </Link>
        </div>
      </main>
    );
  }

  if (exercises === null) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-hanji px-4">
        <p className="text-sm text-ink-muted">Đang chuẩn bị bài học...</p>
      </main>
    );
  }

  if (exercises.length === 0) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-hanji px-4">
        <div className="space-y-3 rounded-2xl border border-paper-line bg-white/85 p-6 text-center">
          <p className="text-sm font-semibold text-ink">
            Hiện chưa có chữ nào đến hạn ôn tập ở bảng {activeScript === 'HIRAGANA' ? 'Hiragana' : 'Katakana'}.
          </p>
          <Link
            to="/kana"
            className="inline-flex items-center justify-center rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-hanji"
          >
            Quay về lộ trình
          </Link>
        </div>
      </main>
    );
  }

  const voiceNotice =
    voiceChecked && !voiceAvailable && !voiceTipDismissed
      ? 'Thiết bị chưa có giọng đọc tiếng Nhật — câu nghe đã tự đổi sang romaji. Bạn có thể cài giọng tiếng Nhật (ja-JP) trong Cài đặt → Ngôn ngữ / Text-to-Speech để luyện nghe.'
      : null;

  return (
    <LessonPlayer
      title={isReviewMode ? `Ôn tập ${activeScript === 'HIRAGANA' ? 'Hiragana' : 'Katakana'}` : lesson!.title}
      script={activeScript}
      exercises={exercises}
      hasJapaneseVoice={voiceAvailable}
      voiceNotice={voiceNotice}
      onDismissVoiceNotice={dismissVoiceTip}
      saveState={saveState}
      savedXp={savedXp}
      saveError={saveError}
      onComplete={handleComplete}
      onRetrySave={() => {
        if (lastPayloadRef.current) {
          sessionMutation.mutate(lastPayloadRef.current);
        }
      }}
      onExit={() => navigate('/kana')}
      onDisableListening={() => setListeningDisabled(true)}
    />
  );
}
