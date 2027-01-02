export interface Point {
  x: number;
  y: number;
}

export type WriteMode = 'TRACE' | 'WRITE';

export interface StrokeThresholds {
  maxEndpointError: number;
  maxAverageDistance: number;
  minLengthRatio: number;
  maxLengthRatio: number;
}

export const SAMPLE_COUNT = 32;
export const SHORT_STROKE_LENGTH = 15;

export const STROKE_THRESHOLDS: Record<WriteMode, StrokeThresholds> = {
  TRACE: {
    maxEndpointError: 18,
    maxAverageDistance: 12,
    minLengthRatio: 0.6,
    maxLengthRatio: 1.5,
  },
  WRITE: {
    maxEndpointError: 25,
    maxAverageDistance: 18,
    minLengthRatio: 0.5,
    maxLengthRatio: 1.7,
  },
};

export type StrokeMismatchReason = 'WRONG_DIRECTION' | 'WRONG_ORDER' | 'RETRY';

export type StrokeMatchResult =
  | { ok: true }
  | { ok: false; reason: StrokeMismatchReason; message: string };

export function distanceBetweenPoints(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function pathLength(points: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += distanceBetweenPoints(points[i - 1], points[i]);
  }
  return total;
}

export function reversePoints(points: readonly Point[]): Point[] {
  return [...points].reverse();
}

export function resamplePoints(
  points: readonly Point[],
  count: number = SAMPLE_COUNT,
): Point[] {
  if (points.length === 0 || count <= 0) {
    return [];
  }
  if (count === 1 || points.length === 1) {
    return Array.from({ length: count }, () => ({ x: points[0].x, y: points[0].y }));
  }

  const totalLength = pathLength(points);
  if (totalLength === 0) {
    return Array.from({ length: count }, () => ({ x: points[0].x, y: points[0].y }));
  }

  const step = totalLength / (count - 1);
  const result: Point[] = [{ x: points[0].x, y: points[0].y }];

  let segmentIndex = 0;
  let segmentStart = points[0];
  let traveled = 0;

  for (let i = 1; i < count - 1; i++) {
    const targetDist = i * step;

    while (segmentIndex < points.length - 1) {
      const segmentEnd = points[segmentIndex + 1];
      const segLen = distanceBetweenPoints(segmentStart, segmentEnd);

      if (traveled + segLen >= targetDist && segLen > 0) {
        const ratio = (targetDist - traveled) / segLen;
        result.push({
          x: segmentStart.x + (segmentEnd.x - segmentStart.x) * ratio,
          y: segmentStart.y + (segmentEnd.y - segmentStart.y) * ratio,
        });
        break;
      }

      traveled += segLen;
      segmentIndex++;
      segmentStart = segmentEnd;
    }

    if (result.length <= i) {
      const last = points[points.length - 1];
      result.push({ x: last.x, y: last.y });
    }
  }

  const last = points[points.length - 1];
  result.push({ x: last.x, y: last.y });
  return result;
}

export function averagePointDistance(
  a: readonly Point[],
  b: readonly Point[],
): number {
  if (a.length === 0 || b.length === 0) {
    return Number.POSITIVE_INFINITY;
  }

  const sampleA = a.length === b.length ? a : resamplePoints(a, SAMPLE_COUNT);
  const sampleB = a.length === b.length ? b : resamplePoints(b, SAMPLE_COUNT);

  let sum = 0;
  for (let i = 0; i < sampleA.length; i++) {
    sum += distanceBetweenPoints(sampleA[i], sampleB[i]);
  }
  return sum / sampleA.length;
}

function matchesTemplateStroke(
  drawnSampled: readonly Point[],
  drawnLength: number,
  templateSampled: readonly Point[],
  templateLength: number,
  thresholds: StrokeThresholds,
): boolean {
  if (drawnSampled.length === 0 || templateSampled.length === 0) {
    return false;
  }

  const startError = distanceBetweenPoints(drawnSampled[0], templateSampled[0]);
  const endError = distanceBetweenPoints(
    drawnSampled[drawnSampled.length - 1],
    templateSampled[templateSampled.length - 1],
  );
  if (startError > thresholds.maxEndpointError || endError > thresholds.maxEndpointError) {
    return false;
  }

  const avgDist = averagePointDistance(drawnSampled, templateSampled);
  if (avgDist > thresholds.maxAverageDistance) {
    return false;
  }

  // Short strokes (e.g., dakuten marks) skip length-ratio validation per spec.
  if (templateLength >= SHORT_STROKE_LENGTH) {
    if (templateLength <= 0) {
      return false;
    }
    const ratio = drawnLength / templateLength;
    if (ratio < thresholds.minLengthRatio || ratio > thresholds.maxLengthRatio) {
      return false;
    }
  }

  return true;
}

export function matchStroke(
  drawnPoints: readonly Point[],
  templateStrokes: readonly (readonly Point[])[],
  expectedIndex: number,
  mode: WriteMode,
): StrokeMatchResult {
  const expected = templateStrokes[expectedIndex];
  if (!expected || expected.length === 0 || drawnPoints.length === 0) {
    return {
      ok: false,
      reason: 'RETRY',
      message: 'Vẽ lại nét này',
    };
  }

  const thresholds = STROKE_THRESHOLDS[mode];
  const drawnLength = pathLength(drawnPoints);
  const drawnSampled = resamplePoints(drawnPoints, SAMPLE_COUNT);
  const expectedLength = pathLength(expected);
  const expectedSampled = resamplePoints(expected, SAMPLE_COUNT);

  if (
    matchesTemplateStroke(
      drawnSampled,
      drawnLength,
      expectedSampled,
      expectedLength,
      thresholds,
    )
  ) {
    return { ok: true };
  }

  const reversedSampled = reversePoints(drawnSampled);
  if (
    matchesTemplateStroke(
      reversedSampled,
      drawnLength,
      expectedSampled,
      expectedLength,
      thresholds,
    )
  ) {
    return {
      ok: false,
      reason: 'WRONG_DIRECTION',
      message: 'Sai hướng nét',
    };
  }

  for (let i = expectedIndex + 1; i < templateStrokes.length; i++) {
    const later = templateStrokes[i];
    if (!later || later.length === 0) {
      continue;
    }
    const laterLength = pathLength(later);
    const laterSampled = resamplePoints(later, SAMPLE_COUNT);
    if (
      matchesTemplateStroke(
        drawnSampled,
        drawnLength,
        laterSampled,
        laterLength,
        thresholds,
      )
    ) {
      return {
        ok: false,
        reason: 'WRONG_ORDER',
        message: 'Sai thứ tự nét',
      };
    }
  }

  return {
    ok: false,
    reason: 'RETRY',
    message: 'Vẽ lại nét này',
  };
}
