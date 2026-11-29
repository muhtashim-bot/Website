'use client';

/*
 * "Loop" version of the homepage opener. iFarmer's eight services stand at the corners of an
 * octagon of glass pipes on flat, still farmland, seen from above at a slant so every pipe runs
 * dead straight. Value (seed, cash, produce) flows round the octagon and along spokes into the
 * centre, where a ring of services revolves round the farmer and taka rises from him.
 *
 * Each station is labelled; hovering lights it, and clicking one zooms into it and brings up that
 * service's phone carousel on the left (FlowDive), scrolled step by step.
 *
 * The scene is one still SVG; everything that moves is SMIL, so it pauses as one: off screen, while
 * a station is open, and from the start for people who prefer reduced motion.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Cyl, LEAF, LIME, GREEN, PH, RING, bob, r1, sector, spin, stations, type O, type Station } from './flow/parts';
import { FlowDive } from './flow/FlowDive';

/* ---------- the flat view ---------- */

// the ground is seen from above at the same slant as the round platforms: a circle of radius r on
// the ground draws as an ellipse 1.22 r wide and 0.71 r tall, so the platforms sit flush on it
const SX = 1.2247;
const SY = 0.7071;
const scr = (x: number, y: number, z = 0): [number, number] => [r1(x * SX), r1(y * SY - z)];

const R = 252; // the octagon's radius, on the ground
const PLAT = 42; // station platform radius
const G = 450; // how far the drawn farmland reaches
const HUB = 98; // the hub's base radius
const RING_IN = 64;
const RING_OUT = 92;
const HUB_TOP = 10;

// stations sit at the octagon's corners, its top and bottom edges level, in the order of a season
const ORDER = ['finance', 'inputs', 'advice', 'insurance', 'market', 'center', 'paid', 'next'];
type Seat = { s: Station; x: number; y: number; sx: number; sy: number; below: boolean };
const seats: Seat[] = ORDER.map((id, k) => {
  const s = stations.find((t) => t.id === id)!;
  const a = ((-112.5 + 45 * k) * Math.PI) / 180;
  const x = R * Math.cos(a);
  const y = R * Math.sin(a);
  const [sx, sy] = scr(x, y);
  return { s, x, y, sx, sy, below: sy > 0 };
});

const LABEL_H = 36;
const VB = { x: -358, y: -292, w: 716, h: 540 };
const pct = (sx: number, sy: number) => ({ left: ((sx - VB.x) / VB.w) * 100, top: ((sy - VB.y) / VB.h) * 100 });

/* ---------- pipes ---------- */

const corners = seats.map((t) => [t.sx, t.sy] as [number, number]);
const LOOP = `M ${corners.map((p) => p.join(' ')).join(' L ')} Z`;
// spokes run from each station to the edge of the hub
const SPOKES = seats.map((t) => {
  const l = Math.hypot(t.x, t.y);
  const [ex, ey] = scr((t.x / l) * (HUB - 6), (t.y / l) * (HUB - 6));
  return `M ${t.sx} ${t.sy} L ${ex} ${ey}`;
});
// collars where the glass is joined, halfway along every pipe
const COLLARS = [
  ...corners.map((p, i) => [p, corners[(i + 1) % corners.length]] as const),
  ...seats.map((t) => {
    const l = Math.hypot(t.x, t.y);
    return [[t.sx, t.sy] as [number, number], scr((t.x / l) * HUB, (t.y / l) * HUB)] as const;
  }),
].map(([a, b], i) => {
  const t = i < corners.length ? 0.5 : 0.42;
  const mx = a[0] + (b[0] - a[0]) * t;
  const my = a[1] + (b[1] - a[1]) * t;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = ((b[0] - a[0]) / l) * 4.5;
  const uy = ((b[1] - a[1]) / l) * 4.5;
  return `M ${r1(mx - ux)} ${r1(my - uy)} L ${r1(mx + ux)} ${r1(my + uy)}`;
});
const BALLS = ['#B8E655', '#6FAE2E', '#F2C14E', '#B8E655', '#6FAE2E', '#F2C14E', '#B8E655', '#6FAE2E', '#F2C14E', '#B8E655', '#6FAE2E', '#F2C14E', '#B8E655', '#6FAE2E', '#F2C14E', '#B8E655'];
const LOOP_DUR = 22;

/* ---------- flat farmland, drawn on the ground plane ---------- */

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
const FIELDS = (() => {
  const rand = rng(2026112913);
  const cell = 74;
  const fills = ['#DCEFC2', '#D2E9B3', '#E3F2CE', '#CBE5A8', '#D8ECBB', '#EEF0CF', '#E4EDC8'];
  const out: { x: number; y: number; w: number; h: number; fill: string; rows: boolean }[] = [];
  for (let gx = -6; gx < 6; gx++) {
    for (let gy = -6; gy < 6; gy++) {
      const x = gx * cell;
      const y = gy * cell;
      const cx = x + cell / 2;
      const cy = y + cell / 2;
      if (Math.hypot(cx, cy) > G - 20) continue;
      out.push({ x: x + 3, y: y + 3, w: cell - 6, h: cell - 6, fill: fills[Math.floor(rand() * fills.length)], rows: rand() < 0.4 });
    }
  }
  return out;
})();

function Ground() {
  return (
    <g>
      <g transform={`scale(${SX} ${SY})`}>
        <circle r={G} fill="#E9F3D9" />
        {FIELDS.map((f, i) => (
          <rect key={i} x={f.x} y={f.y} width={f.w} height={f.h} rx="6" fill={f.fill} />
        ))}
        <g opacity="0.28">{FIELDS.map((f, i) => (f.rows ? <rect key={i} x={f.x} y={f.y} width={f.w} height={f.h} rx="6" fill="url(#lp-rows)" /> : null))}</g>
        {/* the yard the farmer stands in */}
        <circle r={HUB + 34} fill="#F3EFE0" />
        {/* the octagon's bed, so its shape reads even where the fields are busy */}
        <path d={`M ${seats.map((t) => `${r1(t.x)} ${r1(t.y)}`).join(' L ')} Z`} fill="none" stroke="#F1EEDC" strokeWidth="30" strokeLinejoin="round" />
      </g>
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
      <g transform="scale(1.22)">
      {/* a farmer in a bamboo hat, with a gamchha round his neck */}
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
  const o: O = { x: 0, y: 0, z: 0 };
  const layers = Math.max(...RING.map((s) => s.h));
  return (
    <g>
      <ellipse cx="0" cy={-HUB_TOP / 2} rx={HUB * SX * 1.4} ry={HUB * SY * 1.4} fill="url(#lp-glow)" style={{ opacity: on ? 0.85 : 0, transition: 'opacity .4s' }} />
      <Cyl o={o} x={0} y={0} z={0} r={HUB} h={HUB_TOP} top="#FFFFFF" side="url(#lp-plat)" rim="#E3EADF" />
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
              <text y="4.3" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#9A6B0C">৳</text>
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
        <pattern id="lp-rows" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="4" fill="#7FAF45" />
        </pattern>
      </defs>
    </svg>,
    document.body,
  );
}

/* ---------- the scene ---------- */

export function ServiceFlow({ onPick, dark = false, compact = false }: { onPick?: (scene: string) => void; dark?: boolean; compact?: boolean }) {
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

  // when nobody is pointing, a light travels round the octagon from station to station
  useEffect(() => {
    if (hot || dive || !seen || still.current) return;
    const id = window.setInterval(() => setTour((t) => (t + 1) % seats.length), 2800);
    return () => window.clearInterval(id);
  }, [hot, dive, seen]);

  const open = useCallback((t: Seat) => {
    const at = pct(t.sx, t.sy - PH - t.s.tall / 2);
    const r = root.current?.getBoundingClientRect();
    const from = r ? { x: r.left + (at.left / 100) * r.width, y: r.top + (at.top / 100) * r.height } : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    setHot(null);
    document.documentElement.classList.add('flow-diving');
    setDive({ s: t.s, from, at });
  }, []);
  const close = useCallback(() => {
    document.documentElement.classList.remove('flow-diving');
    setDive(null);
  }, []);
  useEffect(() => () => document.documentElement.classList.remove('flow-diving'), []);

  const activeId = hot ?? seats[tour].s.id;
  // back to front, the hub between the upper and lower stations
  const bySy = (a: Seat, b: Seat) => a.sy - b.sy;
  const order: (Seat | 'hub')[] = [...seats.filter((t) => t.sy < 0).sort(bySy), 'hub', ...seats.filter((t) => t.sy >= 0).sort(bySy)];
  const hubText = pct(0, HUB * SY + 2);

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
          className="absolute inset-0 h-full w-full overflow-visible [mask-image:radial-gradient(ellipse_52%_50%_at_50%_53%,#000_60%,transparent_100%)]"
          role="group"
          aria-label="iFarmer's services, connected around the farmer"
        >
          <Ground />

          {/* the glass pipes */}
          <g fill="none" strokeLinejoin="round" strokeLinecap="round">
            <path d={LOOP} stroke="rgba(2,43,54,0.09)" strokeWidth="22" transform="translate(2 4)" />
            {SPOKES.map((d, i) => (
              <path key={i} d={d} stroke="rgba(2,43,54,0.07)" strokeWidth="14" transform="translate(2 4)" />
            ))}
            <path d={LOOP} stroke="#A9BEA3" strokeWidth="16" />
            {SPOKES.map((d, i) => (
              <path key={i} d={d} stroke="#B7C9B1" strokeWidth="10" />
            ))}
            <path d={LOOP} stroke="#F1F6EE" strokeWidth="13" />
            {SPOKES.map((d, i) => (
              <path key={i} d={d} stroke="#F3F7F0" strokeWidth="7.5" />
            ))}
          </g>
          {/* value flowing round the octagon, and along every spoke to the farmer */}
          <g>
            {BALLS.map((c, i) => (
              <circle key={i} r="5" fill={c} stroke="rgba(2,43,54,0.28)" strokeWidth="0.9">
                <animateMotion dur={`${LOOP_DUR}s`} begin={`${-(i * LOOP_DUR) / BALLS.length}s`} repeatCount="indefinite" path={LOOP} />
              </circle>
            ))}
            {SPOKES.map((d, i) => (
              <circle key={i} r="3.6" fill={i % 2 ? '#F2C14E' : '#B8E655'} stroke="rgba(2,43,54,0.25)" strokeWidth="0.8">
                <animateMotion dur="3.4s" begin={`${-(i * 3.4) / SPOKES.length}s`} repeatCount="indefinite" path={d} />
              </circle>
            ))}
          </g>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={LOOP} stroke="#FFFFFF" strokeWidth="2" transform="translate(0 -3.6)" opacity="0.9" />
            {COLLARS.map((d, i) => (
              <g key={i}>
                <path d={d} stroke="#A9BEA3" strokeWidth={i < corners.length ? 19 : 13} strokeLinecap="butt" />
                <path d={d} stroke="#F7FAF5" strokeWidth={i < corners.length ? 16.5 : 10.5} strokeLinecap="butt" />
              </g>
            ))}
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
                  aria-label="The farmer, at the centre: every service, from financing to payout, flows to and from the farmer"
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
                <ellipse cx="4" cy="6" rx={PLAT * SX * 1.25} ry={PLAT * SY * 1.3} fill="url(#lp-shade)" />
                <ellipse cx="0" cy={-PH / 2} rx={PLAT * SX * 1.65} ry={PLAT * SY * 1.7} fill="url(#lp-glow)" style={{ opacity: on ? 0.85 : 0, transition: 'opacity .45s' }} />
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

        {/* each station's name, above it on the upper half and below it on the lower half */}
        {seats.map((t) => {
          const on = activeId === t.s.id;
          const p = pct(t.sx, t.below ? t.sy + PLAT * SY + 8 : t.sy - PH - t.s.tall - 8);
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
              style={{ left: `${p.left}%`, top: `${p.top}%`, transform: t.below ? 'translate(-50%, 0)' : 'translate(-50%, -100%)' }}
            >
              <span className={`block font-bold leading-tight text-field ${compact ? 'text-[0.56rem]' : 'text-[clamp(0.68rem,0.82vw,0.82rem)]'}`}>{t.s.label}</span>
              {!compact && <span className="block text-[clamp(0.58rem,0.66vw,0.68rem)] font-semibold leading-tight text-ink-mute">{t.s.via}</span>}
            </button>
          );
        })}

        {/* a line under the wheel, on the farmer's yard */}
        <div className="pointer-events-none absolute -translate-x-1/2 text-center" style={{ left: `${hubText.left}%`, top: `${hubText.top}%` }}>
          <p className={`whitespace-nowrap font-bold leading-tight text-ink [text-shadow:0_0_6px_#F3EFE0,0_0_3px_#F3EFE0] ${compact ? 'text-[0.56rem]' : 'text-[clamp(0.66rem,0.8vw,0.8rem)]'}`}>The farmer, at the centre</p>
          {!compact && <p className="whitespace-nowrap text-[clamp(0.58rem,0.66vw,0.68rem)] font-semibold leading-tight text-field [text-shadow:0_0_6px_#F3EFE0]">Every service connects to them</p>}
        </div>
      </div>

      {dive && <FlowDive station={dive.s} from={dive.from} dark={dark} onExit={close} onSeason={onPick ? () => onPick(dive.s.scene) : undefined} />}
    </div>
  );
}

export { LEAF as _LEAF, bob as _bob };
