import { Hash, Loader2, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { type ParsedKanaSvg, fetchKanaSvg } from '../../lib/kanjivg';

interface KanaStrokeViewerProps {
  text: string;
}

interface GlyphState {
  char: string;
  loading: boolean;
  svg: ParsedKanaSvg | null;
  error: string | null;
}

export function KanaStrokeViewer({ text }: KanaStrokeViewerProps) {
  const chars = Array.from(text);
  const [glyphs, setGlyphs] = useState<GlyphState[]>(() =>
    chars.map((char) => ({ char, loading: true, svg: null, error: null })),
  );
  const [replayKey, setReplayKey] = useState(0);
  const [showNumbers, setShowNumbers] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const list = Array.from(text);

    setGlyphs(list.map((char) => ({ char, loading: true, svg: null, error: null })));

    list.forEach((char, idx) => {
      fetchKanaSvg(char, controller.signal)
        .then((svg) => {
          setGlyphs((prev) =>
            prev.map((item, i) =>
              i === idx ? { char, loading: false, svg, error: null } : item,
            ),
          );
        })
        .catch((err) => {
          if (controller.signal.aborted) {
            return;
          }
          setGlyphs((prev) =>
            prev.map((item, i) =>
              i === idx
                ? {
                    char,
                    loading: false,
                    svg: null,
                    error: err instanceof Error ? err.message : 'Không tải được nét viết.',
                  }
                : item,
            ),
          );
        });
    });

    return () => controller.abort();
  }, [text, reloadTick]);

  const anyLoaded = glyphs.some((g) => g.svg !== null);
  const anyError = glyphs.some((g) => g.error !== null);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-3">
        {glyphs.map((glyph, idx) => (
          <div
            key={`${glyph.char}-${idx}-${replayKey}`}
            className={`relative flex items-center justify-center overflow-hidden rounded-2xl border border-paper-line bg-white ${
              chars.length > 1 ? 'h-32 w-32 sm:h-40 sm:w-40' : 'h-44 w-44 sm:h-52 sm:w-52'
            }`}
          >
            {/* Crosshair guide grid */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full text-paper-line"
              viewBox="0 0 100 100"
            >
              <line x1="50" y1="0" x2="50" y2="100" stroke="currentColor" strokeDasharray="3 3" strokeWidth="0.8" />
              <line x1="0" y1="50" x2="100" y2="50" stroke="currentColor" strokeDasharray="3 3" strokeWidth="0.8" />
            </svg>

            {glyph.loading ? (
              <Loader2 className="h-6 w-6 animate-spin text-ink-muted" />
            ) : glyph.svg ? (
              <svg
                viewBox={glyph.svg.viewBox}
                className="relative h-[88%] w-[88%]"
                role="img"
                aria-label={`Thứ tự nét viết chữ ${glyph.char}`}
              >
                {/* Faint guide strokes */}
                {glyph.svg.paths.map((d, strokeIndex) => (
                  <path
                    key={`guide-${strokeIndex}`}
                    d={d}
                    fill="none"
                    stroke="#e2d9c9"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
                {/* Animated stroke paths */}
                {glyph.svg.paths.map((d, strokeIndex) => (
                  <path
                    key={`stroke-${strokeIndex}`}
                    d={d}
                    fill="none"
                    stroke="#1f2a44"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pathLength={1}
                    className="kana-stroke-animated"
                    style={{ animationDelay: `${strokeIndex * 0.48}s` }}
                  />
                ))}
                {/* Stroke order numbers */}
                {showNumbers &&
                  glyph.svg.numbers.map((num, numIndex) => (
                    <text
                      key={`num-${numIndex}`}
                      transform={num.transform}
                      fill="#c84236"
                      fontSize="8"
                      fontWeight="700"
                    >
                      {num.text}
                    </text>
                  ))}
              </svg>
            ) : (
              <div className="relative flex flex-col items-center justify-center gap-1 p-3 text-center">
                <span className="font-jp text-5xl font-bold text-ink">{glyph.char}</span>
                <span className="text-[10px] leading-tight text-ink-muted">{glyph.error}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {anyLoaded && (
          <>
            <button
              type="button"
              onClick={() => setReplayKey((prev) => prev + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-paper-line bg-washi px-3 py-1.5 text-xs font-semibold text-ink hover:bg-paper-line/60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Xem lại nét
            </button>
            <button
              type="button"
              onClick={() => setShowNumbers((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                showNumbers
                  ? 'border-vermilion/40 bg-vermilion-soft text-vermilion'
                  : 'border-paper-line bg-white text-ink-muted hover:text-ink'
              }`}
            >
              <Hash className="h-3.5 w-3.5" />
              {showNumbers ? 'Ẩn số nét' : 'Hiện số nét'}
            </button>
          </>
        )}
        {anyError && (
          <button
            type="button"
            onClick={() => setReloadTick((prev) => prev + 1)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-paper-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-washi"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Tải lại SVG
          </button>
        )}
      </div>

      <p className="text-center text-[11px] text-ink-muted">
        Dữ liệu thứ tự nét:{' '}
        <a
          href="https://kanjivg.tagaini.net/"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 hover:text-ink"
        >
          KanjiVG
        </a>{' '}
        (© Ulrich Apel, giấy phép CC BY-SA 3.0).
      </p>
    </div>
  );
}
