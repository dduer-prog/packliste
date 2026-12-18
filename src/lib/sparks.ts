interface Spark { x: number; y: number; vx: number; vy: number; life: number; dec: number; s: number; c: string; tw: number }

/** Funkenregen auf einem Canvas über dem ganzen Fenster. Gibt eine Stopp-Funktion zurück. */
export function runSparks(canvas: HTMLCanvasElement, colors: string[]): () => void {
  const g = canvas.getContext('2d');
  if (!g) return () => {};
  const dpr = devicePixelRatio || 1;
  const w = innerWidth, h = innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  g.scale(dpr, dpr);
  const cx = w / 2, cy = h / 2 - 40;
  const P: Spark[] = [];
  const burst = (x: number, y: number, n: number, sp: number) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = sp * (0.35 + Math.random());
      P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 1, dec: 0.008 + Math.random() * 0.012, s: 1 + Math.random() * 2.2, c: colors[i % colors.length], tw: Math.random() * 6 });
    }
  };
  burst(cx, cy, 140, 9);
  const timers = [setTimeout(() => burst(cx - 260, cy + 40, 70, 7), 350), setTimeout(() => burst(cx + 260, cy + 20, 70, 7), 600)];
  let raf = 0;
  const t0 = performance.now();
  const tick = (t: number) => {
    g.clearRect(0, 0, w, h);
    for (const p of P) {
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.12; p.x += p.vx; p.y += p.vy; p.life -= p.dec;
      if (p.life <= 0) continue;
      g.globalAlpha = p.life * (0.6 + 0.4 * Math.sin(t / 60 + p.tw));
      g.fillStyle = p.c;
      g.beginPath(); g.arc(p.x, p.y, p.s, 0, 7); g.fill();
      g.globalAlpha *= 0.35; g.strokeStyle = p.c; g.lineWidth = p.s * 0.8;
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 3, p.y - p.vy * 3); g.stroke();
    }
    if (t - t0 < 4500 && (t - t0 < 700 || P.some((p) => p.life > 0))) raf = requestAnimationFrame(tick);
    else g.clearRect(0, 0, w, h);
  };
  raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); g.clearRect(0, 0, w, h); };
}
