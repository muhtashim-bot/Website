'use client';

/*
 * "Loop" version of the homepage opener: a turntable. A disc of flat farmland, seen from above at a
 * slant, revolves slowly round the farmer at its centre. iFarmer's eight services stand spread out
 * over it, upright, riding round with the land; glass pipes run from each of them to the farmer,
 * some straight, some turning a corner, some sweeping in a curve. Slow streaks of light fade along
 * the pipes: value travelling to the farmer in green, and from the farmer in amber. At the centre a
 * ring of services revolves round the farmer, and taka rises from him.
 *
 * Pointing at a station slows the turntable to a stop so it can be read and clicked; clicking one
 * zooms into it and brings up that service's phone carousel (FlowDive).
 *
 * The land, the pipes and the streaks live in one plane that a single transform turns; the stations
 * and their labels are placed each frame from the same angle and drawn back to front. Everything
 * that moves pauses off screen, while a station is open, and from the start for reduced motion.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Cyl, GREEN, LEAF, LIME, PH, RING, r1, sector, stations, type O, type Station } from './flow/parts';
import { FlowDive } from './flow/FlowDive';

/* ---------- the slanted view ---------- */

// a circle of radius r on the ground draws as an ellipse 1.22 r wide and 0.71 r tall
const SX = 1.2247;
const SY = 0.7071;
const PLAT = 42; // station platform radius
const PA = PLAT * SX;
const PB = PLAT * SY;
const HUB = 98; // the hub's base radius
const HA = HUB * SX;
const HB = HUB * SY;
const RING_IN = 64;
const RING_OUT = 92;
const HUB_TOP = 10;
const TURN = 6; // degrees a second: one turn a minute

/* ---------- where the services stand, and how their pipes run ---------- */

type Pt = [number, number];
type Kind = 'straight' | 'curve' | 'elbow';
const SPOTS: { id: string; r: number; a: number; kind: Kind; bend?: number }[] = [
  { id: 'finance', r: 318, a: -160, kind: 'curve', bend: 0.34 },
  { id: 'inputs', r: 248, a: -112, kind: 'straight' },
  { id: 'advice', r: 336, a: -64, kind: 'elbow' },
  { id: 'insurance', r: 268, a: -20, kind: 'curve', bend: -0.32 },
  { id: 'market', r: 330, a: 26, kind: 'straight' },
  { id: 'center', r: 242, a: 70, kind: 'elbow' },
  { id: 'paid', r: 326, a: 115, kind: 'curve', bend: 0.3 },
  { id: 'next', r: 262, a: 158, kind: 'straight' },
];
const G = 410; // the disc of farmland
const VB = { x: -508, y: -372, w: 1016, h: 668 };
const VBC = { x: -430, y: -330, w: 860, h: 590 }; // phones: the same scene, a little tighter

// a pipe as a run of points, so it can be measured, reversed and extended alike
function sample(r: number, a: number, kind: Kind, bend = 0): Pt[] {
  const x = r * Math.cos((a * Math.PI) / 180);
  const y = r * Math.sin((a * Math.PI) / 180);
  if (kind === 'straight')
    return [
      [0, 0],
      [x, y],
    ];
  if (kind === 'curve') {
    const cx = x / 2 - y * bend;
    const cy = y / 2 + x * bend;
    return Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      return [2 * (1 - t) * t * cx + t * t * x, 2 * (1 - t) * t * cy + t * t * y] as Pt;
    });
  }
  // out along the land's grain the long way, a rounded corner well clear of the hub, then across
  const k = 34;
  const swap = Math.abs(y) > Math.abs(x);
  const [u, v] = swap ? [y, x] : [x, y];
  const su = Math.sign(u);
  const sv = Math.sign(v);
  const pts: Pt[] = [
    [0, 0],
    [u - su * k, 0],
  ];
  for (let i = 1; i < 8; i++) {
    const t = (i / 8) * (Math.PI / 2);
    pts.push([u - su * k + su * k * Math.sin(t), sv * k - sv * k * Math.cos(t)]);
  }
  pts.push([u, sv * k], [u, v]);
  return swap ? pts.map(([p, q]) => [q, p] as Pt) : pts;
}
const lengthOf = (p: Pt[]) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
const toD = (p: Pt[]) => `M ${p.map((q) => `${r1(q[0])} ${r1(q[1])}`).join(' L ')}`;

const ROUTES = SPOTS.map((sp) => {
  const s = stations.find((t) => t.id === sp.id)!;
  const pts = sample(sp.r, sp.a, sp.kind, sp.bend);
  // drawn the way the value travels: to the farmer, or out from the farmer
  const run = s.flow === 'in' ? [...pts].reverse() : pts;
  return { ...sp, s, pts, d: toD(run), len: lengthOf(pts) };
});
// two pipes carry on past their stations and off the land, out to the rest of the country
const EXTRA = ['advice', 'paid'].map((id) => {
  const p = ROUTES.find((t) => t.id === id)!.pts;
  const [x0, y0] = p[p.length - 2];
  const [x1, y1] = p[p.length - 1];
  const l = Math.hypot(x1 - x0, y1 - y0);
  const run: Pt[] = [
    [x1 + ((x1 - x0) / l) * 190, y1 + ((y1 - y0) / l) * 190],
    [x1, y1],
  ];
  return { d: toD(run), len: 190 };
});

/* ---------- streaks of light ---------- */

const IN = '#2E9E44';
const OUT = '#E0A12E';
const TRAIL: [number, number, number][] = [
  [70, 0.14, 5.5],
  [44, 0.24, 5.5],
  [22, 0.45, 5.5],
  [8, 1, 6],
];
const SPEED = 38; // units a second: an unhurried walk along the pipes

// where a streak's dashes sit at a moment in time: its head runs from one end of the pipe past the other
const streakOffset = (l: number, len: number, begin: number, time: number) => {
  const dur = (len + 80) / SPEED;
  const u = (((time / dur + begin) % 1) + 1) % 1;
  return r1(l - u * (len + 80));
};

function Streak({ d, len, color, begin }: { d: string; len: number; color: string; begin: number }) {
  const gap = len + 140;
  const layer = (l: number) => ({ 'data-streak': `${l},${r1(len)},${r1(begin)}`, strokeDasharray: `${l} ${gap}`, strokeDashoffset: streakOffset(l, len, begin, 0) });
  return (
    <g>
      {TRAIL.map(([l, op, w], i) => (
        <path key={i} d={d} stroke={color} strokeOpacity={op} strokeWidth={w} {...layer(l)} />
      ))}
      <path d={d} stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="2.2" {...layer(4)} />
    </g>
  );
}

/* ---------- farmland ---------- */

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const FIELDS = (() => {
  const rand = rng(2026113002);
  const c = 78;
  const fills = ['#E3F1D1', '#DAECC4', '#E8F3DA', '#D3E8BA', '#E0EFCB', '#EDF2D9', '#E5EED3'];
  const out: { x: number; y: number; fill: string; rows: boolean }[] = [];
  for (let x = -6; x < 6; x++) {
    for (let y = -6; y < 6; y++) {
      if (Math.hypot(x * c + c / 2, y * c + c / 2) > G + 20) continue;
      out.push({ x: x * c + 3, y: y * c + 3, fill: fills[Math.floor(rand() * fills.length)], rows: rand() < 0.25 });
    }
  }
  return { c, out };
})();

/* ---------- the farmer, as a round white badge ---------- */

function FarmerBadge() {
  return (
    <g>
      <ellipse cx="0" cy="50" rx="22" ry="5.5" fill="rgba(2,43,54,0.18)" />
      <path d="M -2.5 36 V 50 M 2.5 36 V 50" stroke="#D9E3D4" strokeWidth="3" />
      <circle cy="5" r="41" fill="rgba(2,43,54,0.1)" />
      <circle r="40" fill="#FFFFFF" stroke="#E1EADC" strokeWidth="1.5" />
      <circle r="33.5" fill="none" stroke={LEAF} strokeWidth="1.6" opacity="0.55" />
      {/* a farmer in a bamboo hat, with a gamchha round his neck */}
      <g transform="scale(1.22)">
        <path d="M -13 22 C -13 12 -7 8 0 8 C 7 8 13 12 13 22 Z" fill={GREEN} />
        <path d="M -6 9.5 Q 0 14 6 9.5" fill="none" stroke={LIME} strokeWidth="2.4" strokeLinecap="round" />
        <circle cy="0" r="6.5" fill="#8B5A3C" />
        <path d="M -17 -5 Q 0 -9 17 -5 Q 0 -1 -17 -5 Z" fill="#C9963E" />
        <path d="M -10 -5.5 Q 0 -21 10 -5.5 Z" fill="#E2B65A" />
        <path d="M -6 -8 Q 0 -15 6 -8" fill="none" stroke="#C9963E" strokeWidth="1" />
      </g>
    </g>
  );
}

// taka rising from the farmer: each coin climbs and fades over three seconds, a second apart
const coinAt = (k: number, time: number) => {
  const u = (((time / 3 + k / 3) % 1) + 1) % 1;
  const o = u < 0.2 ? u / 0.2 : u < 0.7 ? 1 : (1 - u) / 0.3;
  return { transform: `translate(0 ${r1(-30 - 62 * u)})`, opacity: r1(o * 100) / 100 };
};

function Hub({ on }: { on: boolean }) {
  const layers = Math.max(...RING.map((s) => s.h));
  return (
    <g>
      <ellipse cx="0" cy={-HUB_TOP / 2} rx={HA * 1.4} ry={HB * 1.4} fill="url(#lp-glow)" style={{ opacity: on ? 0.85 : 0, transition: 'opacity .4s' }} />
      <ellipse cx="5" cy="8" rx={HA * 1.08} ry={HB * 1.12} fill="url(#lp-shade)" />
      <Cyl o={{ x: 0, y: 0, z: 0 }} x={0} y={0} z={0} r={HUB} h={HUB_TOP} top="#FFFFFF" side="url(#lp-plat)" rim="#E3EADF" />
      <g transform={`translate(0 ${-HUB_TOP}) scale(${SX} ${SY})`}>
        <circle r={RING_OUT + 2} fill="#F3F7EF" />
        <circle r={RING_IN - 2} fill="#FFFFFF" />
      </g>
      {/* the revolving ring of services: every layer turns together */}
      {Array.from({ length: layers + 1 }, (_, k) => (
        <g key={k} transform={`translate(0 ${r1(-HUB_TOP - k * 1.8)}) scale(${SX} ${SY})`}>
          <g data-spin="">{RING.map((s, i) => (k <= s.h ? <path key={i} d={sector(i, RING_IN, RING_OUT)} fill={k === s.h ? s.c : s.s} stroke={k === s.h ? 'none' : s.s} strokeWidth="1" /> : null))}</g>
        </g>
      ))}
      {/* the farmer at the centre, taka rising from him */}
      <g transform={`translate(0 ${-HUB_TOP - 54})`}>
        {[0, 1, 2].map((k) => (
          <g key={k} data-coin={k} {...coinAt(k, 0)}>
            <g transform={`translate(${[-17, 15, -2][k]} 0)`}>
              <circle r="9.5" fill="#F7D46A" stroke="#E2AE36" strokeWidth="1.3" />
              <text y="4.3" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#9A6B0C">
                ৳
              </text>
            </g>
          </g>
        ))}
        <FarmerBadge />
      </g>
    </g>
  );
}

/* ---------- shared gradients, mounted once outside any hidden copy of the scene ---------- */

let defsOwner = false;
function LoopDefs() {
  const [own, setOwn] = useState(false);
  useEffect(() => {
    if (defsOwner) return;
    defsOwner = true;
    setOwn(true);
    return () => {
      defsOwner = false;
    };
  }, []);
  if (!own) return null;
  return createPortal(
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <linearGradient id="lp-plat" x1="0" x2="1">
          <stop offset="0" stopColor="#F4F8F1" />
          <stop offset="1" stopColor="#CFDBCB" />
        </linearGradient>
        <linearGradient id="lp-rim" x1="0" x2="1">
          <stop offset="0" stopColor="#E9EFE2" />
          <stop offset="1" stopColor="#C4D3BD" />
        </linearGradient>
        <linearGradient id="fl-sack" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#EADBB9" />
          <stop offset="1" stopColor="#C8B48A" />
        </linearGradient>
        <linearGradient id="fl-soil" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#8E6B47" />
          <stop offset="1" stopColor="#6A4F34" />
        </linearGradient>
        <linearGradient id="fl-pole" x1="0" x2="1">
          <stop offset="0" stopColor="#F1F5EE" />
          <stop offset="1" stopColor="#B9C6B6" />
        </linearGradient>
        <radialGradient id="fl-shadow">
          <stop offset="0.3" stopColor="rgba(2,43,54,0.16)" />
          <stop offset="1" stopColor="rgba(2,43,54,0)" />
        </radialGradient>
        <radialGradient id="lp-shade">
          <stop offset="0.35" stopColor="rgba(2,43,54,0.2)" />
          <stop offset="1" stopColor="rgba(2,43,54,0)" />
        </radialGradient>
        <radialGradient id="lp-glow">
          <stop offset="0" stopColor="rgba(221,255,128,0.9)" />
          <stop offset="1" stopColor="rgba(221,255,128,0)" />
        </radialGradient>
        <radialGradient id="lp-fade">
          <stop offset="0.78" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#000000" />
        </radialGradient>
        <pattern id="lp-rows" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="4" fill="#7FAF45" />
        </pattern>
      </defs>
    </svg>,
    document.body,
  );
}

/* ---------- the scene ---------- */

type Route = (typeof ROUTES)[number];
const at = (sp: { r: number; a: number }, th: number): Pt => {
  const a = ((sp.a + th) * Math.PI) / 180;
  return [sp.r * Math.cos(a) * SX, sp.r * Math.sin(a) * SY];
};
const depth = (th: number) =>
  [...ROUTES.map((t) => ({ id: t.id, y: at(t, th)[1] })), { id: 'hub', y: 0 }]
    .sort((p, q) => p.y - q.y)
    .map((p) => p.id)
    .join(',');
const TH0 = 0;

export function ServiceFlow({ onPick, dark = false, compact = false }: { onPick?: (scene: string) => void; dark?: boolean; compact?: boolean }) {
  const box = compact ? VBC : VB;
  const pct = useCallback((sx: number, sy: number) => ({ left: ((sx - box.x) / box.w) * 100, top: ((sy - box.y) / box.h) * 100 }), [box]);
  const labelAt = useCallback(
    (t: Route, th: number) => {
      const [sx, sy] = at(t, th);
      return pct(sx, sy - PH - t.s.tall - 8);
    },
    [pct],
  );
  const mask = `lp-m${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const plane = useRef<SVGGElement>(null);
  const nodes = useRef<Record<string, SVGGElement | null>>({});
  const labels = useRef<Record<string, HTMLButtonElement | null>>({});
  const theta = useRef(TH0);
  const pace = useRef(0);
  const live = useRef(true);
  const flowing = useRef(true);
  const clock = useRef(0);
  const still = useRef(false);

  const [hot, setHot] = useState<string | null>(null);
  const [tour, setTour] = useState(0);
  const [seen, setSeen] = useState(true);
  const [order, setOrder] = useState(() => depth(TH0));
  const [dive, setDive] = useState<{ s: Station; from: { x: number; y: number }; at: { left: number; top: number } } | null>(null);

  useEffect(() => {
    still.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.intersectionRatio > 0.1), { threshold: [0, 0.1, 0.3] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // the turntable keeps going unless someone is pointing at a station, one is open, or it is off screen
  useEffect(() => {
    live.current = seen && !dive && !(hot && hot !== 'hub') && !still.current;
    flowing.current = seen && !dive && !still.current;
    const s = svg.current;
    if (!s) return;
    if (seen && !dive && !still.current) s.unpauseAnimations();
    else s.pauseAnimations();
  }, [seen, dive, hot]);

  // place the land and the stations for an angle
  const place = useCallback(
    (th: number) => {
      plane.current?.setAttribute('transform', `scale(${SX} ${SY}) rotate(${r1(th)})`);
      for (const t of ROUTES) {
        const [sx, sy] = at(t, th);
        nodes.current[t.id]?.setAttribute('transform', `translate(${r1(sx)} ${r1(sy)})`);
        const l = labels.current[t.id];
        if (l) {
          const p = labelAt(t, th);
          l.style.left = `${p.left}%`;
          l.style.top = `${p.top}%`;
        }
      }
      const o = depth(th);
      setOrder((prev) => (prev === o ? prev : o));
    },
    [labelAt],
  );

  // after any re-render, put everything back where the turntable has got to
  useLayoutEffect(() => {
    place(theta.current);
  });

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const el = svg.current;
    const streaks = el
      ? [...el.querySelectorAll<SVGPathElement>('[data-streak]')].map((p) => {
          const [l, len, begin] = p.dataset.streak!.split(',').map(Number);
          return { p, l, len, begin };
        })
      : [];
    const spins = el ? [...el.querySelectorAll<SVGGElement>('[data-spin]')] : [];
    const coins = el ? [...el.querySelectorAll<SVGGElement>('[data-coin]')] : [];
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (flowing.current) {
        clock.current += dt;
        const time = clock.current;
        for (const k of streaks) k.p.setAttribute('stroke-dashoffset', String(streakOffset(k.l, k.len, k.begin, time)));
        const turn = `rotate(${r1((time * 360) / 34) % 360})`;
        for (const g of spins) g.setAttribute('transform', turn);
        coins.forEach((g, k) => {
          const c = coinAt(k, time);
          g.setAttribute('transform', c.transform);
          g.setAttribute('opacity', String(c.opacity));
        });
      }
      // ease in and out of a stop, so pointing at a station brings it gently to rest
      pace.current += ((live.current ? 1 : 0) - pace.current) * Math.min(1, dt * 2.5);
      if (pace.current > 0.002) {
        theta.current = (theta.current + dt * TURN * pace.current) % 360;
        place(theta.current);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [place]);

  // when nobody is pointing, a light travels from station to station
  useEffect(() => {
    if (hot || dive || !seen || still.current) return;
    const id = window.setInterval(() => setTour((t) => (t + 1) % stations.length), 2800);
    return () => window.clearInterval(id);
  }, [hot, dive, seen]);

  const open = useCallback(
    (t: Route) => {
      const [sx, sy] = at(t, theta.current);
      const p = pct(sx, sy - PH - t.s.tall / 2);
      const r = root.current?.getBoundingClientRect();
      const from = r ? { x: r.left + (p.left / 100) * r.width, y: r.top + (p.top / 100) * r.height } : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      setHot(null);
      document.documentElement.classList.add('flow-diving');
      setDive({ s: t.s, from, at: p });
    },
    [pct],
  );
  const close = useCallback(() => {
    document.documentElement.classList.remove('flow-diving');
    setDive(null);
  }, []);
  useEffect(() => () => document.documentElement.classList.remove('flow-diving'), []);

  const activeId = hot ?? stations[tour].id;
  const hubText = pct(0, HB + 4);
  const byId = Object.fromEntries(ROUTES.map((t) => [t.id, t]));

  return (
    <div
      ref={root}
      className="relative w-full select-none"
      style={{ aspectRatio: `${box.w} / ${box.h}` }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setHot(null);
      }}
    >
      <LoopDefs />
      <div
        className="absolute inset-0 transition-[transform,opacity] duration-[800ms] ease-[cubic-bezier(0.3,0.7,0.2,1)]"
        style={dive ? { transform: 'scale(2.3)', transformOrigin: `${dive.at.left}% ${dive.at.top}%`, opacity: dark ? 0.1 : 0.16 } : { transform: 'none', opacity: 1 }}
      >
        <svg
          ref={svg}
          viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
          className="absolute inset-0 h-full w-full overflow-visible"
          role="group"
          aria-label="iFarmer's services, connected to the farmer at the centre"
        >
          {/* the edge of the land, seen from the side, and its shadow */}
          <ellipse cx="8" cy="34" rx={G * SX * 1.03} ry={G * SY * 1.06} fill="url(#lp-shade)" opacity="0.55" />
          <ellipse cx="0" cy="12" rx={G * SX} ry={G * SY} fill="url(#lp-rim)" />

          {/* the turning land: fields, the farmer's yard, pipes and their light */}
          <g ref={plane} transform={`scale(${SX} ${SY}) rotate(${TH0})`}>
            <defs>
              <clipPath id={mask}>
                <circle r={G - 2} />
              </clipPath>
            </defs>
            <circle r={G} fill="#EEF5E2" />
            <g clipPath={`url(#${mask})`}>
              {FIELDS.out.map((f, i) => (
                <rect key={i} x={f.x} y={f.y} width={FIELDS.c - 6} height={FIELDS.c - 6} rx="7" fill={f.fill} />
              ))}
              <g opacity="0.16">{FIELDS.out.map((f, i) => (f.rows ? <rect key={i} x={f.x} y={f.y} width={FIELDS.c - 6} height={FIELDS.c - 6} rx="7" fill="url(#lp-rows)" /> : null))}</g>
            </g>
            <circle r={HUB + 34} fill="#F3EFE0" />
            <circle r={HUB + 20} fill="none" stroke={LEAF} strokeWidth="2" strokeDasharray="3 9" strokeLinecap="round" opacity="0.55" />

            {/* pipes running on to the edge of the land */}
            <g fill="none" strokeLinecap="butt" strokeLinejoin="round" clipPath={`url(#${mask})`}>
              {EXTRA.map((e, i) => (
                <g key={i}>
                  <path d={e.d} stroke="#A9BEA3" strokeWidth="17" />
                  <path d={e.d} stroke="#F2F7EF" strokeWidth="13" />
                  <Streak d={e.d} len={e.len} color={OUT} begin={i * 0.5} />
                </g>
              ))}
            </g>
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {ROUTES.map((t) => (
                <path key={t.id} d={t.d} stroke="rgba(2,43,54,0.07)" strokeWidth="24" />
              ))}
              {ROUTES.map((t) => (
                <path key={t.id} d={t.d} stroke="#A9BEA3" strokeWidth="17" />
              ))}
              {ROUTES.map((t) => (
                <path key={t.id} d={t.d} stroke="#F2F7EF" strokeWidth="13" />
              ))}
              {ROUTES.map((t, i) => {
                const color = t.s.flow === 'in' ? IN : OUT;
                const b = (i * 0.37) % 1;
                return (
                  <g key={t.id}>
                    <Streak d={t.d} len={t.len} color={color} begin={b} />
                    <Streak d={t.d} len={t.len} color={color} begin={b + 0.5} />
                  </g>
                );
              })}
            </g>
          </g>

          {/* stations and the hub, back to front */}
          {order.split(',').map((id) => {
            if (id === 'hub') {
              return (
                <g
                  key="hub"
                  className="flow-station cursor-default outline-none"
                  tabIndex={0}
                  role="img"
                  aria-label="The farmer, at the centre: every service, from financing to payout, connects to the farmer"
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setHot('hub')}
                  onPointerLeave={(e) => e.pointerType === 'mouse' && setHot(null)}
                >
                  <Hub on={hot === 'hub'} />
                </g>
              );
            }
            const t = byId[id];
            const on = activeId === t.s.id;
            const o: O = { x: 0, y: 0, z: PH };
            const [sx, sy] = at(t, TH0);
            return (
              <g
                key={t.s.id}
                ref={(el) => {
                  nodes.current[t.id] = el;
                }}
                transform={`translate(${r1(sx)} ${r1(sy)})`}
                className="flow-station cursor-pointer outline-none"
                tabIndex={0}
                role="button"
                aria-label={`${t.s.label}: ${t.s.detail} Open to see how it works.`}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHot(t.s.id)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && setHot(null)}
                onFocus={() => setHot(t.s.id)}
                onBlur={() => setHot(null)}
                onClick={() => open(t)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    open(t);
                  }
                }}
              >
                <ellipse cx="4" cy="6" rx={PA * 1.25} ry={PB * 1.3} fill="url(#lp-shade)" />
                <ellipse cx="0" cy={-PH / 2} rx={PA * 1.65} ry={PB * 1.7} fill="url(#lp-glow)" style={{ opacity: on ? 0.85 : 0, transition: 'opacity .45s' }} />
                <Cyl o={{ x: 0, y: 0, z: 0 }} x={0} y={0} z={0} r={PLAT} h={PH} top={on ? '#F6FFE3' : '#FFFFFF'} side="url(#lp-plat)" rim={on ? LEAF : '#E3EADF'} />
                <g className="flow-obj" style={{ transform: on ? 'translateY(-5px)' : 'none' }}>
                  {t.s.draw(o)}
                </g>
                {/* a generous, invisible target for the pointer */}
                <rect x={-PLAT * 1.35} y={-PH - t.s.tall - 10} width={PLAT * 2.7} height={t.s.tall + PH + PLAT * 0.85 + 10} fill="transparent" />
              </g>
            );
          })}
        </svg>

        {/* a line under the wheel, on the farmer's yard (phones have the words just below) */}
        {!compact && (
          <div className="pointer-events-none absolute -translate-x-1/2 text-center" style={{ left: `${hubText.left}%`, top: `${hubText.top}%` }}>
            <p className={`whitespace-nowrap font-bold leading-tight text-ink [text-shadow:0_0_6px_#F3EFE0,0_0_3px_#F3EFE0] ${compact ? 'text-[0.56rem]' : 'text-[clamp(0.66rem,0.8vw,0.8rem)]'}`}>
              The farmer, at the centre
            </p>
            {!compact && <p className="whitespace-nowrap text-[clamp(0.58rem,0.66vw,0.68rem)] font-semibold leading-tight text-field [text-shadow:0_0_6px_#F3EFE0]">Every service connects to them</p>}
          </div>
        )}
        {/* each station's name rides above it */}
        {ROUTES.map((t) => {
          const on = activeId === t.s.id;
          const p = labelAt(t, TH0);
          return (
            <button
              key={t.s.id}
              ref={(el) => {
                labels.current[t.id] = el;
              }}
              type="button"
              tabIndex={-1}
              onClick={() => open(t)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setHot(t.s.id)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && setHot(null)}
              className={`absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl bg-white text-center ring-1 transition-shadow duration-300 ${compact ? 'px-1.5 py-0.5' : 'px-2.5 py-1'} ${
                on ? 'z-[2] ring-leaf shadow-[0_0_0_3px_rgba(221,255,128,0.75),0_10px_24px_-10px_rgba(2,43,54,0.45)]' : 'z-[1] ring-ink/[0.07] shadow-[0_8px_20px_-12px_rgba(2,43,54,0.45)]'
              }`}
              style={{ left: `${p.left}%`, top: `${p.top}%` }}
            >
              <span className={`block font-bold leading-tight text-field ${compact ? 'text-[0.56rem]' : 'text-[clamp(0.68rem,0.82vw,0.82rem)]'}`}>{t.s.label}</span>
              {!compact && <span className="block text-[clamp(0.58rem,0.66vw,0.68rem)] font-semibold leading-tight text-ink-mute">{t.s.via}</span>}
            </button>
          );
        })}
      </div>

      {dive && <FlowDive station={dive.s} from={dive.from} dark={dark} onExit={close} onSeason={onPick ? () => onPick(dive.s.scene) : undefined} />}
    </div>
  );
}
