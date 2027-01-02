import { Eraser, Lightbulb, Loader2 } from 'lucide-react';
import { type PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { type ParsedKanaSvg, fetchKanaSvg } from '../../../lib/kanjivg';
import {
  type Point,
  SAMPLE_COUNT,
  SHORT_STROKE_LENGTH,
  type WriteMode,
  matchStroke,
  pathLength,
} from '../../../lib/kanaLesson/strokeMatch';

interface DrawingCanvasProps {
  kanaChar: string;
  mode: WriteMode;
  disabled?: boolean;
  onComplete: (correct: boolean) => void;
  onSvgError: () => void;
}

interface CompletedStroke {
  d: string;
  autoFilled: boolean;
}

interface ParsedViewBox {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

const MAX_MISSES_PER_STROKE = 3;
const AUTO_HINT_MISS_COUNT = 2;
const MIN_MOVE_DELTA = 0.8;
const ACCIDENTAL_TAP_LENGTH = 1.5;

function parseViewBox(raw: string): ParsedViewBox {
  const parts = raw.trim().split(/\s+/).map(Number);
  if (
    parts.length === 4 &&
    parts.every((value) => Number.isFinite(value)) &&
    parts[2] > 0 &&
    parts[3] > 0
  ) {
    return {
      minX: parts[0],
      minY: parts[1],
      width: parts[2],
      height: parts[3],
    };
  }
  return { minX: 0, minY: 0, width: 109, height: 109 };
}

function pointsToSvgPath(points: readonly Point[]): string {
  if (points.length === 0) {
    return '';
  }
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.1).toFixed(1)} ${p.y.toFixed(1)}`;
  }
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    d += ` L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`;
  }
  return d;
}

function sampleSvgPathElement(el: SVGPathElement, count: number): Point[] {
  const total = el.getTotalLength();
  if (!Number.isFinite(total) || total <= 0) {
    const start = el.getPointAtLength(0);
    return Array.from({ length: count }, () => ({ x: start.x, y: start.y }));
  }

  const points: Point[] = [];
  for (let i = 0; i < count; i++) {
    const pt = el.getPointAtLength((total * i) / (count - 1));
    points.push({ x: pt.x, y: pt.y });
  }
  return points;
}

export function DrawingCanvas({
  kanaChar,
  mode,
  disabled = false,
  onComplete,
  onSvgError,
}: DrawingCanvasProps) {
  const [svgData, setSvgData] = useState<ParsedKanaSvg | null>(null);
  const [templatePoints, setTemplatePoints] = useState<Point[][]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const [strokeIndex, setStrokeIndex] = useState(0);
  const [completedStrokes, setCompletedStrokes] = useState<CompletedStroke[]>([]);
  const [activePoints, setActivePoints] = useState<Point[]>([]);
  const [missesOnCurrent, setMissesOnCurrent] = useState(0);
  const [hadFailure, setHadFailure] = useState(false);
  const [hint, setHint] = useState<{ strokeIndex: number; runKey: number } | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    tone: 'info' | 'success' | 'error';
  } | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const templatePathRefs = useRef<(SVGPathElement | null)[]>([]);
  const activePointerIdRef = useRef<number | null>(null);
  const draftPointsRef = useRef<Point[]>([]);
  const completedCalledRef = useRef(false);
  const svgErrorCalledRef = useRef(false);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onSvgErrorRef = useRef(onSvgError);
  onSvgErrorRef.current = onSvgError;

  const viewBox = useMemo(
    () => parseViewBox(svgData?.viewBox ?? '0 0 109 109'),
    [svgData?.viewBox],
  );

  // Reset and fetch KanjiVG SVG whenever target character changes.
  useEffect(() => {
    const controller = new AbortController();

    setSvgData(null);
    setTemplatePoints([]);
    setLoading(true);
    setLoadFailed(false);
    setStrokeIndex(0);
    setCompletedStrokes([]);
    setActivePoints([]);
    setMissesOnCurrent(0);
    setHadFailure(false);
    setHint(null);
    setStatusMessage(null);

    templatePathRefs.current = [];
    activePointerIdRef.current = null;
    draftPointsRef.current = [];
    completedCalledRef.current = false;
    svgErrorCalledRef.current = false;

    fetchKanaSvg(kanaChar, controller.signal)
      .then((parsed) => {
        if (controller.signal.aborted) {
          return;
        }
        setSvgData(parsed);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setLoading(false);
        setLoadFailed(true);
        if (!svgErrorCalledRef.current) {
          svgErrorCalledRef.current = true;
          onSvgErrorRef.current();
        }
      });

    return () => controller.abort();
  }, [kanaChar]);

  // Sample mounted hidden SVG path elements (more reliable than detached paths on iOS Safari).
  useEffect(() => {
    if (!svgData) {
      return;
    }

    try {
      const sampled: Point[][] = [];
      for (let i = 0; i < svgData.paths.length; i++) {
        const el = templatePathRefs.current[i];
        if (!el || typeof el.getTotalLength !== 'function' || typeof el.getPointAtLength !== 'function') {
          throw new Error('Trình duyệt không hỗ trợ lấy mẫu nét SVG.');
        }
        sampled.push(sampleSvgPathElement(el, SAMPLE_COUNT));
      }
      setTemplatePoints(sampled);
    } catch {
      setLoadFailed(true);
      if (!svgErrorCalledRef.current) {
        svgErrorCalledRef.current = true;
        onSvgErrorRef.current();
      }
    }
  }, [svgData]);

  // Notify parent once after all strokes are completed.
  useEffect(() => {
    if (
      svgData &&
      templatePoints.length > 0 &&
      strokeIndex >= templatePoints.length &&
      !completedCalledRef.current
    ) {
      completedCalledRef.current = true;
      onCompleteRef.current(!hadFailure);
    }
  }, [svgData, templatePoints.length, strokeIndex, hadFailure]);

  const totalStrokes = svgData?.paths.length ?? 0;
  const isFinished = totalStrokes > 0 && strokeIndex >= totalStrokes;
  const canDraw = !disabled && !loading && !loadFailed && templatePoints.length > 0 && !isFinished;

  function toViewBoxPoint(clientX: number, clientY: number): Point | null {
    const svg = svgRef.current;
    if (!svg) {
      return null;
    }
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return null;
    }

    // Match preserveAspectRatio="xMidYMid meet" across desktop zoom, mobile DPR, and resizing.
    const scale = Math.min(rect.width / viewBox.width, rect.height / viewBox.height);
    const renderedWidth = viewBox.width * scale;
    const renderedHeight = viewBox.height * scale;
    const offsetX = rect.left + (rect.width - renderedWidth) / 2;
    const offsetY = rect.top + (rect.height - renderedHeight) / 2;

    return {
      x: viewBox.minX + (clientX - offsetX) / scale,
      y: viewBox.minY + (clientY - offsetY) / scale,
    };
  }

  function handlePointerDown(event: ReactPointerEvent<SVGSVGElement>) {
    if (!canDraw || activePointerIdRef.current !== null) {
      return;
    }
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    const pt = toViewBoxPoint(event.clientX, event.clientY);
    if (!pt) {
      return;
    }

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Some embedded webviews reject synthetic pointer capture.
    }

    activePointerIdRef.current = event.pointerId;
    draftPointsRef.current = [pt];
    setActivePoints([pt]);
  }

  function handlePointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    if (activePointerIdRef.current !== event.pointerId) {
      return;
    }

    const pt = toViewBoxPoint(event.clientX, event.clientY);
    if (!pt) {
      return;
    }

    const current = draftPointsRef.current;
    const last = current[current.length - 1];
    if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < MIN_MOVE_DELTA) {
      return;
    }

    const next = [...current, pt];
    draftPointsRef.current = next;
    setActivePoints(next);
  }

  function finishStroke(pointerId: number) {
    if (activePointerIdRef.current !== pointerId) {
      return;
    }
    activePointerIdRef.current = null;

    const drawn = draftPointsRef.current;
    draftPointsRef.current = [];
    setActivePoints([]);

    if (!canDraw || drawn.length === 0) {
      return;
    }

    const expectedTemplate = templatePoints[strokeIndex];
    if (!expectedTemplate) {
      return;
    }

    const drawnLen = pathLength(drawn);
    const templateLen = pathLength(expectedTemplate);
    if (drawnLen < ACCIDENTAL_TAP_LENGTH && templateLen >= SHORT_STROKE_LENGTH) {
      return;
    }

    const result = matchStroke(drawn, templatePoints, strokeIndex, mode);
    if (result.ok) {
      const nextIndex = strokeIndex + 1;
      setCompletedStrokes((prev) => [
        ...prev,
        { d: pointsToSvgPath(drawn), autoFilled: false },
      ]);
      setStrokeIndex(nextIndex);
      setMissesOnCurrent(0);
      setHint(null);
      setStatusMessage(
        nextIndex < templatePoints.length
          ? { text: `Tốt lắm! Tiếp tục nét ${nextIndex + 1}.`, tone: 'success' }
          : { text: 'Đã hoàn thành tất cả các nét!', tone: 'success' },
      );
      return;
    }

    const nextMisses = missesOnCurrent + 1;
    if (nextMisses >= MAX_MISSES_PER_STROKE && svgData) {
      const autoPath = svgData.paths[strokeIndex];
      const nextIndex = strokeIndex + 1;
      setCompletedStrokes((prev) => [
        ...prev,
        { d: autoPath, autoFilled: true },
      ]);
      setHadFailure(true);
      setStrokeIndex(nextIndex);
      setMissesOnCurrent(0);
      setHint(null);
      setStatusMessage({
        text: 'Đã tự điền nét này — chữ này sẽ quay lại để ôn thêm.',
        tone: 'error',
      });
      return;
    }

    setMissesOnCurrent(nextMisses);
    setStatusMessage({
      text: `${result.message} (${nextMisses}/${MAX_MISSES_PER_STROKE})`,
      tone: 'error',
    });

    if (nextMisses === AUTO_HINT_MISS_COUNT) {
      setHint((prev) => ({
        strokeIndex,
        runKey: (prev?.runKey ?? 0) + 1,
      }));
    }
  }

  function handlePointerUp(event: ReactPointerEvent<SVGSVGElement>) {
    finishStroke(event.pointerId);
  }

  function handlePointerCancel(event: ReactPointerEvent<SVGSVGElement>) {
    finishStroke(event.pointerId);
  }

  function handleClear() {
    if (disabled || loading || !svgData) {
      return;
    }
    activePointerIdRef.current = null;
    draftPointsRef.current = [];
    setActivePoints([]);
    setCompletedStrokes([]);
    setStrokeIndex(0);
    setMissesOnCurrent(0);
    setHint(null);
    setStatusMessage({ text: 'Đã xoá nét vẽ, bạn thử vẽ lại từ nét 1 nhé.', tone: 'info' });
  }

  function handleHint() {
    if (disabled || loading || !svgData || isFinished) {
      return;
    }
    setHint((prev) => ({
      strokeIndex,
      runKey: (prev?.runKey ?? 0) + 1,
    }));
    setStatusMessage({
      text: `Gợi ý hướng vẽ nét ${strokeIndex + 1}.`,
      tone: 'info',
    });
  }

  const centerX = viewBox.minX + viewBox.width / 2;
  const centerY = viewBox.minY + viewBox.height / 2;
  const activeHintPath =
    hint && svgData && svgData.paths[hint.strokeIndex] ? svgData.paths[hint.strokeIndex] : null;
  const activePathD = useMemo(() => pointsToSvgPath(activePoints), [activePoints]);

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="relative w-full max-w-[300px] sm:max-w-[340px] md:max-w-[360px] aspect-square mx-auto select-none">
        {loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-3xl border border-paper-line bg-white/90 text-xs text-ink-muted">
            <Loader2 className="h-5 w-5 animate-spin text-ink" />
            <span>Đang tải nét mẫu...</span>
          </div>
        )}

        {loadFailed && !loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-3xl border border-paper-line bg-white/90 px-4 text-center text-xs text-ink-muted">
            Không tải được dữ liệu nét viết, đang chuyển sang câu tiếp theo...
          </div>
        )}

        <svg
          ref={svgRef}
          viewBox={svgData?.viewBox ?? '0 0 109 109'}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={
            mode === 'TRACE'
              ? `Ô tô theo nét chữ ${kanaChar}`
              : 'Ô viết chữ theo trí nhớ'
          }
          style={{ touchAction: 'none' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          className={`h-full w-full touch-none overscroll-none rounded-3xl border-2 border-paper-line bg-white shadow-xs ${
            canDraw ? 'cursor-crosshair' : 'cursor-default'
          }`}
        >
          {/* Crosshair practice grid (genkōyōshi style) */}
          <g aria-hidden="true">
            <line
              x1={centerX}
              y1={viewBox.minY}
              x2={centerX}
              y2={viewBox.minY + viewBox.height}
              stroke="#e2d9c9"
              strokeWidth={0.7}
              strokeDasharray="3 3"
            />
            <line
              x1={viewBox.minX}
              y1={centerY}
              x2={viewBox.minX + viewBox.width}
              y2={centerY}
              stroke="#e2d9c9"
              strokeWidth={0.7}
              strokeDasharray="3 3"
            />
            <line
              x1={viewBox.minX}
              y1={viewBox.minY}
              x2={viewBox.minX + viewBox.width}
              y2={viewBox.minY + viewBox.height}
              stroke="#e2d9c9"
              strokeWidth={0.4}
              strokeDasharray="2 4"
              opacity={0.55}
            />
            <line
              x1={viewBox.minX + viewBox.width}
              y1={viewBox.minY}
              x2={viewBox.minX}
              y2={viewBox.minY + viewBox.height}
              stroke="#e2d9c9"
              strokeWidth={0.4}
              strokeDasharray="2 4"
              opacity={0.55}
            />
          </g>

          {/* Hidden template paths used for browser-safe equidistant sampling */}
          {svgData && (
            <g aria-hidden="true" opacity={0} pointerEvents="none">
              {svgData.paths.map((d, idx) => (
                <path
                  key={`sample-${idx}`}
                  ref={(el) => {
                    templatePathRefs.current[idx] = el;
                  }}
                  d={d}
                  fill="none"
                  stroke="none"
                />
              ))}
            </g>
          )}

          {/* Faint template outline for TRACE mode only (never leaked in WRITE mode) */}
          {svgData && mode === 'TRACE' && (
            <g aria-hidden="true" pointerEvents="none">
              {svgData.paths.map((d, idx) => (
                <path
                  key={`guide-${idx}`}
                  d={d}
                  fill="none"
                  stroke={idx === strokeIndex ? '#c8bfb0' : '#e6dfd3'}
                  strokeWidth={idx === strokeIndex ? 5.5 : 4.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
              {svgData.numbers.map((num, idx) => (
                <text
                  key={`num-${idx}`}
                  transform={num.transform}
                  fontSize="7"
                  fontWeight={idx === strokeIndex ? '700' : '500'}
                  fill={idx === strokeIndex ? '#c84236' : '#a8a095'}
                >
                  {num.text}
                </text>
              ))}
            </g>
          )}

          {/* Completed strokes (solid ink for user, vermilion dashed for auto-filled) */}
          <g aria-hidden="true" pointerEvents="none">
            {completedStrokes.map((stroke, idx) => (
              <path
                key={`done-${idx}`}
                d={stroke.d}
                fill="none"
                stroke={stroke.autoFilled ? '#c84236' : '#1f2a44'}
                strokeWidth={5.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={stroke.autoFilled ? '3 3' : undefined}
              />
            ))}
          </g>

          {/* Animated stroke hint (shown when user presses Gợi ý or after 2 misses) */}
          {activeHintPath && hint && (
            <path
              key={`hint-${hint.strokeIndex}-${hint.runKey}`}
              d={activeHintPath}
              pathLength={1}
              fill="none"
              stroke="#2b7a6b"
              strokeWidth={5.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
              className="kana-stroke-animated"
            />
          )}

          {/* Live stroke currently being drawn */}
          {activePathD && (
            <path
              d={activePathD}
              fill="none"
              stroke="#1f2a44"
              strokeWidth={5.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          )}
        </svg>
      </div>

      {/* Stroke progress + action controls */}
      <div className="flex w-full max-w-[300px] sm:max-w-[340px] md:max-w-[360px] flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-washi px-3 py-1.5 text-xs font-semibold text-ink-muted">
          {totalStrokes > 0
            ? `Nét ${Math.min(strokeIndex + 1, totalStrokes)} / ${totalStrokes}`
            : 'Đang chuẩn bị...'}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled || loading || !svgData || isFinished}
            onClick={handleHint}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-paper-line bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-washi disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Lightbulb className="h-3.5 w-3.5 text-jade" />
            Gợi ý
          </button>
          <button
            type="button"
            disabled={disabled || loading || !svgData || completedStrokes.length === 0}
            onClick={handleClear}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-paper-line bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-washi disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Eraser className="h-3.5 w-3.5 text-ink-muted" />
            Xoá
          </button>
        </div>
      </div>

      <div aria-live="polite" className="min-h-5 text-center text-xs font-medium">
        {statusMessage && (
          <p
            className={
              statusMessage.tone === 'error'
                ? 'text-vermilion'
                : statusMessage.tone === 'success'
                  ? 'text-jade'
                  : 'text-ink-muted'
            }
          >
            {statusMessage.text}
          </p>
        )}
      </div>

      <p className="text-center text-[10px] text-ink-muted/75">
        Thứ tự nét: KanjiVG (CC BY-SA 3.0)
      </p>
    </div>
  );
}
