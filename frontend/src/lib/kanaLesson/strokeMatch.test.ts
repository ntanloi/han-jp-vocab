import { describe, expect, it } from 'vitest';
import {
  type Point,
  SAMPLE_COUNT,
  matchStroke,
  resamplePoints,
  reversePoints,
} from './strokeMatch';

function makeLine(x1: number, y1: number, x2: number, y2: number, steps = 10): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => ({
    x: x1 + ((x2 - x1) * i) / steps,
    y: y1 + ((y2 - y1) * i) / steps,
  }));
}

describe('strokeMatch', () => {
  const stroke1 = makeLine(20, 25, 85, 25);
  const stroke2 = makeLine(52, 12, 52, 90);
  const template = [stroke1, stroke2];

  it('lấy mẫu đúng số điểm cách đều', () => {
    const sampled = resamplePoints(stroke1, SAMPLE_COUNT);
    expect(sampled).toHaveLength(SAMPLE_COUNT);
    expect(sampled[0]).toEqual({ x: 20, y: 25 });
    expect(sampled[sampled.length - 1]).toEqual({ x: 85, y: 25 });
  });

  it('chấp nhận nét đúng và nét lệch nhẹ theo ngưỡng TRACE / WRITE', () => {
    expect(matchStroke(stroke1, template, 0, 'TRACE')).toEqual({ ok: true });

    // Shifted by 14 units: fails TRACE avg distance (12), passes WRITE avg distance (18).
    const shifted = stroke1.map((p) => ({ x: p.x, y: p.y + 14 }));
    expect(matchStroke(shifted, template, 0, 'TRACE')).toMatchObject({
      ok: false,
      reason: 'RETRY',
    });
    expect(matchStroke(shifted, template, 0, 'WRITE')).toEqual({ ok: true });
  });

  it('báo sai hướng nét khi vẽ ngược từ cuối về đầu', () => {
    const reversed = reversePoints(stroke1);
    const result = matchStroke(reversed, template, 0, 'TRACE');
    expect(result).toEqual({
      ok: false,
      reason: 'WRONG_DIRECTION',
      message: 'Sai hướng nét',
    });
  });

  it('báo sai thứ tự nét khi vẽ khớp với nét phía sau', () => {
    const result = matchStroke(stroke2, template, 0, 'TRACE');
    expect(result).toEqual({
      ok: false,
      reason: 'WRONG_ORDER',
      message: 'Sai thứ tự nét',
    });
  });

  it('bỏ kiểm tra tỉ lệ độ dài đối với nét mẫu quá ngắn (< 15)', () => {
    const shortDot = makeLine(72, 18, 80, 22, 4); // length ~8.94 < 15
    // Drawn loop/zig-zag staying very close to the dot but > 2x its length
    const longMark: Point[] = [
      { x: 72, y: 18 },
      { x: 77, y: 24 },
      { x: 74, y: 16 },
      { x: 81, y: 23 },
      { x: 76, y: 19 },
      { x: 80, y: 22 },
    ];
    expect(matchStroke(longMark, [shortDot], 0, 'TRACE')).toEqual({ ok: true });
  });

  it('báo vẽ lại khi nét vẽ hoàn toàn sai hoặc sai tỉ lệ độ dài với nét dài', () => {
    const offStroke = makeLine(10, 80, 40, 80);
    expect(matchStroke(offStroke, template, 0, 'WRITE')).toEqual({
      ok: false,
      reason: 'RETRY',
      message: 'Vẽ lại nét này',
    });

    // Starts/ends near the right positions? No, a short stroke in the middle fails endpoints too.
    // Build a huge detour loop with same start/end (ratio > 1.7 and avg distance > 18)
    const detour: Point[] = [
      { x: 20, y: 25 },
      { x: 52, y: 85 },
      { x: 85, y: 25 },
    ];
    expect(matchStroke(detour, template, 0, 'WRITE')).toMatchObject({
      ok: false,
      reason: 'RETRY',
    });
  });
});
