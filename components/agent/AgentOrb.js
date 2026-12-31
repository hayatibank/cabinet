/* GENERATED FILE — do not edit here.
   Canonical source: hayatibank.ru/components/agent/AgentOrb.js
   Synced by hayatibank.ru/scripts/sync-agent-widget.mjs */
// 22nd-century assistant orb: Canvas 2D fluid blobs with additive blending
// inside a glass sphere (spec HB-AGENT-3, same engine as the Niiv1 orb).
// Original design, no icon/emoji/letters. Takes agentId and palette as
// parameters so other subdomains can get their own agent look later.
// States: idle (slow breathing), hover, thinking (fast swirl), answer (pulse).

const DEFAULT_PALETTE = {
  primary: [212, 189, 148],
  secondary: [111, 220, 176],
  accent: [111, 211, 208],
  base: ['rgba(50,57,50,0.96)', 'rgba(27,34,30,0.98)', 'rgba(10,14,12,1)'],
};

function makeBlobs(palette) {
  return [
    { color: palette.secondary, ax: 0.30, ay: 0.22, r0: 0.44, f1: 0.0017, f2: 0.0011, ph: 0.0 },
    { color: palette.primary,   ax: 0.26, ay: 0.30, r0: 0.40, f1: 0.0013, f2: 0.0019, ph: 1.7 },
    { color: palette.accent,    ax: 0.22, ay: 0.26, r0: 0.38, f1: 0.0021, f2: 0.0015, ph: 3.1 },
    { color: palette.secondary, ax: 0.16, ay: 0.18, r0: 0.30, f1: 0.0026, f2: 0.0022, ph: 4.4 },
  ];
}

function rgba(c, a) {
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

export function createAgentOrb({ label, palette, agentId }) {
  const pal = Object.assign({}, DEFAULT_PALETTE, palette || {});
  const BLOBS = makeBlobs(pal);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'agent-orb';
  button.setAttribute('aria-label', label);
  button.title = label;
  if (agentId) button.dataset.agentId = String(agentId);
  const canvas = document.createElement('canvas');
  canvas.className = 'agent-orb__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  button.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reduced = Boolean(mq && mq.matches);
  let state = 'idle';
  let hovering = false;
  let phase = 0;
  let last = 0;
  let raf = 0;
  let pulseStart = -1;
  let pulse = 0;
  let visible = !document.hidden;
  let destroyed = false;
  let size = 64;
  let dpr = 1;

  function resize() {
    const mobile = window.matchMedia && window.matchMedia('(max-width: 560px)').matches;
    const rect = button.getBoundingClientRect();
    size = Math.round(rect.width || (mobile ? 56 : 64));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(size * dpr));
    canvas.height = Math.max(1, Math.round(size * dpr));
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    if (reduced || !raf) draw();
  }

  function draw() {
    if (!ctx) return;
    const s = size;
    const cx = s / 2;
    const cy = s / 2;
    const R = s / 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, s, s);

    // Soft outer glow around the glass sphere.
    const glow = ctx.createRadialGradient(cx, cy, R * 0.45, cx, cy, R);
    const glowAlpha = state === 'thinking' ? 0.36 : hovering ? 0.3 : 0.2;
    glow.addColorStop(0, rgba(pal.secondary, glowAlpha));
    glow.addColorStop(0.55, rgba(pal.primary, glowAlpha * 0.35));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, s, s);

    const sphereR = R * 0.84;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, sphereR, 0, Math.PI * 2);
    ctx.clip();

    // Dark glass base inside the sphere.
    const base = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.32, R * 0.06, cx, cy, sphereR);
    base.addColorStop(0, pal.base[0]);
    base.addColorStop(0.62, pal.base[1]);
    base.addColorStop(1, pal.base[2]);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);

    // Translucent fluid blobs, additive blending, continuously morphing.
    ctx.globalCompositeOperation = 'lighter';
    const speed = state === 'thinking' ? 4.6 : hovering ? 1.7 : 1;
    const t = phase * speed;
    const pulseGain = 1 + pulse * 0.22 + (state === 'idle' ? Math.sin(t * 0.0012) * 0.05 : 0);
    for (const b of BLOBS) {
      const x = cx + Math.cos(t * b.f1 + b.ph) * R * b.ax * speed * 0.55;
      const y = cy + Math.sin(t * b.f2 + b.ph * 1.3) * R * b.ay * speed * 0.55;
      const r = R * b.r0 * pulseGain * (0.92 + Math.sin(t * b.f1 + b.ph) * 0.08);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(b.color, state === 'thinking' ? 0.72 : 0.58));
      g.addColorStop(0.55, rgba(b.color, 0.2));
      g.addColorStop(1, rgba(b.color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    // Inner depth shading to keep the glass sphere feel.
    const shade = ctx.createRadialGradient(cx, cy, sphereR * 0.55, cx, cy, sphereR);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(4,8,6,0.55)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, s, s);
    ctx.restore();

    // Rim light.
    ctx.beginPath();
    ctx.arc(cx, cy, sphereR - 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = Math.max(1, R * 0.035);
    ctx.stroke();

    // Specular highlight (top-left).
    const spec = ctx.createRadialGradient(cx - R * 0.34, cy - R * 0.4, 0, cx - R * 0.34, cy - R * 0.4, R * 0.42);
    spec.addColorStop(0, 'rgba(255,255,255,0.62)');
    spec.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = spec;
    ctx.beginPath();
    ctx.ellipse(cx - R * 0.32, cy - R * 0.38, R * 0.36, R * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function frame(now) {
    raf = 0;
    if (destroyed || !visible || reduced) return;
    if (!last) last = now;
    const dt = Math.min(64, now - last);
    last = now;
    phase += dt;
    if (pulseStart >= 0) {
      const p = (now - pulseStart) / 900;
      pulse = p < 1 ? Math.sin(Math.min(1, p) * Math.PI) : 0;
      if (p >= 1) {
        pulseStart = -1;
        pulse = 0;
        if (state === 'answer') state = 'idle';
      }
    }
    draw();
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (reduced || destroyed || !visible || raf) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function onVisibility() {
    visible = !document.hidden;
    if (visible) start();
    else stop();
  }

  function onEnter() { hovering = true; }
  function onLeave() { hovering = false; }
  function onReducedChange() {
    reduced = Boolean(mq && mq.matches);
    if (reduced) { stop(); draw(); }
    else start();
  }

  button.addEventListener('pointerenter', onEnter);
  button.addEventListener('pointerleave', onLeave);
  button.addEventListener('focus', onEnter);
  button.addEventListener('blur', onLeave);
  document.addEventListener('visibilitychange', onVisibility);
  if (mq && mq.addEventListener) mq.addEventListener('change', onReducedChange);
  let ro = null;
  if (window.ResizeObserver) {
    ro = new ResizeObserver(() => resize());
    ro.observe(button);
  }
  window.addEventListener('resize', resize);

  resize();
  if (reduced) draw();
  else start();

  return {
    el: button,
    setState(next) {
      if (next === 'answer') {
        state = 'idle';
        pulseStart = performance.now();
        pulse = 0.01;
      } else {
        state = next;
      }
      if (reduced) draw();
    },
    pulse() {
      pulseStart = performance.now();
      if (reduced) draw();
    },
    resize,
    destroy() {
      destroyed = true;
      stop();
      button.removeEventListener('pointerenter', onEnter);
      button.removeEventListener('pointerleave', onLeave);
      button.removeEventListener('focus', onEnter);
      button.removeEventListener('blur', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      if (mq && mq.removeEventListener) mq.removeEventListener('change', onReducedChange);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
    },
  };
}
