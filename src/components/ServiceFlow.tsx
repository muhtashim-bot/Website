'use client';

/*
 * "Loop" version of the homepage opener. iFarmer's eight services sit spread out over a disc of
 * flat farmland, seen from above at a slant, that revolves slowly round the farmer at its centre.
 * Glass pipes join them to the farmer: one long spine through the hub, with branches turning at
 * right angles to each station. Short streaks of light run along the pipes, fading behind them:
 * value travelling to the farmer in green, and from the farmer in amber. At the centre a ring of
 * services revolves round the farmer.
 *
 * The land, its pipes and their light live in one plane that a single transform turns; the stations
 * stay upright, are placed each frame from the same angle, and are drawn back to front. Pointing at
 * a station eases the turning to a stop so it can be read; clicking one zooms into it and brings up
 * that service's phone carousel (FlowDive).
 *
 * Everything moves from one frame loop, which rests off screen, while a station is open, and from
 * the start for people who prefer reduced motion.
 */
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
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
const TURN = 1.6; // degrees a second: one turn in nearly four minutes
const G = 520; // how far the farmland reaches before it has faded away

const VB = { x: -532, y: -402, w: 1064, h: 726 };
const VBC = { x: -506, y: -400, w: 1012, h: 724 }; // phones: the whole disc, names kept on screen

/* ---------- the network, on the ground ---------- */

type Pt = [number, number];
// along the spine and then straight across to the station
const off = (x: number, y: number): Pt[] =>
  y === 0
    ? [
        [0, 0],
        [x, 0],
      ]
    : [
        [0, 0],
        [x, 0],
        [x, y],
      ];
const SPOTS: { id: string; x: number; y: number }[] = [
  { id: 'finance', x: 372, y: 0 }, // the season starts at one end of the spine
  { id: 'inputs', x: 282, y: -204 },
  { id: 'advice', x: 129, y: -292 },
  { id: 'market', x: -196, y: -258 },
  { id: 'insurance', x: 200, y: 251 },
  { id: 'center', x: -130, y: 278 },
  { id: 'paid', x: -282, y: 217 },
  { id: 'next', x: -372, y: 0 }, // and ends at the other
];

const ELBOW = 22;
// a polyline with its right angles rounded off, and its length
function pipe(pts: Pt[]) {
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i - 1];
    const [x, y] = pts[i];
    len += Math.hypot(x - px, y - py);
    if (i < pts.length - 1) {
      const [nx, ny] = pts[i + 1];
      const l1 = Math.hypot(x - px, y - py);
      const l2 = Math.hypot(nx - x, ny - y);
      const r = Math.min(ELBOW, l1 / 2, l2 / 2);
      d += ` L ${r1(x - ((x - px) / l1) * r)} ${r1(y - ((y - py) / l1) * r)} Q ${x} ${y} ${r1(x + ((nx - x) / l2) * r)} ${r1(y + ((ny - y) / l2) * r)}`;
      len -= r * (2 - 1.1478);
    } else d += ` L ${x} ${y}`;
  }
  return { d, len };
}

const ROUTES = SPOTS.map((sp) => {
  const s = stations.find((t) => t.id === sp.id)!;
  const route = off(sp.x, sp.y);
  // each pipe is drawn the way its value travels: to the farmer, or out from the farmer
  const { d, len } = pipe(s.flow === 'in' ? [...route].reverse() : route);
  return { ...sp, s, route, d, len, r: Math.hypot(sp.x, sp.y), a: (Math.atan2(sp.y, sp.x) * 180) / Math.PI };
});

// where a branch leaves the spine it curves away on both sides, like a fitting: each route already
// curves on the side towards the farmer, so add the matching curve on the side away from him
const JOINTS = ROUTES.filter((t) => t.y !== 0).map((t) => {
  const r = Math.min(ELBOW, Math.abs(t.y) / 2);
  const sx = Math.sign(t.x);
  const sy = Math.sign(t.y);
  return { id: t.id, d: `M ${t.x + sx * r} 0 Q ${t.x} 0 ${t.x} ${sy * r}` };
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
const SPEED = 36; // units a second: an unhurried drift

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
const FIELDS_DAY = ['#E6F2D6', '#DEEECB', '#EAF4DE', '#D9EBC3', '#E3F0D0', '#EFF3DD', '#E8F0D8'];
// a tidy grid of fields, square to the pipes
// the land fades out with distance from the farmer, the same however it has turned
const FIELDS = (() => {
  const rand = rng(2026113001);
  const c = 76;
  const out: { x: number; y: number; fill: number; rows: boolean; o: number }[] = [];
  for (let x = -8; x < 8; x++) {
    for (let y = -8; y < 8; y++) {
      const d = Math.hypot(x * c + c / 2, y * c + c / 2);
      const o = Math.min(1, Math.max(0, (G - d) / (G - 300)));
      const fill = rand(); // which of the land's field colours, picked in proportion
      const rows = rand() < 0.22;
      if (o > 0.04) out.push({ x: x * c + 3, y: y * c + 3, fill, rows, o: r1(o * o * 100) / 100 });
    }
  }
  return { c, out };
})();

// the land's colours: by day for a light page, and four ways to let it melt into a dark one
export type LandTone = 'day' | 'night' | 'lines' | 'glow' | 'blueprint';
type Land = {
  fields: string[];
  fieldOp: number; // the fields' strength
  edge: string; // a field's outline
  rows: string; // the crop rows on some fields
  rowsOp: number;
  yard: string;
  yardEdge: string;
  ring: string;
  bed: string; // the worn ground under the pipes
  shade: string;
  pipeEdge: string;
  pipeCore: string;
};
const LANDS: Record<LandTone, Land> = {
  day: {
    fields: FIELDS_DAY,
    fieldOp: 1,
    edge: 'none',
    rows: '#7FAF45',
    rowsOp: 0.16,
    yard: '#F3EFE0',
    yardEdge: 'none',
    ring: LEAF,
    bed: '#F1EDDA',
    shade: 'rgba(2,43,54,0.07)',
    pipeEdge: '#A9BEA3',
    pipeCore: '#F2F7EF',
  },
  // night fields: deep greens a shade off the page, so the land sinks into the dark
  night: {
    fields: ['#0F4038', '#113F37', '#0E3B34', '#12463D', '#104139', '#0D3C35', '#134840'],
    fieldOp: 1,
    edge: 'none',
    rows: '#C8F25A',
    rowsOp: 0.08,
    yard: '#11463D',
    yardEdge: 'none',
    ring: '#88BB41',
    bed: '#0B342E',
    shade: 'rgba(0,0,0,0.3)',
    pipeEdge: '#3A7A68',
    pipeCore: '#1B5448',
  },
  // field lines: no fill, only thin lime outlines, like a drawing on the dark
  lines: {
    fields: ['none'],
    fieldOp: 1,
    edge: 'rgba(200,242,90,0.22)',
    rows: '#C8F25A',
    rowsOp: 0.05,
    yard: 'none',
    yardEdge: 'rgba(200,242,90,0.35)',
    ring: '#C8F25A',
    bed: 'none',
    shade: 'none',
    pipeEdge: 'rgba(200,242,90,0.6)',
    pipeCore: '#062A26',
  },
  // lime glow: the fields lit faintly from the farmer outwards
  glow: {
    fields: ['#C8F25A', '#B5E24A', '#D4F57A', '#A9D93F'],
    fieldOp: 0.11,
    edge: 'none',
    rows: '#C8F25A',
    rowsOp: 0.1,
    yard: 'rgba(200,242,90,0.16)',
    yardEdge: 'none',
    ring: '#C8F25A',
    bed: 'rgba(200,242,90,0.07)',
    shade: 'none',
    pipeEdge: 'rgba(200,242,90,0.55)',
    pipeCore: 'rgba(12,58,51,0.95)',
  },
  // teal blueprint: cool teal fields with mint pipes, like a plan at night
  blueprint: {
    fields: ['#0E4248', '#0C3D43', '#10474D', '#0D4046', '#114A50'],
    fieldOp: 1,
    edge: '#16555B',
    rows: '#7FD9C4',
    rowsOp: 0.08,
    yard: '#0F474D',
    yardEdge: 'none',
    ring: '#7FD9C4',
    bed: '#0A353A',
    shade: 'rgba(0,0,0,0.25)',
    pipeEdge: '#5FB8A6',
    pipeCore: '#CFEFE6',
  },
};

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

// the ring's segments in light, fresh greens: each top over a slightly deeper side
const LIGHT: [string, string][] = [
  ['#C9E8A6', '#AED68A'],
  ['#E2F5C4', '#C9E4A6'],
  ['#B8E08F', '#9DCB78'],
  ['#EEFBD3', '#D4EBB0'],
];
const RING_TURN = 7.5; // degrees a second, the other way to the land: one turn in 48 seconds

// light spreading out from the wheel: each ring of it grows and fades over five seconds
const rippleAt = (k: number, time: number) => {
  const u = (((time / 5 + k / 3) % 1) + 1) % 1;
  return { transform: `scale(${r1((1 + u * 1.9) * 100) / 100})`, opacity: r1(Math.min(1, u * 6) * (1 - u) * (1 - u) * 100) / 100 };
};

function Hub({ on }: { on: boolean }) {
  const layers = Math.max(...RING.map((s) => s.h));
  return (
    <g>
      <ellipse cx="0" cy={-HUB_TOP / 2} rx={HA * 1.4} ry={HB * 1.4} fill="url(#lp-glow)" style={{ opacity: on ? 0.85 : 0, transition: 'opacity .4s' }} />
      <Cyl o={{ x: 0, y: 0, z: 0 }} x={0} y={0} z={0} r={HUB} h={HUB_TOP} top="#FFFFFF" side="url(#lp-plat)" rim="#E3EADF" />
      <g transform={`translate(0 ${-HUB_TOP}) scale(${SX} ${SY})`}>
        <circle r={RING_OUT + 2} fill="#F7FBF2" />
        <circle r={RING_IN - 2} fill="#FFFFFF" />
      </g>
      {/* the revolving ring of services: every layer turns together */}
      {Array.from({ length: layers + 1 }, (_, k) => (
        <g key={k} transform={`translate(0 ${r1(-HUB_TOP - k * 1.8)}) scale(${SX} ${SY})`}>
          <g data-spin="">
            {RING.map((s, i) => {
              const [top, side] = LIGHT[i % LIGHT.length];
              return k <= s.h ? <path key={i} d={sector(i, RING_IN, RING_OUT)} fill={k === s.h ? top : side} stroke={k === s.h ? 'none' : side} strokeWidth="1" /> : null;
            })}
          </g>
        </g>
      ))}
      {/* the farmer at the centre */}
      <g transform={`translate(0 ${-HUB_TOP - 54})`}>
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
        {(
          [
            ['day', '#EEF5E2', 1],
            ['night', '#0D3A33', 1],
            ['lines', '#C8F25A', 0.04],
            ['glow', '#7FB83A', 0.22],
            ['blueprint', '#0B3A40', 1],
          ] as const
        ).map(([id, c, o]) => (
          <radialGradient key={id} id={`lp-land-${id}`}>
            <stop offset="0.5" stopColor={c} stopOpacity={o} />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
        <radialGradient id="lp-halo">
          <stop offset="0.35" stopColor="#E6FFA6" stopOpacity="0.75" />
          <stop offset="0.65" stopColor="#E6FFA6" stopOpacity="0.32" />
          <stop offset="1" stopColor="#E6FFA6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lp-ripple">
          <stop offset="0.55" stopColor="#B9E866" stopOpacity="0" />
          <stop offset="0.84" stopColor="#B9E866" stopOpacity="0.9" />
          <stop offset="0.92" stopColor="#D9F7A0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#D9F7A0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fl-sack" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#F5DDA6" />
          <stop offset="1" stopColor="#DDB06A" />
        </linearGradient>
        <linearGradient id="fl-soil" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#9C6A3A" />
          <stop offset="1" stopColor="#734A24" />
        </linearGradient>
        <linearGradient id="fl-weave" x1="0" x2="1">
          <stop offset="0" stopColor="#D9A55A" />
          <stop offset="1" stopColor="#9C6A33" />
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
        {(Object.keys(LANDS) as LandTone[]).map((id) => (
          <pattern key={id} id={`lp-rows-${id}`} width="10" height="10" patternUnits="userSpaceOnUse">
            <rect width="10" height="4" fill={LANDS[id].rows} />
          </pattern>
        ))}
      </defs>
    </svg>,
    document.body,
  );
}

/* ---------- the scene ---------- */

type Route = (typeof ROUTES)[number];
const at = (t: { r: number; a: number }, th: number): Pt => {
  const a = ((t.a + th) * Math.PI) / 180;
  return [t.r * Math.cos(a) * SX, t.r * Math.sin(a) * SY];
};
const depth = (th: number) =>
  [...ROUTES.map((t) => ({ id: t.id, y: at(t, th)[1] })), { id: 'hub', y: 0 }]
    .sort((p, q) => p.y - q.y)
    .map((p) => p.id)
    .join(',');
const TH0 = 0;
// a label sits centred over its station, leaning inwards as the station nears either edge
const lean = (left: number) => `translate(${-Math.round(Math.min(100, Math.max(0, ((left - 6) / 88) * 100)))}%, -100%)`;

/** What a page can ask of the scene: where a station stands right now, as fractions of the scene's box. */
export type ServiceFlowHandle = {
  /** where a station stands, now or once the land has turned to face it, as fractions of the scene's box */
  where: (id: string, focused?: boolean) => { x: number; y: number } | null;
};

type Props = {
  onPick?: (scene: string) => void;
  dark?: boolean;
  compact?: boolean;
  /** hold the land still where it is (the season story pans over it instead) */
  hold?: boolean;
  /** keep this station lit, in place of the light that tours the stations */
  active?: string;
  /** while held, turn the land so the active station faces this way (degrees on the ground, 90 = towards the viewer) */
  focusAngle?: number;
  /** called when a station is opened; return true to handle it instead of zooming into its phone */
  onStation?: (id: string) => boolean | void;
  /** while held, let the land go on turning slowly once it has turned to the active station */
  drift?: boolean;
  /** the land's colours; 'day' unless the page is dark */
  land?: LandTone;
};

export const ServiceFlow = forwardRef<ServiceFlowHandle, Props>(function ServiceFlow({ onPick, dark = false, compact = false, hold = false, active, focusAngle, onStation, drift = false, land: tone = 'day' }, ref) {
  const L = LANDS[tone];
  const box = compact ? VBC : VB;
  // rounded, so the server's markup and the browser's agree on where each label sits
  const pct = useCallback((sx: number, sy: number) => ({ left: Math.round(((sx - box.x) / box.w) * 1e5) / 1e3, top: Math.round(((sy - box.y) / box.h) * 1e5) / 1e3 }), [box]);
  // the hover card hangs under a station at the back, and sits over the name of one at the front
  const tipAt = useCallback(
    (t: Route, th: number) => {
      const [sx, sy] = at(t, th);
      const up = sy > 60;
      return { ...pct(sx, up ? sy - PH - t.s.tall - 64 : sy + PB + 12), up };
    },
    [pct],
  );
  const labelAt = useCallback(
    (t: Route, th: number) => {
      const [sx, sy] = at(t, th);
      return pct(sx, sy - PH - t.s.tall - 8);
    },
    [pct],
  );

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
  const turn = useRef<{ from: number; to: number; t0: number; dur: number } | null>(null);
  const tip = useRef<HTMLDivElement>(null);
  const hotRef = useRef<string | null>(null);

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

  // the land keeps turning unless someone is pointing at a station, one is open, or it is off screen
  useEffect(() => {
    hotRef.current = hot;
    live.current = seen && !dive && !(hot && hot !== 'hub') && !still.current && (!hold || drift);
    if (hold && !drift) pace.current = 0;
    flowing.current = seen && !dive && !still.current;
    const s = svg.current;
    if (!s) return;
    if (flowing.current) s.unpauseAnimations();
    else s.pauseAnimations();
  }, [seen, dive, hot, hold, drift]);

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
          if (compact) l.style.transform = lean(p.left);
        }
      }
      const h = hotRef.current && ROUTES.find((t) => t.id === hotRef.current);
      if (h && tip.current) {
        const p = tipAt(h, th);
        tip.current.style.left = `${p.left}%`;
        tip.current.style.top = `${p.top}%`;
      }
      const o = depth(th);
      setOrder((prev) => (prev === o ? prev : o));
    },
    [labelAt, tipAt, compact],
  );

  // turn the land so the active station faces the chosen way: the shortest way round, eased
  useEffect(() => {
    if (!hold || !active || focusAngle === undefined) return;
    const t = ROUTES.find((r) => r.id === active);
    if (!t) return;
    const from = theta.current;
    const d = ((((focusAngle - t.a - from) % 360) + 540) % 360) - 180;
    turn.current = { from, to: from + d, t0: performance.now(), dur: still.current ? 0 : 1500 };
  }, [hold, active, focusAngle]);

  // after any re-render, put everything back where the land has turned to
  useLayoutEffect(() => {
    place(theta.current);
  });

  // one frame loop moves it all: the turning land, the streaks and the hub's ring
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
    const ripples = el ? [...el.querySelectorAll<SVGEllipseElement>('[data-ripple]')] : [];
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (flowing.current) {
        clock.current += dt;
        const time = clock.current;
        for (const k of streaks) k.p.setAttribute('stroke-dashoffset', String(streakOffset(k.l, k.len, k.begin, time)));
        const turn = `rotate(${-r1((time * RING_TURN) % 360)})`;
        for (const g of spins) g.setAttribute('transform', turn);
        ripples.forEach((g, k) => {
          const c = rippleAt(k, time);
          g.setAttribute('transform', c.transform);
          g.setAttribute('opacity', String(c.opacity));
        });
      }
      const tw = turn.current;
      if (tw) {
        const u = tw.dur ? Math.min(1, (now - tw.t0) / tw.dur) : 1;
        const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        theta.current = tw.from + (tw.to - tw.from) * e;
        place(theta.current);
        if (u >= 1) turn.current = null;
        // a turn to a station starts the land from rest, so any drift after it eases in
        pace.current = 0;
      }
      // ease in and out of a stop, so pointing at a station brings it gently to rest
      if (!turn.current) pace.current += ((live.current ? 1 : 0) - pace.current) * Math.min(1, dt * 2.5);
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
    if (hot || dive || !seen || active || still.current) return;
    const id = window.setInterval(() => setTour((t) => (t + 1) % stations.length), 2800);
    return () => window.clearInterval(id);
  }, [hot, dive, seen, active]);

  const open = useCallback(
    (t: Route) => {
      if (onStation?.(t.id)) return;
      const [sx, sy] = at(t, theta.current);
      const p = pct(sx, sy - PH - t.s.tall / 2);
      const r = root.current?.getBoundingClientRect();
      const from = r ? { x: r.left + (p.left / 100) * r.width, y: r.top + (p.top / 100) * r.height } : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      setHot(null);
      document.documentElement.classList.add('flow-diving');
      setDive({ s: t.s, from, at: p });
    },
    [pct, onStation],
  );
  useImperativeHandle(
    ref,
    () => ({
      where: (id: string, focused?: boolean) => {
        const t = ROUTES.find((r) => r.id === id);
        if (!t) return null;
        const [sx, sy] = at(t, focused && focusAngle !== undefined ? focusAngle - t.a : theta.current);
        const p = pct(sx, sy - PH - t.s.tall / 2 - 6);
        return { x: p.left / 100, y: p.top / 100 };
      },
    }),
    [pct, focusAngle],
  );
  const close = useCallback(() => {
    document.documentElement.classList.remove('flow-diving');
    setDive(null);
  }, []);
  useEffect(() => () => document.documentElement.classList.remove('flow-diving'), []);

  const activeId = active ?? hot ?? stations[tour].id;
  const hovered = hot && hot !== 'hub' && !dive ? ROUTES.find((t) => t.id === hot) : undefined;
  const tipPos = hovered ? tipAt(hovered, theta.current) : null;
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
          {/* the turning land: fields, the farmer's yard, the pipes, their light and their sleeves */}
          <g ref={plane} transform={`scale(${SX} ${SY}) rotate(${TH0})`}>
            <circle r={G + 40} fill={`url(#lp-land-${tone})`} />
            <g opacity={L.fieldOp}>
              {FIELDS.out.map((f, i) => (
                <rect key={i} x={f.x} y={f.y} width={FIELDS.c - 6} height={FIELDS.c - 6} rx="6" fill={L.fields[Math.floor(f.fill * L.fields.length)]} stroke={L.edge} strokeWidth="1.5" opacity={f.o} />
              ))}
            </g>
            <g opacity={L.rowsOp}>{FIELDS.out.map((f, i) => (f.rows ? <rect key={i} x={f.x} y={f.y} width={FIELDS.c - 6} height={FIELDS.c - 6} rx="6" fill={`url(#lp-rows-${tone})`} opacity={f.o} /> : null))}</g>
            <circle r={HUB + 34} fill={L.yard} stroke={L.yardEdge} strokeWidth="1.5" />
            <circle r={HUB + 22} fill="none" stroke={L.ring} strokeWidth="2" strokeDasharray="3 9" strokeLinecap="round" opacity="0.55" />
            <g fill="none" stroke={L.bed} strokeWidth="30" strokeLinejoin="round" strokeLinecap="round">
              {ROUTES.map((t) => (
                <path key={t.id} d={t.d} />
              ))}
              {JOINTS.map((j) => (
                <path key={j.id} d={j.d} />
              ))}
            </g>

            <g fill="none" strokeLinejoin="round" strokeLinecap="round">
              {[...ROUTES, ...JOINTS].map((t, i) => (
                <path key={i} d={t.d} stroke={L.shade} strokeWidth="21" />
              ))}
              {[...ROUTES, ...JOINTS].map((t, i) => (
                <path key={i} d={t.d} stroke={L.pipeEdge} strokeWidth="15" />
              ))}
              {[...ROUTES, ...JOINTS].map((t, i) => (
                <path key={i} d={t.d} stroke={L.pipeCore} strokeWidth="12" />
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

          {/* a soft glow round the wheel, and rings of light spreading out from it and fading away */}
          <ellipse rx={HA * 2.3} ry={HB * 2.3} fill="url(#lp-halo)" />
          {[0, 1, 2].map((k) => (
            <ellipse key={k} data-ripple={k} rx={HA * 1.05} ry={HB * 1.05} fill="url(#lp-ripple)" {...rippleAt(k, 0)} />
          ))}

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
                {/* a soft shadow on the platform under its model */}
                <ellipse cx="2" cy={-PH + 3} rx={PA * 0.8} ry={PB * 0.8} fill="url(#fl-shadow)" />
                <g className="flow-obj" style={{ transform: on ? 'translateY(-5px)' : 'none' }}>
                  {t.s.draw(o)}
                </g>
                {/* a generous, invisible target for the pointer */}
                <rect x={-PLAT * 1.35} y={-PH - t.s.tall - 10} width={PLAT * 2.7} height={t.s.tall + PH + PLAT * 0.85 + 10} fill="transparent" />
              </g>
            );
          })}
        </svg>

        {/* on hover, what the service does, under its station */}
        {hovered && tipPos && (
          <div
            ref={tip}
            key={hovered.id}
            role="tooltip"
            className={`${tipPos.up ? 'lp-tip-up' : 'lp-tip'} pointer-events-none absolute z-[4] w-[min(260px,70vw)] rounded-2xl bg-white px-3.5 py-3 text-left shadow-[0_18px_40px_-18px_rgba(2,43,54,0.55)] ring-1 ring-ink/[0.08]`}
            style={{ left: `${tipPos.left}%`, top: `${tipPos.top}%` }}
          >
            <span
              aria-hidden
              className={`absolute left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 rounded-[2px] bg-white ring-1 ring-ink/[0.08] ${tipPos.up ? '-bottom-1.5 [clip-path:polygon(100%_0,100%_100%,0_100%)]' : '-top-1.5 [clip-path:polygon(0_0,100%_0,0_100%)]'}`}
            />
            <p className="text-[0.82rem] font-bold leading-snug text-field">{hovered.s.label}</p>
            <p className="mt-1 text-[0.76rem] font-medium leading-snug text-ink">{hovered.s.detail}</p>
            <p className="mt-2 text-[0.7rem] font-semibold text-ink-mute">Click to see how it works</p>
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
              style={{ left: `${p.left}%`, top: `${p.top}%`, transform: compact ? lean(p.left) : undefined }}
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
});
