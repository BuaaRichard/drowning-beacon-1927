import React, { useEffect, useRef } from 'react';
import type { GamePhase } from '../game/types';

interface AtmosphereCanvasProps {
  sanity: number;
  maxSanity: number;
  doom: number;
  maxDoom: number;
  phase: GamePhase;
  beaconFlash?: boolean;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface Spore {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  teal: boolean;
}

interface PhantomEye {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

export const AtmosphereCanvas: React.FC<AtmosphereCanvasProps> = ({
  sanity,
  maxSanity,
  doom,
  maxDoom,
  phase,
  beaconFlash = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ sanity, maxSanity, doom, maxDoom, phase, beaconFlash });
  const mouseRef = useRef({ x: -1000, y: -1000 });

  useEffect(() => {
    propsRef.current = { sanity, maxSanity, doom, maxDoom, phase, beaconFlash };
  }, [sanity, maxSanity, doom, maxDoom, phase, beaconFlash]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const onMove = (e: MouseEvent) => {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
    };
    window.addEventListener('mousemove', onMove);

    const rain: RainDrop[] = Array.from({ length: 85 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      len: 14 + Math.random() * 24,
      speed: 6 + Math.random() * 8,
      alpha: 0.06 + Math.random() * 0.12,
    }));

    const spores: Spore[] = Array.from({ length: 42 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.15 - Math.random() * 0.4,
      r: 1.1 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      teal: Math.random() > 0.45,
    }));

    const eyes: PhantomEye[] = [];
    let t = 0;
    let rafId = 0;

    const draw = () => {
      t += 0.016;
      const { sanity: san, doom: dm, maxDoom: mDm, phase: ph, beaconFlash: flash } = propsRef.current;
      const madness = Math.max(0, Math.min(1, (7 - san) / 6)); // 0 when lucid, 1 at san=1
      const doomRatio = Math.min(1, dm / Math.max(1, mDm));

      ctx.clearRect(0, 0, width, height);

      // 1. Subtle deep oceanic fog gradient wash
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        width * 0.08,
        width * 0.5,
        height * 0.5,
        width * 0.78
      );
      if (madness > 0.5) {
        bgGrad.addColorStop(0, 'rgba(13, 42, 46, 0.14)');
        bgGrad.addColorStop(0.6, 'rgba(6, 15, 24, 0.34)');
        bgGrad.addColorStop(1, 'rgba(3, 6, 12, 0.78)');
      } else {
        bgGrad.addColorStop(0, 'rgba(20, 32, 46, 0.08)');
        bgGrad.addColorStop(0.6, 'rgba(7, 13, 22, 0.28)');
        bgGrad.addColorStop(1, 'rgba(3, 6, 11, 0.72)');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Rotating Lighthouse Fresnel Beam (originates upper-left on title, top-center in play)
      const beamOriginX = ph === 'title' ? width * 0.27 : width * 0.5;
      const beamOriginY = ph === 'title' ? height * 0.18 : -height * 0.12;
      const sweepAngle =
        ph === 'title'
          ? 0.26 + Math.sin(t * 0.28) * 0.18
          : Math.PI * 0.5 + Math.sin(t * 0.24) * 0.78;
      const beamLen = Math.max(width, height) * 1.45;
      const spread = flash ? 0.32 : 0.14 + madness * 0.04;

      ctx.save();
      ctx.translate(beamOriginX, beamOriginY);
      ctx.rotate(sweepAngle);
      const beamGrad = ctx.createLinearGradient(0, 0, beamLen, 0);
      const beamColor = flash
        ? 'rgba(255, 228, 158,'
        : madness > 0.55
          ? 'rgba(56, 204, 184,'
          : 'rgba(218, 174, 96,';
      const baseOpacity = flash ? 0.42 : ph === 'title' ? 0.13 : 0.075;
      beamGrad.addColorStop(0, `${beamColor} ${baseOpacity * 1.6})`);
      beamGrad.addColorStop(0.45, `${beamColor} ${baseOpacity * 0.55})`);
      beamGrad.addColorStop(1, `${beamColor} 0)`);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(beamLen, -Math.tan(spread) * beamLen);
      ctx.lineTo(beamLen, Math.tan(spread) * beamLen);
      ctx.closePath();
      ctx.fillStyle = beamGrad;
      ctx.fill();
      ctx.restore();

      // 3. Non-Euclidean Geometric Constellations (appear when Awakened / SAN <= 6)
      if (madness > 0.05) {
        ctx.save();
        ctx.translate(width * 0.5, height * 0.46);
        ctx.rotate(t * 0.035);
        const radius = Math.min(width, height) * 0.36;
        ctx.strokeStyle = `rgba(45, 212, 191, ${0.03 + madness * 0.07})`;
        ctx.lineWidth = 1;
        // Outer non-Euclidean ring
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Inner skewed pentagram / heptagram geometry
        const sides = san <= 3 ? 7 : 5;
        ctx.beginPath();
        for (let i = 0; i <= sides; i++) {
          const idx = (i * 2) % sides;
          const ang = (idx / sides) * Math.PI * 2 + Math.sin(t * 0.4 + i) * 0.04 * madness;
          const px = Math.cos(ang) * radius * 0.86;
          const py = Math.sin(ang) * radius * 0.86;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 4. Phantom Abyssal Eyes blinking in edges when SAN <= 3
      if (san <= 3 && Math.random() < 0.015 && eyes.length < 4) {
        const edge = Math.floor(Math.random() * 4);
        const ex =
          edge === 0
            ? 40 + Math.random() * 140
            : edge === 1
              ? width - 40 - Math.random() * 140
              : width * 0.15 + Math.random() * width * 0.7;
        const ey =
          edge === 2
            ? 70 + Math.random() * 90
            : edge === 3
              ? height - 80 - Math.random() * 110
              : height * 0.2 + Math.random() * height * 0.6;
        eyes.push({
          x: ex,
          y: ey,
          radius: 14 + Math.random() * 14,
          life: 0,
          maxLife: 180 + Math.random() * 120,
        });
      }

      for (let i = eyes.length - 1; i >= 0; i--) {
        const eye = eyes[i];
        eye.life += 1;
        if (eye.life >= eye.maxLife) {
          eyes.splice(i, 1);
          continue;
        }
        const progress = eye.life / eye.maxLife;
        const openAmt = Math.sin(progress * Math.PI);
        const alpha = openAmt * 0.38;

        ctx.save();
        ctx.translate(eye.x, eye.y);
        ctx.beginPath();
        ctx.moveTo(-eye.radius, 0);
        ctx.quadraticCurveTo(0, -eye.radius * 0.65 * openAmt, eye.radius, 0);
        ctx.quadraticCurveTo(0, eye.radius * 0.65 * openAmt, -eye.radius, 0);
        ctx.fillStyle = `rgba(18, 185, 165, ${alpha * 0.45})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(94, 234, 212, ${alpha})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Vertical slit pupil
        ctx.beginPath();
        ctx.ellipse(0, 0, eye.radius * 0.13, eye.radius * 0.42 * openAmt, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(4, 10, 14, ${alpha * 1.4})`;
        ctx.fill();
        ctx.restore();
      }

      // 5. Drifting Abyssal Spores / Sea Mist Motes
      for (const sp of spores) {
        sp.x += sp.vx + Math.sin(t + sp.phase) * 0.15;
        sp.y += sp.vy;
        if (sp.y < -10) {
          sp.y = height + 10;
          sp.x = Math.random() * width;
        }
        if (sp.x < -10) sp.x = width + 10;
        if (sp.x > width + 10) sp.x = -10;

        const twinkle = 0.45 + 0.55 * Math.sin(t * 2 + sp.phase);
        const useTeal = sp.teal || madness > 0.4;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fillStyle = useTeal
          ? `rgba(74, 222, 198, ${(0.08 + madness * 0.22) * twinkle})`
          : `rgba(218, 178, 104, ${0.14 * twinkle})`;
        ctx.fill();
      }

      // 6. Storm Rain Streaks (intensifies with Doom)
      const activeRainCount = Math.floor(38 + doomRatio * 47);
      ctx.lineWidth = 1;
      for (let i = 0; i < activeRainCount; i++) {
        const r = rain[i];
        r.x -= r.speed * 0.26;
        r.y += r.speed;
        if (r.y > height + 30) {
          r.y = -30;
          r.x = Math.random() * (width + 200);
        }
        ctx.strokeStyle = `rgba(162, 194, 214, ${r.alpha * (0.65 + doomRatio * 0.65)})`;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - r.len * 0.26, r.y + r.len);
        ctx.stroke();
      }

      // 7. Subtle Warm Cursor Lantern Glow
      if (mouseRef.current.x > -500) {
        const g = ctx.createRadialGradient(
          mouseRef.current.x,
          mouseRef.current.y,
          4,
          mouseRef.current.x,
          mouseRef.current.y,
          170
        );
        g.addColorStop(
          0,
          madness > 0.6 ? 'rgba(64, 206, 188, 0.09)' : 'rgba(224, 174, 92, 0.09)'
        );
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(mouseRef.current.x - 180, mouseRef.current.y - 180, 360, 360);
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="atmosphere-canvas"
      aria-hidden="true"
    />
  );
};
