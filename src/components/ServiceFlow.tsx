'use client';

/*
 * "Loop" version of the homepage opener. iFarmer's eight services sit spread out over flat, still
 * farmland, seen from above at a slant, joined to the farmer at the centre by glass pipes that run
 * dead straight and turn at right angles. Short streaks of light run along the pipes, fading behind
 * them: value travelling to the farmer in green, and from the farmer in amber. At the centre a ring
 * of services revolves round the farmer, and taka rises from him.
 *
 * Each station is labelled; hovering lights it, and clicking one zooms into it and brings up that
 * service's phone carousel on the left (FlowDive), stepped through by scrolling.
 *
 * On wide screens the pipes run along one long spine with branches up and down; on phones the same
 * services hang off four short trunks so the scene stays tall enough to read.
 *
 * The scene is one still SVG; everything that moves is SMIL, so it pauses as one: off screen, while
 * a station is open, and from the start for people who prefer reduced motion.
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Cyl, GREEN, LEAF, LIME, PH, RING, r1, sector, spin, stations, type O, type Station } from './flow/parts';
import { FlowDive } from './flow/FlowDive';

/* ---------- the flat view ---------- */

// the ground is seen from above at the same slant as the round platforms: a circle of radius r on
// the ground draws as an ellipse 1.22 r wide and 0.71 r tall, so the platforms sit flush on it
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

/* ---------- the two layouts ---------- */

type Pt = [number, number];
type Box = { x: number; y: number; w: number; h: number };
type NodeDef = { id: string; route: Pt[]; label: 'above' | 'below'; align?: 'start' | 'end' };
type Layout = { vb: Box; nodes: NodeDef[]; joints: Pt[]; extra: Pt[][] };

// along the spine and then straight up or down to the station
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
// up or down a trunk and then across to the station
const across = (y: number, x: number): Pt[] => [
  [0, 0],
  [0, y],
  [x, y],
];

const WIDE: Layout = {
  vb: { x: -600, y: -338, w: 1200, h: 640 },
  nodes: [
    { id: 'finance', route: off(-250, -190), label: 'above' },
    { id: 'inputs', route: off(165, -215), label: 'above' },
    { id: 'advice', route: off(360, -150), label: 'above' },
    { id: 'insurance', route: off(475, 0), label: 'below' },
    { id: 'market', route: off(255, 185), label: 'below' },
    { id: 'center', route: off(-165, 205), label: 'below' },
    { id: 'paid', route: off(-360, 160), label: 'below' },
    { id: 'next', route: off(-475, 0), label: 'below' },
  ],
  joints: [
    [-360, 0],
    [-250, 0],
    [-165, 0],
    [165, 0],
    [255, 0],
    [360, 0],
  ],
  // the spine carries on past both ends, out to the rest of the country
  extra: [
    [
      [760, 0],
      [475, 0],
    ],
    [
      [-760, 0],
      [-475, 0],
    ],
  ],
};

const COMPACT: Layout = {
  vb: { x: -400, y: -332, w: 800, h: 632 },
  nodes: [
    { id: 'finance', route: across(-205, -175), label: 'above' },
    { id: 'inputs', route: across(-205, 175), label: 'above' },
    { id: 'advice', route: off(320, 0).concat([[320, -95]]), label: 'above', align: 'end' },
    { id: 'insurance', route: off(320, 0).concat([[320, 80]]), label: 'below', align: 'end' },
    { id: 'market', route: across(215, 175), label: 'below' },
    { id: 'center', route: across(215, -175), label: 'below' },
    { id: 'paid', route: off(-320, 0).concat([[-320, 80]]), label: 'below', align: 'start' },
    { id: 'next', route: off(-320, 0).concat([[-320, -95]]), label: 'above', align: 'start' },
  ],
  joints: [
    [0, -205],
    [320, 0],
    [0, 215],
    [-320, 0],
  ],
  extra: [],
};

/* ---------- pipes ---------- */

const ELBOW = 18;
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
      if (l1 === 0 || l2 === 0) continue;
      const r = Math.min(ELBOW, l1 / 2, l2 / 2);
      d += ` L ${r1(x - ((x - px) / l1) * r)} ${r1(y - ((y - py) / l1) * r)} Q ${x} ${y} ${r1(x + ((nx - x) / l2) * r)} ${r1(y + ((ny - y) / l2) * r)}`;
      len -= r * (2 - 1.1478);
    } else d += ` L ${x} ${y}`;
  }
  return { d, len };
}

// where a pipe meets a platform's rim, and which way it runs there
function socket(route: Pt[], a: number, b: number, top: number) {
  const [px, py] = route[route.length - 2];
  const [x, y] = route[route.length - 1];
  if (py === y) {
    const s = Math.sign(x - px);
    return { x: x - s * (a + 3), y, h: true };
  }
  // from in front the pipe meets the platform's front edge; from behind, the back edge of its top
  return y > py ? { x, y: y - b - top - 3, h: false } : { x, y: y + b + 3, h: false };
}

const IN = '#2E9E44';
const OUT = '#E0A12E';
const TRAIL: [number, number, number][] = [
  [70, 0.14, 5.5],
  [44, 0.24, 5.5],
  [22, 0.45, 5.5],
  [8, 1, 6],
];
const SPEED = 120; // units a second

// a short streak of light running along a pipe, fading out behind its head
function Streak({ d, len, color, begin }: { d: string; len: number; color: string; begin: number }) {
  const dur = r1((len + 80) / SPEED);
  const gap = len + 140;
  return (
    <g>
      {TRAIL.map(([l, op, w], i) => (
        <path key={i} d={d} stroke={color} strokeOpacity={op} strokeWidth={w} strokeDasharray={`${l} ${gap}`} strokeDashoffset={l}>
          <animate attributeName="stroke-dashoffset" values={`${l};${r1(l - len - 80)}`} dur={`${dur}s`} begin={`${r1(-begin * dur)}s`} repeatCount="indefinite" />
        </path>
      ))}
      <path d={d} stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="2.2" strokeDasharray={`4 ${gap}`} strokeDashoffset="4">
        <animate attributeName="stroke-dashoffset" values={`4;${r1(4 - len - 80)}`} dur={`${dur}s`} begin={`${r1(-begin * dur)}s`} repeatCount="indefinite" />
      </path>
    </g>
  );
}

/* ---------- the farmer, as a round white badge ---------- */

function FarmerBadge() {
  return (
    <g>
      <ellipse cx="0" cy="50" rx="22" ry="5.5" fill="rgba(2,43,54,0.18)" />
      <path d="M -2.5 36 V 50 M 2.5 36 V 50" stroke="#D9E3D4" strokeWidth="3" />
      <circle r="40" fill="#FFFFFF" stroke="#E1EADC" strokeWidth="1.5" style={{ filter: 'drop-shadow(0 6px 10px rgba(2,43,54,0.16))' }} />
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

function Hub({ on }: { on: boolean }) {
  const layers = Math.max(...RING.map((s) => s.h));
  return (
    <g>
      <ellipse cx="0" cy={-HUB_TOP / 2} rx={HA * 1.4} ry={HB * 1.4} fill="url(#lp-glow)" style={{ opacity: on ? 0.85 : 0, transition: 'opacity .4s' }} />
      <Cyl o={{ x: 0, y: 0, z: 0 }} x={0} y={0} z={0} r={HUB} h={HUB_TOP} top="#FFFFFF" side="url(#lp-plat)" rim="#E3EADF" />
      <g transform={`translate(0 ${-HUB_TOP}) scale(${SX} ${SY})`}>
        <circle r={RING_OUT + 2} fill="#F3F7EF" />
        <circle r={RING_IN - 2} fill="#FFFFFF" />
      </g>
      {/* the revolving ring of services: every layer turns together */}
      {Array.from({ length: layers + 1 }, (_, k) => (
        <g key={k} transform={`translate(0 ${r1(-HUB_TOP - k * 1.8)}) scale(${SX} ${SY})`}>
          <g>
            {spin(34)}
            {RING.map((s, i) => (k <= s.h ? <path key={i} d={sector(i, RING_IN, RING_OUT)} fill={k === s.h ? s.c : s.s} stroke={k === s.h ? 'none' : s.s} strokeWidth="1" /> : null))}
          </g>
        </g>
      ))}
      {/* the farmer at the centre, taka rising from him */}
      <g transform={`translate(0 ${-HUB_TOP - 54})`}>
        {[0, 1, 2].map((k) => (
          <g key={k}>
            <animateTransform attributeName="transform" type="translate" values="0 -30; 0 -92" dur="3s" begin={`${-k}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.7;1" dur="3s" begin={`${-k}s`} repeatCount="indefinite" />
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

/* ---------- flat farmland ---------- */

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// a tidy grid of fields, square to the view so they echo the straight pipes
function fields(vb: Box) {
  const rand = rng(2026113001);
  const cw = 92;
  const ch = 54;
  const fills = ['#E6F2D6', '#DEEECB', '#EAF4DE', '#D9EBC3', '#E3F0D0', '#EFF3DD', '#E8F0D8'];
  const out: { x: number; y: number; w: number; h: number; fill: string; rows: boolean }[] = [];
  for (let x = Math.floor(vb.x / cw) * cw; x < vb.x + vb.w; x += cw) {
    for (let y = Math.floor(vb.y / ch) * ch; y < vb.y + vb.h; y += ch) {
      out.push({ x: x + 3, y: y + 3, w: cw - 6, h: ch - 6, fill: fills[Math.floor(rand() * fills.length)], rows: rand() < 0.22 });
    }
  }
  return out;
}
const FIELDS = { wide: fields(WIDE.vb), compact: fields(COMPACT.vb) };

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
          <stop offset="0.6" stopColor="#FFFFFF" />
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

type Seat = NodeDef & { s: Station; sx: number; sy: number; d: string; len: number };

export function ServiceFlow({ onPick, dark = false, compact = false }: { onPick?: (scene: string) => void; dark?: boolean; compact?: boolean }) {
  const L = compact ? COMPACT : WIDE;
  const VB = L.vb;
  const pct = (sx: number, sy: number) => ({ left: ((sx - VB.x) / VB.w) * 100, top: ((sy - VB.y) / VB.h) * 100 });
  const mask = `lp-m${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const seats: Seat[] = L.nodes.map((n) => {
    const s = stations.find((t) => t.id === n.id)!;
    const [sx, sy] = n.route[n.route.length - 1];
    // each pipe is drawn the way its value travels: to the farmer, or out from the farmer
    const { d, len } = pipe(s.flow === 'in' ? [...n.route].reverse() : n.route);
    return { ...n, s, sx, sy, d, len };
  });
  const extras = L.extra.map((p) => pipe(p));
  const pipes = [...seats.map((t) => t.d), ...extras.map((e) => e.d)];

  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [tour, setTour] = useState(0);
  const [seen, setSeen] = useState(true);
  const [dive, setDive] = useState<{ s: Station; from: { x: number; y: number }; at: { left: number; top: number } } | null>(null);
  const still = useRef(false);

  useEffect(() => {
    still.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.intersectionRatio > 0.1), { threshold: [0, 0.1, 0.3] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // everything that moves pauses together: off screen, while a station is open, or for reduced motion
  useEffect(() => {
    const s = svg.current;
    if (!s) return;
    if (seen && !dive && !still.current) s.unpauseAnimations();
    else s.pauseAnimations();
  }, [seen, dive]);

  // when nobody is pointing, a light travels from station to station
  useEffect(() => {
    if (hot || dive || !seen || still.current) return;
    const id = window.setInterval(() => setTour((t) => (t + 1) % stations.length), 2800);
    return () => window.clearInterval(id);
  }, [hot, dive, seen]);

  const open = useCallback(
    (t: Seat) => {
      const at = { left: ((t.sx - VB.x) / VB.w) * 100, top: ((t.sy - PH - t.s.tall / 2 - VB.y) / VB.h) * 100 };
      const r = root.current?.getBoundingClientRect();
      const from = r ? { x: r.left + (at.left / 100) * r.width, y: r.top + (at.top / 100) * r.height } : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      setHot(null);
      document.documentElement.classList.add('flow-diving');
      setDive({ s: t.s, from, at });
    },
    [VB.x, VB.y, VB.w, VB.h],
  );
  const close = useCallback(() => {
    document.documentElement.classList.remove('flow-diving');
    setDive(null);
  }, []);
  useEffect(() => () => document.documentElement.classList.remove('flow-diving'), []);

  const activeId = hot ?? stations[tour].id;
  // back to front, the hub between the stations behind it and those in front
  const bySy = (a: Seat, b: Seat) => a.sy - b.sy;
  const order: (Seat | 'hub')[] = [...seats.filter((t) => t.sy < 0).sort(bySy), 'hub', ...seats.filter((t) => t.sy >= 0).sort(bySy)];
  const hubText = pct(0, HB + 4);

  // sleeves where pipes meet the hub, the stations and each other
  const sockets = [
    ...seats.map((t) => socket(t.route, PA, PB, PH)),
    ...[...new Set(seats.map((t) => `${Math.sign(t.route[1][0])},${Math.sign(t.route[1][1])}`))].map((k) => {
      const [dx, dy] = k.split(',').map(Number);
      return dx ? { x: dx * (HA + 3), y: 0, h: true } : dy < 0 ? { x: 0, y: -HB - HUB_TOP - 3, h: false } : { x: 0, y: HB + 3, h: false };
    }),
  ];
  const fieldSet = compact ? FIELDS.compact : FIELDS.wide;

  return (
    <div
      ref={root}
      className="relative w-full select-none"
      style={{ aspectRatio: `${VB.w} / ${VB.h}` }}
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
          viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`}
          className="absolute inset-0 h-full w-full overflow-visible"
          role="group"
          aria-label="iFarmer's services, connected to the farmer at the centre"
        >
          <defs>
            <mask id={mask} maskUnits="userSpaceOnUse" x={VB.x - 200} y={VB.y - 100} width={VB.w + 400} height={VB.h + 200}>
              <ellipse cx="0" cy="0" rx={VB.w * 0.56} ry={VB.h * 0.6} fill="url(#lp-fade)" />
            </mask>
          </defs>

          {/* flat farmland, fading out at its edges */}
          <g mask={`url(#${mask})`}>
            <rect x={VB.x - 200} y={VB.y - 100} width={VB.w + 400} height={VB.h + 200} fill="#EEF5E2" />
            {fieldSet.map((f, i) => (
              <rect key={i} x={f.x} y={f.y} width={f.w} height={f.h} rx="6" fill={f.fill} />
            ))}
            <g opacity="0.16">{fieldSet.map((f, i) => (f.rows ? <rect key={i} x={f.x} y={f.y} width={f.w} height={f.h} rx="6" fill="url(#lp-rows)" /> : null))}</g>
            {/* the farmer's yard, and the gravel bed the pipes are laid in */}
            <ellipse rx={(HUB + 34) * SX} ry={(HUB + 34) * SY} fill="#F3EFE0" />
            <g fill="none" stroke="#F1EDDA" strokeWidth="30" strokeLinejoin="round" strokeLinecap="round">
              {pipes.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
          </g>
          {/* a slow ring turning round the yard */}
          <g transform={`scale(${SX} ${SY})`} opacity="0.55">
            <circle r={HUB + 22} fill="none" stroke={LEAF} strokeWidth="2" strokeDasharray="3 9" strokeLinecap="round">
              <animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="60s" repeatCount="indefinite" />
            </circle>
          </g>

          {/* the glass pipes, their light and their sleeves; the spine's far ends fade into the fields */}
          {(
            [
              { list: extras, fade: true },
              { list: seats, fade: false },
            ] as { list: { d: string; len: number; s?: Station }[]; fade: boolean }[]
          ).map(({ list, fade }) => (
            <g key={fade ? 'ends' : 'net'} fill="none" strokeLinejoin="round" strokeLinecap="round" mask={fade ? `url(#${mask})` : undefined}>
              {list.map((p, i) => (
                <path key={i} d={p.d} stroke="rgba(2,43,54,0.08)" strokeWidth="20" transform="translate(2 4)" />
              ))}
              {list.map((p, i) => (
                <path key={i} d={p.d} stroke="#A9BEA3" strokeWidth="15" />
              ))}
              {list.map((p, i) => (
                <path key={i} d={p.d} stroke="#F2F7EF" strokeWidth="12" />
              ))}
              {list.map((p, i) => {
                const color = p.s ? (p.s.flow === 'in' ? IN : OUT) : OUT;
                const b = (i * 0.37) % 1;
                return (
                  <g key={i}>
                    <Streak d={p.d} len={p.len} color={color} begin={b} />
                    {p.s && <Streak d={p.d} len={p.len} color={color} begin={b + 0.5} />}
                  </g>
                );
              })}
              {list.map((p, i) => (
                <path key={i} d={p.d} stroke="#FFFFFF" strokeWidth="1.6" strokeOpacity="0.85" transform="translate(0 -3.4)" />
              ))}
            </g>
          ))}
          <g>
            {L.joints.map(([x, y], i) => (
              <rect key={i} x={x - 10} y={y - 9.5} width="20" height="19" rx="5" fill="#F7FAF5" stroke="#A9BEA3" strokeWidth="1.6" />
            ))}
            {sockets.map((k, i) =>
              k.h ? (
                <rect key={i} x={k.x - 4} y={k.y - 10.5} width="8" height="21" rx="2.5" fill="#F7FAF5" stroke="#A9BEA3" strokeWidth="1.4" />
              ) : (
                <rect key={i} x={k.x - 10.5} y={k.y - 4} width="21" height="8" rx="2.5" fill="#F7FAF5" stroke="#A9BEA3" strokeWidth="1.4" />
              ),
            )}
          </g>

          {/* stations and the hub, back to front */}
          {order.map((t) => {
            if (t === 'hub') {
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
            const on = activeId === t.s.id;
            const o: O = { x: 0, y: 0, z: PH };
            return (
              <g
                key={t.s.id}
                transform={`translate(${t.sx} ${t.sy})`}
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

        {/* each station's name, above it or below it */}
        {seats.map((t) => {
          const on = activeId === t.s.id;
          const below = t.label === 'below';
          const ax = t.align === 'start' ? t.sx - PA : t.align === 'end' ? t.sx + PA : t.sx;
          const p = pct(ax, below ? t.sy + PB + 8 : t.sy - PH - t.s.tall - 8);
          const tx = t.align === 'start' ? '0' : t.align === 'end' ? '-100%' : '-50%';
          return (
            <button
              key={t.s.id}
              type="button"
              tabIndex={-1}
              onClick={() => open(t)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setHot(t.s.id)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && setHot(null)}
              className={`absolute whitespace-nowrap rounded-xl bg-white text-center ring-1 transition-shadow duration-300 ${compact ? 'px-1.5 py-0.5' : 'px-2.5 py-1'} ${
                on ? 'ring-leaf shadow-[0_0_0_3px_rgba(221,255,128,0.75),0_10px_24px_-10px_rgba(2,43,54,0.45)]' : 'ring-ink/[0.07] shadow-[0_8px_20px_-12px_rgba(2,43,54,0.45)]'
              }`}
              style={{ left: `${p.left}%`, top: `${p.top}%`, transform: `translate(${tx}, ${below ? '0' : '-100%'})` }}
            >
              <span className={`block font-bold leading-tight text-field ${compact ? 'text-[0.56rem]' : 'text-[clamp(0.68rem,0.82vw,0.82rem)]'}`}>{t.s.label}</span>
              {!compact && <span className="block text-[clamp(0.58rem,0.66vw,0.68rem)] font-semibold leading-tight text-ink-mute">{t.s.via}</span>}
            </button>
          );
        })}

        {/* a line under the wheel, on the farmer's yard */}
        <div className="pointer-events-none absolute -translate-x-1/2 text-center" style={{ left: `${hubText.left}%`, top: `${hubText.top}%` }}>
          <p className={`whitespace-nowrap font-bold leading-tight text-ink [text-shadow:0_0_6px_#F3EFE0,0_0_3px_#F3EFE0] ${compact ? 'text-[0.56rem]' : 'text-[clamp(0.66rem,0.8vw,0.8rem)]'}`}>
            The farmer, at the centre
          </p>
          {!compact && <p className="whitespace-nowrap text-[clamp(0.58rem,0.66vw,0.68rem)] font-semibold leading-tight text-field [text-shadow:0_0_6px_#F3EFE0]">Every service connects to them</p>}
        </div>
      </div>

      {dive && <FlowDive station={dive.s} from={dive.from} dark={dark} onExit={close} onSeason={onPick ? () => onPick(dive.s.scene) : undefined} />}
    </div>
  );
}
