import { useEffect, useRef } from 'react';

interface NewYear2027MotionProps {
  theme: 'light' | 'dark';
  burstTrigger: number;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
  radius: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
  drag: number;
  gravity: number;
  twinklePhase: number;
  isGlitter: boolean;
}

interface AmbientMote {
  x: number;
  y: number;
  size: number;
  speedY: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  alpha: number;
  color: string;
  rotation: number;
  spin: number;
  shape: 'dot' | 'diamond' | 'bar';
}

const DARK_PALETTE = ['#E3FF00', '#F5C542', '#FFF3B0', '#FFFFFF', '#C9FF40'];
const LIGHT_PALETTE = ['#8FA600', '#B8860B', '#D4A017', '#262626', '#A3B800'];

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)] ?? items[0];
}

function getSafeBurstCenter(width: number, height: number, side?: 'left' | 'right' | 'top') {
  const chosen = side ?? pick<'left' | 'right' | 'top'>(['left', 'right', 'left', 'right', 'top']);
  if (chosen === 'top') {
    return {
      x: width * (0.24 + Math.random() * 0.52),
      y: height * (0.09 + Math.random() * 0.14),
    };
  }
  if (chosen === 'left') {
    return {
      x: width * (0.08 + Math.random() * 0.19),
      y: height * (0.14 + Math.random() * 0.34),
    };
  }
  return {
    x: width * (0.73 + Math.random() * 0.19),
    y: height * (0.14 + Math.random() * 0.34),
  };
}

export function NewYear2027Motion({ theme, burstTrigger }: NewYear2027MotionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const triggerRef = useRef<(() => void) | null>(null);
  const initialMountRef = useRef(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let nextLaunchTimer = 0;
    let lastTime = performance.now();

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    let motes: AmbientMote[] = [];

    const seedMotes = () => {
      const count = Math.max(16, Math.min(34, Math.floor(width / 46)));
      motes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 1.6 + Math.random() * 2.8,
        speedY: 10 + Math.random() * 18,
        swayAmp: 10 + Math.random() * 24,
        swaySpeed: 0.45 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        alpha: theme === 'dark' ? 0.16 + Math.random() * 0.34 : 0.16 + Math.random() * 0.28,
        color: pick(palette),
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.9,
        shape: pick<'dot' | 'diamond' | 'bar'>(['dot', 'diamond', 'bar']),
      }));
    };

    const drawStaticReducedFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const positions = [
        { x: width * 0.16, y: height * 0.24, r: 42 },
        { x: width * 0.84, y: height * 0.22, r: 46 },
      ];
      for (const pos of positions) {
        const color = palette[0];
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.globalAlpha = theme === 'dark' ? 0.42 : 0.3;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 12; i++) {
          const angle = (Math.PI * 2 * i) / 12;
          ctx.beginPath();
          ctx.moveTo(Math.cos(angle) * 10, Math.sin(angle) * 10);
          ctx.lineTo(Math.cos(angle) * pos.r, Math.sin(angle) * pos.r);
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedMotes();
      if (prefersReduced) {
        drawStaticReducedFrame();
      }
    };

    const explode = (cx: number, cy: number, baseColor: string, intensity = 1) => {
      const isCompact = width < 640;
      const count = Math.round((isCompact ? 20 : 34) * intensity);
      const accent = pick(palette);

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const ringFactor = i % 2 === 0 ? 1 : 0.62;
        const speed = (65 + Math.random() * 115) * ringFactor * (isCompact ? 0.72 : 1) * intensity;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.52 + Math.random() * 0.42,
          color: i % 3 === 0 ? accent : baseColor,
          size: (i % 3 === 0 ? 2.4 : 1.7) + Math.random() * 1.1,
          drag: 0.962,
          gravity: 48,
          twinklePhase: Math.random() * Math.PI * 2,
          isGlitter: i % 4 === 0,
        });
      }

      // Inner delicate ring of short warm sparkles
      const coreCount = isCompact ? 8 : 12;
      for (let i = 0; i < coreCount; i++) {
        const angle = (Math.PI * 2 * i) / coreCount;
        const speed = (28 + Math.random() * 24) * (isCompact ? 0.7 : 1);
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.95,
          decay: 0.9 + Math.random() * 0.35,
          color: theme === 'dark' ? '#FFFFFF' : palette[1],
          size: 1.5,
          drag: 0.94,
          gravity: 22,
          twinklePhase: Math.random() * Math.PI * 2,
          isGlitter: true,
        });
      }
    };

    const launchRocket = (side?: 'left' | 'right' | 'top', intensity = 1) => {
      if (width < 200 || height < 200) return;
      const target = getSafeBurstCenter(width, height, side);
      const startX = target.x + (Math.random() - 0.5) * Math.min(72, width * 0.08);
      const startY = height * (0.86 + Math.random() * 0.14);
      const travelTime = 0.68 + Math.random() * 0.24;
      const vy = -((startY - target.y) / travelTime);
      const vx = (target.x - startX) / travelTime;

      rockets.push({
        x: startX,
        y: startY,
        vx,
        vy,
        targetY: target.y,
        color: pick(palette),
        trail: [],
        radius: intensity > 1 ? 2.6 : 2.1,
      });
    };

    const fireSalute = () => {
      if (prefersReduced) {
        drawStaticReducedFrame();
        return;
      }
      launchRocket('left', 1.15);
      window.setTimeout(() => launchRocket('right', 1.18), 180);
      window.setTimeout(() => launchRocket('top', 1.05), 390);
      window.setTimeout(() => launchRocket('left', 0.95), 680);
      window.setTimeout(() => launchRocket('right', 1.0), 860);
    };

    triggerRef.current = fireSalute;

    resize();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(canvas);
    window.addEventListener('resize', resize);

    if (prefersReduced) {
      return () => {
        resizeObserver?.disconnect();
        window.removeEventListener('resize', resize);
        triggerRef.current = null;
      };
    }

    // Opening 2027 welcome volley
    const openingTimers = [
      window.setTimeout(() => launchRocket('left', 1.1), 160),
      window.setTimeout(() => launchRocket('right', 1.15), 520),
      window.setTimeout(() => launchRocket('top', 0.95), 980),
    ];

    const render = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      const dt = Math.min(Math.max(rawDt, 0.008), 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // Ambient floating celebration motes
      for (const m of motes) {
        m.y -= m.speedY * dt;
        m.rotation += m.spin * dt;
        if (m.y < -14) {
          m.y = height + 12;
          m.x = Math.random() * width;
        }
        const drawX = m.x + Math.sin(now * 0.001 * m.swaySpeed + m.phase) * m.swayAmp;
        ctx.save();
        ctx.translate(drawX, m.y);
        ctx.rotate(m.rotation);
        ctx.globalAlpha = m.alpha * (0.7 + 0.3 * Math.sin(now * 0.002 + m.phase));
        ctx.fillStyle = m.color;
        if (m.shape === 'dot') {
          ctx.beginPath();
          ctx.arc(0, 0, m.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else if (m.shape === 'diamond') {
          const s = m.size;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.65, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s * 0.65, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-m.size * 1.1, -m.size * 0.3, m.size * 2.2, m.size * 0.6);
        }
        ctx.restore();
      }

      // Rockets ascending
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.x += r.vx * dt;
        r.y += r.vy * dt;

        // Draw delicate tail
        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          const progress = (t + 1) / r.trail.length;
          ctx.save();
          ctx.globalAlpha = progress * (theme === 'dark' ? 0.55 : 0.42);
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r.radius * progress * 0.78, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = theme === 'dark' ? 0.92 : 0.78;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (r.y <= r.targetY) {
          explode(r.x, r.y, r.color, r.radius > 2.3 ? 1.15 : 1);
          rockets.splice(i, 1);
        }
      }

      // Exploding starburst sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        const prevX = s.x;
        const prevY = s.y;
        const dragStep = Math.pow(s.drag, dt * 60);
        s.vx *= dragStep;
        s.vy = s.vy * dragStep + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.alpha -= s.decay * dt;

        if (s.alpha <= 0.01) {
          sparks.splice(i, 1);
          continue;
        }

        const twinkle = s.isGlitter
          ? 0.55 + 0.45 * Math.abs(Math.sin(now * 0.014 + s.twinklePhase))
          : 1;
        const alpha = Math.max(0, Math.min(1, s.alpha * twinkle * (theme === 'dark' ? 0.92 : 0.78)));

        ctx.save();
        ctx.globalAlpha = alpha * 0.72;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size * 0.72;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Periodic ambient firework launch
      nextLaunchTimer -= dt;
      if (nextLaunchTimer <= 0) {
        if (document.visibilityState === 'visible' && rockets.length < 3) {
          launchRocket();
        }
        nextLaunchTimer = 2.4 + Math.random() * 1.9;
      }

      rafId = window.requestAnimationFrame(render);
    };

    nextLaunchTimer = 2.2;
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      openingTimers.forEach((id) => window.clearTimeout(id));
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      triggerRef.current = null;
    };
  }, [theme]);

  useEffect(() => {
    if (initialMountRef.current) {
      initialMountRef.current = false;
      return;
    }
    triggerRef.current?.();
  }, [burstTrigger]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
