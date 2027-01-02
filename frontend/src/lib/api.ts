export interface HealthResponse {
  status: 'UP' | 'DOWN';
  database: 'UP' | 'DOWN';
  service: string;
  timestamp: string;
}

export interface AuthUser {
  id: number;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  displayName: string;
}

export type Language = 'KO' | 'JA';
export type CollectionType = 'LESSON' | 'TOPIC';

export interface VocabCollection {
  id: number;
  title: string;
  language: Language;
  collectionType: CollectionType;
  description: string | null;
  wordCount: number;
  distinctMeaningCount: number;
  practiceUnlocked: boolean;
  multipleChoiceUnlocked: boolean;
  wordsNeeded: number;
  createdAt: string;
  updatedAt: string;
}

export interface CollectionPayload {
  title: string;
  language: Language;
  collectionType: CollectionType;
  description?: string | null;
}

export interface WordItem {
  id: number;
  collectionId: number;
  term: string;
  reading: string | null;
  meaning: string;
  exampleSentence: string | null;
  note: string | null;
  duplicate: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WordPayload {
  term: string;
  reading?: string | null;
  meaning: string;
  exampleSentence?: string | null;
  note?: string | null;
}

export interface BatchCreateWordsPayload {
  words: WordPayload[];
  skipDuplicates: boolean;
}

export interface BatchCreateWordsResponse {
  created: WordItem[];
  createdCount: number;
  skippedCount: number;
  duplicateTerms: string[];
}

interface ApiErrorPayload {
  status?: number;
  message?: string;
  fieldErrors?: Record<string, string>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(buildApiUrl(path), {
    ...init,
    credentials: 'include',
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');

  if (!response.ok) {
    if (isJson) {
      const payload = (await response.json()) as ApiErrorPayload;
      throw new ApiError(
        response.status,
        payload.message ?? `Yêu cầu thất bại (HTTP ${response.status}).`,
        payload.fieldErrors ?? {},
      );
    }
    throw new ApiError(response.status, `Không thể kết nối máy chủ (HTTP ${response.status}).`);
  }

  if (!isJson) {
    throw new ApiError(
      response.status,
      'Phản hồi không hợp lệ (hãy kiểm tra lại cấu hình proxy /api).',
    );
  }

  return (await response.json()) as T;
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(buildApiUrl('/api/health'), {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');

  if (!response.ok) {
    if (isJson) {
      const payload = (await response.json()) as Partial<HealthResponse>;
      if (payload.database === 'DOWN') {
        throw new Error('Backend đang chạy nhưng chưa kết nối được cơ sở dữ liệu.');
      }
    }
    throw new Error(`Không thể kết nối máy chủ (HTTP ${response.status}).`);
  }

  if (!isJson) {
    throw new Error('Phản hồi không hợp lệ (hãy kiểm tra lại cấu hình proxy /api).');
  }

  return (await response.json()) as HealthResponse;
}

export async function fetchMe(signal?: AbortSignal): Promise<AuthUser | null> {
  try {
    return await requestJson<AuthUser>('/api/auth/me', { method: 'GET', signal });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

export function loginUser(payload: LoginPayload): Promise<AuthUser> {
  return requestJson<AuthUser>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function registerUser(payload: RegisterPayload): Promise<AuthUser> {
  return requestJson<AuthUser>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutUser(): Promise<void> {
  return requestJson<void>('/api/auth/logout', {
    method: 'POST',
  });
}

export function fetchCollections(
  params?: { language?: Language | 'ALL'; q?: string },
  signal?: AbortSignal,
): Promise<VocabCollection[]> {
  const search = new URLSearchParams();
  if (params?.language && params.language !== 'ALL') {
    search.set('language', params.language);
  }
  const trimmedQ = params?.q?.trim();
  if (trimmedQ) {
    search.set('q', trimmedQ);
  }
  const queryString = search.toString();
  const path = queryString ? `/api/collections?${queryString}` : '/api/collections';
  return requestJson<VocabCollection[]>(path, { method: 'GET', signal });
}

export function fetchCollection(id: number, signal?: AbortSignal): Promise<VocabCollection> {
  return requestJson<VocabCollection>(`/api/collections/${id}`, { method: 'GET', signal });
}

export function createCollection(payload: CollectionPayload): Promise<VocabCollection> {
  return requestJson<VocabCollection>('/api/collections', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCollection(
  id: number,
  payload: CollectionPayload,
): Promise<VocabCollection> {
  return requestJson<VocabCollection>(`/api/collections/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteCollection(id: number): Promise<void> {
  return requestJson<void>(`/api/collections/${id}`, {
    method: 'DELETE',
  });
}

export function fetchWords(collectionId: number, signal?: AbortSignal): Promise<WordItem[]> {
  return requestJson<WordItem[]>(`/api/collections/${collectionId}/words`, {
    method: 'GET',
    signal,
  });
}

export function createWord(collectionId: number, payload: WordPayload): Promise<WordItem> {
  return requestJson<WordItem>(`/api/collections/${collectionId}/words`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function createWordsBatch(
  collectionId: number,
  payload: BatchCreateWordsPayload,
): Promise<BatchCreateWordsResponse> {
  return requestJson<BatchCreateWordsResponse>(`/api/collections/${collectionId}/words/batch`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateWord(wordId: number, payload: WordPayload): Promise<WordItem> {
  return requestJson<WordItem>(`/api/words/${wordId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteWord(wordId: number): Promise<void> {
  return requestJson<void>(`/api/words/${wordId}`, {
    method: 'DELETE',
  });
}

export type AttemptQuizType =
  | 'FLASHCARD'
  | 'MULTIPLE_CHOICE'
  | 'FILL_BLANK'
  | 'MATCHING'
  | 'LISTENING';

export interface CreateAttemptPayload {
  collectionId: number;
  quizType: AttemptQuizType;
  score: number;
  totalQuestions: number;
  durationSeconds: number;
  correctWordIds: number[];
  wrongWordIds: number[];
}

export interface AttemptItem {
  id: number;
  collectionId: number;
  quizType: AttemptQuizType;
  score: number;
  totalQuestions: number;
  durationSeconds: number;
  wrongWordIds: number[];
  completedAt: string;
}

export function createAttempt(payload: CreateAttemptPayload): Promise<AttemptItem> {
  return requestJson<AttemptItem>('/api/attempts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchAttempts(
  collectionId?: number,
  signal?: AbortSignal,
): Promise<AttemptItem[]> {
  const path = collectionId ? `/api/attempts?collectionId=${collectionId}` : '/api/attempts';
  return requestJson<AttemptItem[]>(path, { method: 'GET', signal });
}

export type KanaScriptType = 'HIRAGANA' | 'KATAKANA' | 'HANGUL';

export interface KanaProgressItem {
  id: number;
  kanaChar: string;
  scriptType: KanaScriptType;
  masteryLevel: number;
  strength?: number;
  nextReviewAt?: string | null;
  correctCount: number;
  wrongCount: number;
  lastPracticedAt: string | null;
}

export interface KanaResultPayload {
  kanaChar: string;
  scriptType: KanaScriptType;
  correct: boolean;
}

export interface LessonProgressSummary {
  lessonId: string;
  times: number;
  bestAccuracy: number;
}

export interface LearnStateResponse {
  lessons: LessonProgressSummary[];
  streakDays: number;
  todayXp: number;
  dueCount: number;
}

export interface CreateKanaSessionPayload {
  sessionId: string;
  lessonId: string | null;
  activityDate: string;
  accuracyPercent: number;
  results: KanaResultPayload[];
}

export interface CreateKanaSessionResponse {
  sessionId: string;
  lessonId: string | null;
  activityDate: string;
  accuracyPercent: number;
  xp: number;
  duplicate: boolean;
  updatedProgress: KanaProgressItem[];
}

export function fetchKanaProgress(
  scriptType?: KanaScriptType,
  signal?: AbortSignal,
): Promise<KanaProgressItem[]> {
  const path = scriptType
    ? `/api/kana/progress?scriptType=${scriptType}`
    : '/api/kana/progress';
  return requestJson<KanaProgressItem[]>(path, { method: 'GET', signal });
}

export function saveKanaResults(results: KanaResultPayload[]): Promise<KanaProgressItem[]> {
  return requestJson<KanaProgressItem[]>('/api/kana/progress/results', {
    method: 'POST',
    body: JSON.stringify({ results }),
  });
}

export function fetchLearnState(
  today?: string,
  signal?: AbortSignal,
): Promise<LearnStateResponse> {
  const path = today
    ? `/api/kana/learn-state?today=${encodeURIComponent(today)}`
    : '/api/kana/learn-state';
  return requestJson<LearnStateResponse>(path, { method: 'GET', signal });
}

export function recordKanaSession(
  payload: CreateKanaSessionPayload,
): Promise<CreateKanaSessionResponse> {
  return requestJson<CreateKanaSessionResponse>('/api/kana/sessions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface ProgressSummary {
  totalCollections: number;
  totalWords: number;
  practicedWords: number;
  totalAttempts: number;
  totalCorrectAnswers: number;
  totalQuestionsAnswered: number;
  accuracyPercent: number;
  wrongWordsCount: number;
  dueWordsCount: number;
  kanaMasteredCount: number;
  kanaTotalCount: number;
  hangulMasteredCount: number;
  hangulTotalCount: number;
}

export interface AttemptHistoryItem {
  id: number;
  collectionId: number;
  collectionTitle: string;
  language: Language;
  quizType: AttemptQuizType;
  score: number;
  totalQuestions: number;
  durationSeconds: number;
  wrongCount: number;
  wrongWordIds: number[];
  completedAt: string;
}

export interface WrongWordItem {
  wordId: number;
  collectionId: number;
  collectionTitle: string;
  language: Language;
  term: string;
  reading: string | null;
  meaning: string;
  correctCount: number;
  wrongCount: number;
  lastPracticedAt: string | null;
  nextReviewAt: string | null;
}

export interface ProgressOverviewResponse {
  summary: ProgressSummary;
  recentAttempts: AttemptHistoryItem[];
  wrongWords: WrongWordItem[];
  dueWords: WrongWordItem[];
}

export interface WordReviewResultPayload {
  wordId: number;
  correct: boolean;
}

export function fetchProgressOverview(signal?: AbortSignal): Promise<ProgressOverviewResponse> {
  return requestJson<ProgressOverviewResponse>('/api/progress/overview', {
    method: 'GET',
    signal,
  });
}

export function saveWordReview(
  results: WordReviewResultPayload[],
): Promise<{ updatedCount: number }> {
  return requestJson<{ updatedCount: number }>('/api/progress/words/review', {
    method: 'POST',
    body: JSON.stringify({ results }),
  });
}
