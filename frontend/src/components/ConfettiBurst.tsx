import { useEffect, useRef } from 'react';

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
}

const COLORS = ['#c84236', '#2b7a6b', '#1f2a44', '#d99b26', '#e8c4b8'];

/**
 * Lightweight zero-dependency canvas confetti burst for 100% scores.
 */
export function ConfettiBurst() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const width = (canvas.width = window.innerWidth);
    const height = (canvas.height = window.innerHeight);

    const particles: ConfettiParticle[] = Array.from({ length: 70 }, () => ({
      x: width / 2 + (Math.random() - 0.5) * 140,
      y: height * 0.28 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 10,
      vy: -Math.random() * 10 - 3,
      size: Math.random() * 6 + 4,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.25,
    }));

    let frameId = 0;
    const start = performance.now();
    const durationMs = 2400;

    function draw(now: number) {
      const elapsed = now - start;
      ctx!.clearRect(0, 0, width, height);
      const alpha = Math.max(0, 1 - elapsed / durationMs);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.rotation += p.rotationSpeed;

        ctx!.save();
        ctx!.globalAlpha = alpha;
        ctx!.translate(p.x, p.y);
        ctx!.rotate(p.rotation);
        ctx!.fillStyle = p.color;
        ctx!.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx!.restore();
      }

      if (elapsed < durationMs) {
        frameId = window.requestAnimationFrame(draw);
      } else {
        ctx!.clearRect(0, 0, width, height);
      }
    }

    frameId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />
  );
}
