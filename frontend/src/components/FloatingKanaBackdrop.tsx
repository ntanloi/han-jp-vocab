import { type CSSProperties, useEffect, useState } from 'react';

interface Tile {
  char: string;
  className: string;
  style: CSSProperties;
}

const TILES: Tile[] = [
  {
    char: 'あ',
    className: 'font-jp text-vermilion/25 top-6 left-3 sm:left-10',
    style: { '--tile-rotate': '-10deg', animationDelay: '0s' } as CSSProperties,
  },
  {
    char: 'ア',
    className: 'font-jp text-vermilion/20 top-24 right-4 sm:right-12',
    style: { '--tile-rotate': '12deg', animationDelay: '1.2s' } as CSSProperties,
  },
  {
    char: '한',
    className: 'font-kr text-jade/25 bottom-24 left-4 sm:left-14',
    style: { '--tile-rotate': '8deg', animationDelay: '2.1s' } as CSSProperties,
  },
  {
    char: '글',
    className: 'font-kr text-jade/20 bottom-10 right-6 sm:right-16',
    style: { '--tile-rotate': '-9deg', animationDelay: '0.7s' } as CSSProperties,
  },
];

/**
 * Lightweight CSS 3D floating kana/hangul backdrop with subtle mouse parallax.
 * Zero Three.js bundle cost and fully disabled under prefers-reduced-motion.
 */
export function FloatingKanaBackdrop() {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    function handleMouseMove(event: MouseEvent) {
      const nx = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 14;
      const ny = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 14;
      setTilt({ x: nx, y: ny });
    }
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className="relative h-full w-full transition-transform duration-300 ease-out"
        style={{
          transform: `perspective(900px) rotateY(${tilt.x * 0.35}deg) rotateX(${-tilt.y * 0.35}deg) translate3d(${tilt.x}px, ${tilt.y}px, 0)`,
        }}
      >
        {TILES.map((tile) => (
          <span
            key={tile.char}
            style={tile.style}
            className={`floating-kana-tile absolute flex h-16 w-16 select-none items-center justify-center rounded-2xl border border-paper-line/70 bg-white/45 text-3xl font-bold shadow-xs backdrop-blur-[1px] sm:h-20 sm:w-20 sm:text-4xl ${tile.className}`}
          >
            {tile.char}
          </span>
        ))}
      </div>
    </div>
  );
}
