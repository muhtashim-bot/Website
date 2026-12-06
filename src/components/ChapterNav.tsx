"use client";

/*
 * The season story's chapter points on wide screens, in five styles to choose between. In every
 * style the chapter in focus sits on one line, `focus`, which the parent sets to the line of the
 * chapter's title beside it, so the two read across as one row.
 *
 *  drum     the names on a drum that turns a notch with each chapter, the way the map turns; the
 *           one in focus shows its icon, the rest fade with distance
 *  list     the seven names as a plain list that slides; the one in focus grows and shows its icon
 *  ticker   only the one before, the one in focus and the one after, rolling up like a counter
 *  track    a hairline with a tick for each chapter; only the one in focus is named
 *  numbers  a column of chapter numbers; the one in focus opens out into its name
 *  stack    the chapters as a deck of cards: the one in focus on top, the ones before and after
 *           peeking out above and below it
 *  marker   a quiet list; the one in focus is swept with a lime highlighter
 *  ring     a ring round the chapter's icon that fills as the season goes, with its name beside
 *  solo     only the chapter in focus, sliding up as the next arrives, over a bar of seven parts
 *  ruler    a ruler of ticks sliding past a fixed pointer, a chapter at every long tick
 *  outline  the names in large outlined type; the one in focus filled in
 *  bar      the journey bar from the first story, stood upright: all seven stops on a line, each
 *           with its icon, name and stage, the line filling green as the season goes; it sits on
 *           a soft fade at the left edge, and its first stop is on the title's line
 *
 * Each style fills a box the full height of the stage; the parent places and fades it.
 */
import type { CSSProperties } from "react";

export type NavStyle =
  | "drum"
  | "list"
  | "ticker"
  | "track"
  | "numbers"
  | "stack"
  | "marker"
  | "ring"
  | "solo"
  | "ruler"
  | "outline"
  | "bar";
export const NAV_STYLES: NavStyle[] = [
  "drum",
  "list",
  "ticker",
  "track",
  "numbers",
  "stack",
  "marker",
  "ring",
  "solo",
  "ruler",
  "outline",
  "bar",
];

export type NavItem = {
  station: string;
  short: string;
  stage: string;
  word: string;
  title: string;
  app: string;
  icon: string;
};

type Props = {
  variant: NavStyle;
  items: NavItem[];
  k: number; // the chapter in focus
  live: boolean; // the story is showing
  h: number; // the stage's height
  focus: number; // the line the chapter in focus sits on
  goTo: (j: number) => void;
};

const EASE = "cubic-bezier(.45,0,.2,1)";
const SOFT = "cubic-bezier(.2,.7,.2,1)";
const INK = "#022B36";
const FIELD = "#038F2F";
const LIME = "#DDFF80";
const MUTED = "#7E978C";
const LINE = "#E2EADB";

function Icon({ d, size = 18 }: { d: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

/* the icon of the chapter in focus, in its lime disc */
function Badge({
  d,
  on,
  size = 44,
}: {
  d: string;
  on: boolean;
  size?: number;
}) {
  return (
    <span
      className="absolute left-0 flex items-center justify-center rounded-full"
      style={{
        top: -size / 2,
        width: size,
        height: size,
        background: LIME,
        color: "#03702A",
        opacity: on ? 1 : 0,
        transform: `scale(${on ? 1 : 0.6})`,
        transition: `opacity .6s ease ${on ? ".3s" : "0s"}, transform .7s ${SOFT} ${on ? ".3s" : "0s"}`,
      }}
    >
      <Icon d={d} size={size * 0.48} />
    </span>
  );
}

// a top and bottom fade for a column whose focus line sits at `focus`
const edges = (focus: number, h: number, above = 150) => {
  const a = Math.max(0, focus - above);
  const m = `linear-gradient(180deg, transparent ${a}px, #000 ${a + 70}px, #000 ${h - 190}px, transparent ${h - 40}px)`;
  return { WebkitMaskImage: m, maskImage: m } as CSSProperties;
};

const label = (c: NavItem) => `Chapter ${c.word}: ${c.title}`;

export function ChapterNav(props: Props) {
  const { variant } = props;
  if (variant === "list") return <List {...props} />;
  if (variant === "ticker") return <Ticker {...props} />;
  if (variant === "track") return <Track {...props} />;
  if (variant === "numbers") return <Numbers {...props} />;
  if (variant === "stack") return <Stack {...props} />;
  if (variant === "marker") return <Marker {...props} />;
  if (variant === "ring") return <Ring {...props} />;
  if (variant === "solo") return <Solo {...props} />;
  if (variant === "ruler") return <Ruler {...props} />;
  if (variant === "outline") return <Outline {...props} />;
  if (variant === "bar") return <Bar {...props} />;
  return <Drum {...props} />;
}

/* the drum: the names sit round a drum that turns a notch with every chapter, as the map does */
function Drum({ items, k, live, h, focus, goTo }: Props) {
  const ANG = 24;
  const R = 250;
  return (
    <div
      className="absolute inset-0"
      style={{
        perspective: 900,
        perspectiveOrigin: `30% ${focus}px`,
        ...edges(focus, h, 140),
      }}
    >
      <div
        className="absolute left-0 w-full"
        style={{
          top: focus,
          height: 0,
          transformStyle: "preserve-3d",
          transform: `translateZ(${-R}px) rotateX(${k * ANG}deg)`,
          transition: `transform 1.3s ${EASE}`,
        }}
      >
        {items.map((c, j) => {
          const d = Math.abs(j - k);
          const now = d === 0;
          return (
            <button
              key={c.station}
              type="button"
              onClick={() => goTo(j)}
              aria-current={now && live ? "step" : undefined}
              aria-label={label(c)}
              tabIndex={d > 2 ? -1 : 0}
              className="absolute left-0 h-[60px] w-[250px] text-left"
              style={{
                top: -30,
                transform: `rotateX(${-j * ANG}deg) translateZ(${R}px)`,
                backfaceVisibility: "hidden",
                opacity: [1, 0.45, 0.22, 0.1][d] ?? 0,
                transition: "opacity .9s ease",
              }}
            >
              <span className="absolute left-0 top-[30px]">
                <Badge d={c.icon} on={now} />
              </span>
              <span
                className="absolute left-0 top-0 flex h-[60px] items-center whitespace-nowrap text-[30px] font-bold leading-none"
                style={{
                  color: now ? INK : "#4B6A60",
                  transform: `translateX(${now ? 58 : 0}px)`,
                  transition: `transform .8s ${SOFT}, color .6s ease`,
                }}
              >
                {c.short}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* the list: every name, small and quiet; the list slides so the one in focus is on the line */
function List({ items, k, live, h, focus, goTo }: Props) {
  const GAP = 48;
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={edges(focus, h, 150)}
    >
      <ol
        className="absolute left-0 w-full"
        style={{
          top: focus,
          transform: `translateY(${-k * GAP}px)`,
          transition: `transform 1s ${EASE}`,
        }}
      >
        {items.map((c, j) => {
          const d = Math.abs(j - k);
          const now = d === 0;
          return (
            <li
              key={c.station}
              className="absolute left-0 w-full"
              style={{ top: j * GAP }}
            >
              <button
                type="button"
                onClick={() => goTo(j)}
                aria-current={now && live ? "step" : undefined}
                aria-label={label(c)}
                className="absolute left-0 h-11 w-[250px] -translate-y-1/2 text-left"
                style={{
                  opacity: [1, 0.75, 0.5, 0.32, 0.2][d] ?? 0.14,
                  transition: "opacity .8s ease",
                }}
              >
                <span className="absolute left-0 top-1/2">
                  <Badge d={c.icon} on={now} size={38} />
                </span>
                <span
                  className="absolute left-0 top-1/2 origin-left whitespace-nowrap text-[28px] font-bold leading-none"
                  style={{
                    color: now ? INK : MUTED,
                    transform: `translate(${now ? 52 : 0}px, -50%) scale(${now ? 1 : 0.62})`,
                    transition: `transform .8s ${SOFT}, color .6s ease`,
                  }}
                >
                  {c.short}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* the ticker: the chapter before, the one in focus and the one after, rolling up as it moves on */
function Ticker({ items, k, live, focus, goTo }: Props) {
  const STEP = 62;
  return (
    <div className="absolute inset-0">
      {items.map((c, j) => {
        const d = j - k;
        const now = d === 0;
        const seen = Math.abs(d) <= 1;
        return (
          <button
            key={c.station}
            type="button"
            onClick={() => goTo(j)}
            aria-current={now && live ? "step" : undefined}
            aria-label={label(c)}
            tabIndex={seen ? 0 : -1}
            className="absolute left-0 h-12 w-[250px] text-left"
            style={{
              top: focus - 24,
              transform: `translateY(${Math.max(-2, Math.min(2, d)) * STEP}px)`,
              opacity: now ? 1 : seen ? 0.5 : 0,
              pointerEvents: seen ? "auto" : "none",
              transition: `transform .9s ${EASE}, opacity .7s ease`,
            }}
          >
            <span className="absolute left-0 top-1/2">
              <Badge d={c.icon} on={now} />
            </span>
            <span
              className="absolute left-0 top-1/2 origin-left whitespace-nowrap text-[30px] font-bold leading-none"
              style={{
                color: now ? INK : MUTED,
                transform: `translate(${now ? 58 : 0}px, -50%) scale(${now ? 1 : 0.56})`,
                transition: `transform .9s ${SOFT}, color .6s ease`,
              }}
            >
              {c.short}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* the track: a hairline with a tick per chapter, sliding so the one in focus is on the line;
   only that one is named, the others name themselves on hover */
function Track({ items, k, live, h, focus, goTo }: Props) {
  const GAP = 56;
  const N = items.length;
  const X = 7; // the line
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={edges(focus, h, 150)}
    >
      <div
        className="absolute left-0 w-full"
        style={{
          top: focus,
          transform: `translateY(${-k * GAP}px)`,
          transition: `transform 1s ${EASE}`,
        }}
      >
        <div
          className="absolute w-[2px]"
          style={{
            left: X - 1,
            top: 0,
            height: (N - 1) * GAP,
            background: LINE,
          }}
        />
        <div
          className="absolute w-[2px]"
          style={{
            left: X - 1,
            top: 0,
            height: k * GAP,
            background: FIELD,
            transition: `height 1s ${EASE}`,
          }}
        />
        <ol>
          {items.map((c, j) => {
            const now = j === k;
            const done = j < k;
            return (
              <li
                key={c.station}
                className="group absolute left-0"
                style={{ top: j * GAP }}
              >
                <button
                  type="button"
                  onClick={() => goTo(j)}
                  aria-current={now && live ? "step" : undefined}
                  aria-label={label(c)}
                  className="absolute left-0 top-[-20px] flex h-10 items-center text-left"
                >
                  <span className="flex w-[14px] flex-none justify-center">
                    <span
                      className="block rounded-full"
                      style={{
                        width: now ? 14 : 8,
                        height: now ? 14 : 8,
                        background: now ? LIME : done ? FIELD : "#FFFFFF",
                        border: `2px solid ${now || done ? FIELD : "#CBD9C3"}`,
                        transition: `all .6s ${SOFT}`,
                      }}
                    />
                  </span>
                  <span
                    className={`ml-4 whitespace-nowrap font-bold leading-none ${now ? "" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"}`}
                    style={{
                      fontSize: now ? 30 : 15,
                      color: now ? INK : MUTED,
                      transition: "opacity .4s ease, color .6s ease",
                    }}
                  >
                    {c.short}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/* the numbers: one for each chapter, small and quiet; the one in focus opens into its name */
function Numbers({ items, k, live, h, focus, goTo }: Props) {
  const GAP = 44;
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={edges(focus, h, 150)}
    >
      <ol
        className="absolute left-0 w-full"
        style={{
          top: focus,
          transform: `translateY(${-k * GAP}px)`,
          transition: `transform 1s ${EASE}`,
        }}
      >
        {items.map((c, j) => {
          const d = Math.abs(j - k);
          const now = d === 0;
          return (
            <li
              key={c.station}
              className="absolute left-0 w-full"
              style={{ top: j * GAP }}
            >
              <button
                type="button"
                onClick={() => goTo(j)}
                aria-current={now && live ? "step" : undefined}
                aria-label={label(c)}
                className="absolute left-0 flex h-11 -translate-y-1/2 items-center gap-4 text-left"
                style={{
                  opacity: now ? 1 : ([1, 0.7, 0.45, 0.3][d] ?? 0.2),
                  transition: "opacity .8s ease",
                }}
              >
                <span
                  className="w-[30px] font-bold tabular-nums leading-none"
                  style={{
                    fontSize: now ? 18 : 15,
                    color: now ? FIELD : MUTED,
                    transition: "color .6s ease",
                  }}
                >
                  {String(j + 1).padStart(2, "0")}
                </span>
                <span
                  className="whitespace-nowrap text-[30px] font-bold leading-none text-ink"
                  style={{
                    opacity: now ? 1 : 0,
                    transform: `translateX(${now ? 0 : -10}px)`,
                    transition: `opacity .6s ease ${now ? ".25s" : "0s"}, transform .8s ${SOFT}`,
                  }}
                >
                  {c.short}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* the stack: a deck of cards; the chapter in focus on top, the ones either side tucked under it */
function Stack({ items, k, live, focus, goTo }: Props) {
  const PEEK = 13;
  return (
    <div className="absolute inset-0">
      {items.map((c, j) => {
        const d = j - k;
        const a = Math.abs(d);
        const now = a === 0;
        const seen = a <= 2;
        return (
          <button
            key={c.station}
            type="button"
            onClick={() => goTo(j)}
            aria-current={now && live ? "step" : undefined}
            aria-label={label(c)}
            tabIndex={a <= 1 ? 0 : -1}
            className="absolute left-0 flex h-[60px] w-[236px] items-center gap-3.5 rounded-2xl border bg-white px-3 text-left"
            style={{
              top: focus - 30,
              zIndex: 10 - a,
              borderColor: now ? "#CFE6B0" : "#E3EADC",
              boxShadow: now
                ? "0 16px 30px -20px rgba(2,43,54,0.45)"
                : "0 6px 14px -12px rgba(2,43,54,0.3)",
              transform: `translateY(${Math.max(-3, Math.min(3, d)) * PEEK}px) scale(${1 - Math.min(a, 3) * 0.07})`,
              opacity: seen ? 1 : 0,
              pointerEvents: a <= 1 ? "auto" : "none",
              transition: `transform .8s ${EASE}, opacity .6s ease, box-shadow .6s ease`,
            }}
          >
            <span
              className="flex h-9 w-9 flex-none items-center justify-center rounded-full"
              style={{
                background: LIME,
                color: "#03702A",
                opacity: now ? 1 : 0,
                transition: "opacity .4s ease",
              }}
            >
              <Icon d={c.icon} size={18} />
            </span>
            <span
              className="whitespace-nowrap text-[24px] font-bold leading-none text-ink"
              style={{
                opacity: now ? 1 : 0,
                transition: `opacity .4s ease ${now ? ".25s" : "0s"}`,
              }}
            >
              {c.short}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* the marker: a quiet list that slides; the chapter in focus is swept with a lime highlighter */
function Marker({ items, k, live, h, focus, goTo }: Props) {
  const GAP = 46;
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={edges(focus, h, 150)}
    >
      <ol
        className="absolute left-0 w-full"
        style={{
          top: focus,
          transform: `translateY(${-k * GAP}px)`,
          transition: `transform 1s ${EASE}`,
        }}
      >
        {items.map((c, j) => {
          const d = Math.abs(j - k);
          const now = d === 0;
          return (
            <li
              key={c.station}
              className="absolute left-0 w-full"
              style={{ top: j * GAP }}
            >
              <button
                type="button"
                onClick={() => goTo(j)}
                aria-current={now && live ? "step" : undefined}
                aria-label={label(c)}
                className="absolute left-2 -translate-y-1/2 text-left"
                style={{
                  opacity: now ? 1 : ([1, 0.7, 0.45, 0.3][d] ?? 0.2),
                  transition: "opacity .8s ease",
                }}
              >
                <span
                  aria-hidden
                  className="absolute -inset-x-2 inset-y-0.5 origin-left rounded-md"
                  style={{
                    background: LIME,
                    transform: `scaleX(${now ? 1 : 0})`,
                    transition: `transform .6s ${SOFT} ${now ? ".35s" : "0s"}`,
                  }}
                />
                <span
                  className="relative block whitespace-nowrap text-[26px] font-bold leading-[44px]"
                  style={{
                    color: now ? INK : MUTED,
                    transition: "color .6s ease",
                  }}
                >
                  {c.short}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* the ring: round the chapter's icon a ring fills as the season goes; the name sits beside it,
   and seven small dots under the name jump between chapters */
function Ring({ items, k, live, focus, goTo }: Props) {
  const N = items.length;
  const S = 58;
  const r = 26;
  const C = 2 * Math.PI * r;
  return (
    <div className="absolute inset-0">
      <div
        className="absolute left-0"
        style={{ top: focus - S / 2, width: S, height: S }}
        aria-hidden
      >
        <svg
          width={S}
          height={S}
          viewBox={`0 0 ${S} ${S}`}
          className="absolute inset-0 -rotate-90"
        >
          <circle
            cx={S / 2}
            cy={S / 2}
            r={r}
            fill="none"
            stroke={LINE}
            strokeWidth="3"
          />
          <circle
            cx={S / 2}
            cy={S / 2}
            r={r}
            fill="none"
            stroke={FIELD}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - (k + 1) / N)}
            style={{ transition: `stroke-dashoffset 1s ${EASE}` }}
          />
        </svg>
        {items.map((c, j) => (
          <span
            key={c.station}
            className="absolute inset-[9px] flex items-center justify-center rounded-full"
            style={{
              background: LIME,
              color: "#03702A",
              opacity: j === k ? 1 : 0,
              transition: "opacity .5s ease",
            }}
          >
            <Icon d={c.icon} size={19} />
          </span>
        ))}
      </div>
      <div
        className="absolute"
        style={{ left: S + 16, top: focus - 22, width: 190, height: 44 }}
      >
        {items.map((c, j) => (
          <span
            key={c.station}
            className="absolute left-0 top-0 flex h-11 items-center whitespace-nowrap text-[30px] font-bold leading-none text-ink"
            style={{
              opacity: j === k ? 1 : 0,
              transform: `translateY(${j === k ? 0 : j < k ? -12 : 12}px)`,
              transition: `opacity .5s ease ${j === k ? ".25s" : "0s"}, transform .8s ${SOFT}`,
            }}
          >
            {c.short}
          </span>
        ))}
      </div>
      <ol
        className="absolute flex gap-1"
        style={{ left: S + 10, top: focus + 26 }}
      >
        {items.map((c, j) => (
          <li key={c.station}>
            <button
              type="button"
              onClick={() => goTo(j)}
              aria-current={j === k && live ? "step" : undefined}
              aria-label={label(c)}
              title={c.short}
              className="flex h-5 w-5 items-center justify-center"
            >
              <span
                className="block rounded-full"
                style={{
                  width: j === k ? 8 : 6,
                  height: j === k ? 8 : 6,
                  background: j <= k ? FIELD : "#D6E2CF",
                  transition: "all .5s ease",
                }}
              />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* the solo: only the chapter in focus, sliding up and away as the next comes in from below,
   over a bar of seven parts that fills as the season goes */
function Solo({ items, k, live, focus, goTo }: Props) {
  return (
    <div className="absolute inset-0">
      <div
        className="absolute left-0 w-[250px] overflow-hidden"
        style={{ top: focus - 30, height: 60 }}
      >
        {items.map((c, j) => {
          const d = j - k;
          return (
            <div
              key={c.station}
              aria-hidden={d !== 0}
              className="absolute left-0 top-0 flex h-[60px] items-center gap-3.5"
              style={{
                transform: `translateY(${d === 0 ? 0 : d < 0 ? -60 : 60}px)`,
                opacity: d === 0 ? 1 : 0,
                transition: `transform .8s ${EASE}, opacity .6s ease`,
              }}
            >
              <span
                className="flex h-11 w-11 flex-none items-center justify-center rounded-full"
                style={{ background: LIME, color: "#03702A" }}
              >
                <Icon d={c.icon} size={21} />
              </span>
              <span className="whitespace-nowrap text-[30px] font-bold leading-none text-ink">
                {c.short}
              </span>
            </div>
          );
        })}
      </div>
      <ol className="absolute flex gap-1" style={{ left: 0, top: focus + 36 }}>
        {items.map((c, j) => (
          <li key={c.station}>
            <button
              type="button"
              onClick={() => goTo(j)}
              aria-current={j === k && live ? "step" : undefined}
              aria-label={label(c)}
              title={c.short}
              className="flex h-4 w-[28px] items-center"
            >
              <span
                className="block h-[4px] w-full rounded-full"
                style={{
                  background: j < k ? FIELD : j === k ? "#9BDD2E" : "#DDE6D6",
                  transition: "background .6s ease",
                }}
              />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* the ruler: ticks slide past a fixed pointer, a chapter at every long tick; the chapter at the
   pointer is named large, the others small beside their ticks */
function Ruler({ items, k, live, h, focus, goTo }: Props) {
  const N = items.length;
  const GAP = 72; // between chapters
  const SUB = 8; // short ticks per chapter
  const ticks = [];
  for (let i = -SUB * 2; i <= (N - 1) * SUB + SUB * 2; i++) ticks.push(i);
  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-0 overflow-hidden"
        style={edges(focus, h, 150)}
      >
        <div
          className="absolute left-0 w-full"
          style={{
            top: focus,
            transform: `translateY(${-k * GAP}px)`,
            transition: `transform 1.1s ${EASE}`,
          }}
        >
          {ticks.map((i) => {
            const major = i % SUB === 0 && i >= 0 && i / SUB < N;
            return (
              <span
                key={i}
                aria-hidden
                className="absolute left-0 block"
                style={{
                  top: (i * GAP) / SUB - (major ? 1 : 0.5),
                  width: major ? 18 : 8,
                  height: major ? 2 : 1,
                  background: major ? "#9FB3A6" : "#D6E2CF",
                }}
              />
            );
          })}
          {items.map((c, j) => (
            <button
              key={c.station}
              type="button"
              onClick={() => goTo(j)}
              aria-current={j === k && live ? "step" : undefined}
              aria-label={label(c)}
              className="absolute left-[30px] flex h-8 -translate-y-1/2 items-center whitespace-nowrap text-[14px] font-semibold"
              style={{
                top: j * GAP,
                color: MUTED,
                opacity: j === k ? 0 : 1,
                transition: "opacity .5s ease",
              }}
            >
              {c.short}
            </button>
          ))}
        </div>
      </div>
      {/* the pointer, and the chapter at it */}
      <span
        aria-hidden
        className="absolute left-0 block h-[3px] w-[24px] rounded-full"
        style={{ top: focus - 1.5, background: FIELD }}
      />
      <div
        aria-hidden
        className="absolute"
        style={{ left: 30, top: focus - 22, height: 44, width: 220 }}
      >
        {items.map((c, j) => (
          <span
            key={c.station}
            className="absolute left-0 top-0 flex h-11 items-center whitespace-nowrap text-[30px] font-bold leading-none text-ink"
            style={{
              opacity: j === k ? 1 : 0,
              transition: `opacity .5s ease ${j === k ? ".45s" : "0s"}`,
            }}
          >
            {c.short}
          </span>
        ))}
      </div>
    </div>
  );
}

/* the outline: every name in large outlined type, sliding; the one in focus filled in */
function Outline({ items, k, live, h, focus, goTo }: Props) {
  const GAP = 50;
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={edges(focus, h, 150)}
    >
      <ol
        className="absolute left-0 w-full"
        style={{
          top: focus,
          transform: `translateY(${-k * GAP}px)`,
          transition: `transform 1s ${EASE}`,
        }}
      >
        {items.map((c, j) => {
          const d = Math.abs(j - k);
          const now = d === 0;
          return (
            <li
              key={c.station}
              className="absolute left-0 w-full"
              style={{ top: j * GAP }}
            >
              <button
                type="button"
                onClick={() => goTo(j)}
                aria-current={now && live ? "step" : undefined}
                aria-label={label(c)}
                className="absolute left-0 -translate-y-1/2 whitespace-nowrap text-left text-[32px] font-bold leading-[48px]"
                style={{
                  color: now ? INK : "transparent",
                  WebkitTextStroke: now ? "0px transparent" : "1px #9FB3A6",
                  opacity: now ? 1 : ([1, 0.8, 0.55, 0.35][d] ?? 0.25),
                  transition: "color .6s ease, opacity .8s ease",
                }}
              >
                {c.short}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* the bar: the first story's journey bar stood upright on the left, every stop in view */
function Bar({ items, k, live, h, focus, goTo }: Props) {
  const N = items.length;
  const D = 44; // a stop's disc
  const X = 30; // the line's centre
  const GAP = Math.min(92, (h - 120 - focus) / (N - 1));
  const y = (j: number) => focus + j * GAP;
  return (
    <div className="absolute inset-0">
      {/* a soft fade at the left edge, so the bar reads clearly over the map */}
      <div
        aria-hidden
        className="pointer-events-none absolute"
        style={{
          left: -260,
          top: 0,
          width: 560,
          height: h,
          background:
            "linear-gradient(90deg, rgba(255,253,245,0.96) 0%, rgba(255,253,245,0.9) 52%, rgba(255,253,245,0) 100%)",
        }}
      />
      <div
        className="absolute w-[3px] rounded"
        style={{
          left: X - 1.5,
          top: y(0),
          height: y(N - 1) - y(0),
          background: LINE,
        }}
      />
      <div
        className="absolute w-[3px] rounded"
        style={{
          left: X - 1.5,
          top: y(0),
          height: y(k) - y(0),
          background: FIELD,
          transition: `height 1.2s ${EASE}`,
        }}
      />
      <ol>
        {items.map((c, j) => {
          const now = j === k;
          const done = j < k;
          return (
            <li
              key={c.station}
              className="absolute left-0"
              style={{ top: y(j) - D / 2 }}
            >
              <button
                type="button"
                onClick={() => goTo(j)}
                aria-current={now && live ? "step" : undefined}
                aria-label={label(c)}
                className="flex items-center text-left"
                style={{ height: D }}
              >
                <span
                  className="flex flex-none justify-center"
                  style={{ width: X * 2 }}
                >
                  <span
                    className="flex items-center justify-center rounded-full border-2"
                    style={{
                      width: D,
                      height: D,
                      background: now ? LIME : done ? FIELD : "#FFFFFF",
                      borderColor: now || done ? FIELD : "#D6E2CF",
                      color: now ? "#03702A" : done ? "#FFFFFF" : "#8FA79A",
                      boxShadow: now
                        ? "0 0 0 7px rgba(221,255,128,0.45)"
                        : "none",
                      transform: `scale(${now ? 1 : 0.82})`,
                      transition:
                        "background .6s ease, border-color .6s ease, color .6s ease, box-shadow .6s ease, transform .6s ease",
                    }}
                  >
                    <Icon d={c.icon} size={20} />
                  </span>
                </span>
                <span className="ml-2 block whitespace-nowrap">
                  <span
                    className="block font-bold leading-tight"
                    style={{
                      fontSize: now ? 19 : 15,
                      color: now ? INK : done ? "#38574D" : "#6F877D",
                      transition: "color .6s ease, font-size .5s ease",
                    }}
                  >
                    {c.short}
                  </span>
                  <span className="mt-0.5 block text-[12.5px] font-semibold text-[#6F877D]">
                    {c.stage}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
