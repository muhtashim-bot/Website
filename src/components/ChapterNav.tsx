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
 *
 * Each style fills a box the full height of the stage; the parent places and fades it.
 */
import type { CSSProperties } from "react";

export type NavStyle = "drum" | "list" | "ticker" | "track" | "numbers";
export const NAV_STYLES: NavStyle[] = [
  "drum",
  "list",
  "ticker",
  "track",
  "numbers",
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
