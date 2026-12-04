"use client";

/*
 * The season story's chapter points on wide screens, in five styles to choose between:
 *
 *  column  the chapters in a column that slides so the current one sits in the middle
 *  rail    a rail of station icons; the current one grows and shows its name and app
 *  pipe    a pipe like the map's, filling down to the current station, with name-and-app pills
 *  drum    the chapter names on a drum that turns as the reader scrolls, like the map; the one
 *          in focus shows its icon, the others fade with distance
 *  count   a large rolling chapter number, its name, and seven short marks to jump between
 *  pipedrum the pipe wound round the drum: the stops and their name-and-app pills turn with it,
 *           the pipe filled up to the stop that faces the reader
 *
 * Each style fills a box the full height of the stage; the parent places and fades it.
 */
import type { CSSProperties } from "react";

export type NavStyle =
  "column" | "rail" | "pipe" | "drum" | "count" | "pipedrum";
export const NAV_STYLES: NavStyle[] = [
  "column",
  "rail",
  "pipe",
  "drum",
  "count",
  "pipedrum",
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
  k: number; // the current chapter
  live: boolean; // the story is showing
  h: number; // the stage's height
  goTo: (j: number) => void;
};

const EASE = "cubic-bezier(.45,0,.2,1)";
const SOFT = "cubic-bezier(.2,.7,.2,1)";
const INK = "#022B36";
const FIELD = "#038F2F";
const LIME = "#DDFF80";
const MUTED = "#8FA79A";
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

export function ChapterNav(props: Props) {
  const { variant } = props;
  if (variant === "rail") return <Rail {...props} />;
  if (variant === "pipe") return <Pipe {...props} />;
  if (variant === "drum") return <Drum {...props} />;
  if (variant === "count") return <Count {...props} />;
  if (variant === "pipedrum") return <PipeDrum {...props} />;
  return <Column {...props} />;
}

const label = (c: NavItem) => `Chapter ${c.word}: ${c.title}`;

/* the column: the current chapter held in the middle, the rest fading above and below */
function Column({ items, k, live, h, goTo }: Props) {
  const GAP = 92;
  const rowY = (j: number) => 40 + j * GAP;
  const N = items.length;
  const fadeMask =
    "linear-gradient(180deg, transparent 0%, #000 30%, #000 70%, transparent 100%)";
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ WebkitMaskImage: fadeMask, maskImage: fadeMask }}
    >
      <div
        className="absolute left-0 top-0 w-full"
        style={{
          transform: `translateY(${h / 2 - rowY(k)}px)`,
          transition: `transform 1s ${EASE}`,
        }}
      >
        <div
          className="absolute w-[2px]"
          style={{
            left: 15,
            top: rowY(0),
            height: rowY(N - 1) - rowY(0),
            background: LINE,
          }}
        />
        <div
          className="absolute w-[2px]"
          style={{
            left: 15,
            top: rowY(0),
            height: rowY(k) - rowY(0),
            background: FIELD,
            transition: `height 1s ${EASE}`,
          }}
        />
        <ol>
          {items.map((c, j) => {
            const now = j === k;
            const done = j < k;
            const d = Math.abs(j - k);
            return (
              <li key={c.station}>
                <button
                  type="button"
                  onClick={() => goTo(j)}
                  aria-current={now && live ? "step" : undefined}
                  aria-label={label(c)}
                  className="absolute left-0 flex h-16 w-full items-center gap-4 text-left"
                  style={{
                    top: rowY(j) - 32,
                    opacity: [1, 0.6, 0.34][d] ?? 0.14,
                    transition: "opacity .8s ease",
                  }}
                >
                  <span className="flex w-8 flex-none justify-center">
                    <span
                      className="block rounded-full border-2"
                      style={{
                        width: now ? 22 : 12,
                        height: now ? 22 : 12,
                        background: now ? LIME : done ? FIELD : "#FFFFFF",
                        borderColor: now || done ? FIELD : "#C9D8C2",
                        boxShadow: now
                          ? "0 0 0 8px rgba(221,255,128,0.45)"
                          : "none",
                        transition: "all .6s ease",
                      }}
                    />
                  </span>
                  <span
                    className="block origin-left"
                    style={{
                      transform: `scale(${now ? 1 : 0.7})`,
                      transition: `transform .8s ${SOFT}`,
                    }}
                  >
                    <span
                      className="block text-[24px] font-bold leading-tight"
                      style={{
                        color: now ? INK : done ? "#38574D" : "#6F877D",
                        transition: "color .6s ease",
                      }}
                    >
                      {c.short}
                    </span>
                    <span
                      className="mt-0.5 block text-[14px] font-semibold text-[#6F877D]"
                      style={{
                        opacity: now ? 1 : 0,
                        transition: "opacity .6s ease",
                      }}
                    >
                      {c.stage}
                    </span>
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

/* the rail: station icons on a line; the current one grows and opens a pill with its name and app */
function Rail({ items, k, live, h, goTo }: Props) {
  const GAP = 82;
  const N = items.length;
  const top = h / 2 - ((N - 1) * GAP) / 2;
  const y = (j: number) => top + j * GAP;
  const X = 26; // the line's centre
  return (
    <div className="absolute inset-0">
      <div
        className="absolute w-[2px] rounded"
        style={{
          left: X - 1,
          top: y(0),
          height: y(N - 1) - y(0),
          background: LINE,
        }}
      />
      <div
        className="absolute w-[2px] rounded"
        style={{
          left: X - 1,
          top: y(0),
          height: y(k) - y(0),
          background: FIELD,
          transition: `height 1s ${EASE}`,
        }}
      />
      <ol>
        {items.map((c, j) => {
          const now = j === k;
          const done = j < k;
          const size = now ? 52 : 36;
          return (
            <li
              key={c.station}
              className="group absolute"
              style={{ left: 0, top: y(j) - 26, height: 52 }}
            >
              <button
                type="button"
                onClick={() => goTo(j)}
                aria-current={now && live ? "step" : undefined}
                aria-label={label(c)}
                className="flex h-[52px] items-center text-left"
              >
                <span className="flex w-[52px] flex-none items-center justify-center">
                  <span
                    className="flex items-center justify-center rounded-full border-2"
                    style={{
                      width: size,
                      height: size,
                      background: now ? LIME : done ? FIELD : "#FFFFFF",
                      borderColor: now || done ? FIELD : "#D6E2CF",
                      color: now ? "#03702A" : done ? "#FFFFFF" : MUTED,
                      boxShadow: now
                        ? "0 0 0 8px rgba(221,255,128,0.42), 0 10px 22px -12px rgba(3,143,47,0.6)"
                        : "none",
                      transition: `all .7s ${SOFT}`,
                    }}
                  >
                    <Icon d={c.icon} size={now ? 22 : 16} />
                  </span>
                </span>
                {/* the current one's pill; the others show theirs on hover */}
                <span
                  className={`ml-3 whitespace-nowrap rounded-2xl border bg-white px-4 py-2 shadow-[0_14px_30px_-20px_rgba(2,43,54,0.5)] ${now ? "" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"}`}
                  style={{
                    borderColor: now ? "#BFE38A" : "#E2EADB",
                    transform: `translateX(${now ? 0 : -8}px)`,
                    transition: `opacity .5s ease, transform .7s ${SOFT}`,
                  }}
                >
                  <span
                    className={`block font-bold leading-tight text-ink ${now ? "text-[19px]" : "text-[15px]"}`}
                  >
                    {c.short}
                  </span>
                  <span className="mt-0.5 block text-[12.5px] font-semibold text-field">
                    {c.app}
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

/* the pipe: drawn like the map's pipes, filling to the current station, with a slow streak running down it */
function Pipe({ items, k, live, h, goTo }: Props) {
  const GAP = 86;
  const N = items.length;
  const top = h / 2 - ((N - 1) * GAP) / 2;
  const y = (j: number) => top + j * GAP;
  const X = 20; // the pipe's centre
  const W = 10;
  return (
    <div className="absolute inset-0">
      {/* the pipe */}
      <div
        className="absolute rounded-full"
        style={{
          left: X - W / 2,
          top: y(0) - 6,
          width: W,
          height: y(N - 1) - y(0) + 12,
          background: "linear-gradient(90deg, #E4ECDD, #F7FAF3 45%, #DCE6D3)",
          boxShadow: "inset 0 0 0 1px #D6E2CF",
        }}
      />
      {/* what has flowed through it so far */}
      <div
        className="absolute overflow-hidden rounded-full"
        style={{
          left: X - W / 2 + 2,
          top: y(0) - 4,
          width: W - 4,
          height: y(k) - y(0) + 8,
          background: "linear-gradient(90deg, #6FA834, #9BCB52 50%, #5E9A2A)",
          transition: `height 1.1s ${EASE}`,
        }}
      >
        <div className="cn-streak absolute inset-0" />
      </div>
      <ol>
        {items.map((c, j) => {
          const now = j === k;
          const done = j < k;
          return (
            <li
              key={c.station}
              className="absolute"
              style={{ left: 0, top: y(j) - 24, height: 48 }}
            >
              <button
                type="button"
                onClick={() => goTo(j)}
                aria-current={now && live ? "step" : undefined}
                aria-label={label(c)}
                className="flex h-12 items-center text-left"
              >
                <span className="flex w-10 flex-none justify-center">
                  <span
                    className="block rounded-full"
                    style={{
                      width: now ? 22 : 14,
                      height: now ? 22 : 14,
                      background: now ? LIME : done ? "#88BB41" : "#FFFFFF",
                      border: `2px solid ${now || done ? FIELD : "#CBD9C3"}`,
                      boxShadow: now
                        ? "0 0 0 7px rgba(221,255,128,0.45)"
                        : "0 2px 4px rgba(2,43,54,0.12)",
                      transition: `all .7s ${SOFT}`,
                    }}
                  />
                </span>
                <span
                  className="ml-1 block origin-left whitespace-nowrap rounded-xl border bg-white px-3 py-1.5"
                  style={{
                    borderColor: now ? "#A8D86A" : "#E1E9DA",
                    boxShadow: now
                      ? "0 0 0 4px rgba(221,255,128,0.5), 0 12px 26px -16px rgba(3,143,47,0.55)"
                      : "0 6px 14px -12px rgba(2,43,54,0.35)",
                    opacity: now ? 1 : done ? 0.85 : 0.5,
                    transform: `scale(${now ? 1.14 : 1})`,
                    transition: `all .7s ${SOFT}`,
                  }}
                >
                  <span
                    className="block text-[15px] font-bold leading-tight"
                    style={{ color: now ? "#03702A" : "#2F6B3A" }}
                  >
                    {c.short}
                  </span>
                  <span className="block text-[11.5px] font-semibold text-[#6F877D]">
                    {c.app}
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

/* the drum: the names sit round a drum that turns a notch with every chapter, as the map does */
function Drum({ items, k, live, h, goTo }: Props) {
  const ANG = 24;
  const R = 250;
  const fadeMask =
    "linear-gradient(180deg, transparent 6%, #000 26%, #000 74%, transparent 94%)";
  return (
    <div
      className="absolute inset-0"
      style={{
        perspective: 900,
        perspectiveOrigin: `30% ${h / 2}px`,
        WebkitMaskImage: fadeMask,
        maskImage: fadeMask,
      }}
    >
      <div
        className="absolute left-0 w-full"
        style={{
          top: h / 2,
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
              {/* the chapter in focus shows its icon; the others are just their names */}
              <span
                className="absolute left-0 top-[8px] flex h-11 w-11 items-center justify-center rounded-full"
                style={{
                  background: LIME,
                  color: "#03702A",
                  boxShadow: "0 10px 22px -12px rgba(3,143,47,0.7)",
                  opacity: now ? 1 : 0,
                  transform: `scale(${now ? 1 : 0.6})`,
                  transition: `opacity .6s ease ${now ? ".35s" : "0s"}, transform .7s ${SOFT} ${now ? ".35s" : "0s"}`,
                }}
              >
                <Icon d={c.icon} size={21} />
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

/* the count: a large chapter number that rolls to the next, its name, and a mark for each chapter */
function Count({ items, k, live, h, goTo }: Props) {
  const N = items.length;
  const D = 120; // the digit's height
  const top = h / 2 - 110;
  const digit: CSSProperties = { height: D, lineHeight: `${D}px` };
  return (
    <div className="absolute inset-0">
      {/* a mark per chapter, to jump between them */}
      <ol
        className="absolute flex flex-col"
        style={{ left: 0, top: top + 8, gap: 4 }}
      >
        {items.map((c, j) => {
          const now = j === k;
          const done = j < k;
          return (
            <li key={c.station} className="group relative">
              <button
                type="button"
                onClick={() => goTo(j)}
                aria-current={now && live ? "step" : undefined}
                aria-label={label(c)}
                className="flex h-[14px] w-[48px] items-center"
              >
                <span
                  className="block h-[4px] rounded-full"
                  style={{
                    width: now ? 44 : 22,
                    background: now ? FIELD : done ? "#88BB41" : "#D6E2CF",
                    transition: `all .7s ${SOFT}`,
                  }}
                />
              </button>
              <span className="pointer-events-none absolute left-[52px] top-[-3px] whitespace-nowrap rounded-md bg-ink px-2 py-0.5 text-[12px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                {c.short}
              </span>
            </li>
          );
        })}
      </ol>
      {/* the number, rolling */}
      <div
        className="absolute flex items-start"
        style={{ left: 64, top }}
        aria-hidden
      >
        <div className="overflow-hidden" style={{ height: D }}>
          <div
            style={{
              transform: `translateY(${-k * D}px)`,
              transition: `transform 1s ${EASE}`,
            }}
          >
            {items.map((c, j) => (
              <div
                key={c.station}
                className="text-[112px] font-bold tabular-nums tracking-tight text-field"
                style={digit}
              >
                {j + 1}
              </div>
            ))}
          </div>
        </div>
        <span className="ml-1.5 mt-[26px] text-[22px] font-bold text-[#A7BBAF]">
          /{N}
        </span>
      </div>
      {/* its name */}
      <div
        className="absolute"
        style={{ left: 64, top: top + D + 6, width: 170, height: 60 }}
      >
        {items.map((c, j) => (
          <div
            key={c.station}
            className="absolute left-0 top-0"
            style={{
              opacity: j === k ? 1 : 0,
              transform: `translateY(${j === k ? 0 : j < k ? -10 : 10}px)`,
              transition: `opacity .5s ease ${j === k ? ".25s" : "0s"}, transform .8s ${SOFT}`,
            }}
          >
            <div className="whitespace-nowrap text-[24px] font-bold leading-tight text-ink">
              {c.short}
            </div>
            <div className="mt-0.5 whitespace-nowrap text-[14px] font-semibold text-[#6F877D]">
              {c.app}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* the pipe and the drum together: the pipe runs round the drum through every stop, and the drum
   turns a notch with each chapter, so the stop in focus comes round to face the reader */
function PipeDrum({ items, k, live, h, goTo }: Props) {
  const ANG = 26; // degrees between stops round the drum
  const R = 260; // the drum's radius
  const X = 20; // the pipe's centre
  const W = 10; // the pipe's width
  const chord = 2 * R * Math.sin(((ANG / 2) * Math.PI) / 180) + 2;
  const inset = R * Math.cos(((ANG / 2) * Math.PI) / 180);
  const fadeMask =
    "linear-gradient(180deg, transparent 4%, #000 24%, #000 76%, transparent 96%)";
  const seen = (d: number) => Math.max(0, Math.min(1, 1 - (d - 0.5) * 0.34));
  return (
    <div
      className="absolute inset-0"
      style={{
        perspective: 1000,
        perspectiveOrigin: `30% ${h / 2}px`,
        WebkitMaskImage: fadeMask,
        maskImage: fadeMask,
      }}
    >
      <div
        className="absolute left-0 w-full"
        style={{
          top: h / 2,
          height: 0,
          transformStyle: "preserve-3d",
          transform: `translateZ(${-R}px) rotateX(${k * ANG}deg)`,
          transition: `transform 1.3s ${EASE}`,
        }}
      >
        {/* the pipe, one length between each pair of stops, laid round the drum */}
        {items.slice(0, -1).map((c, j) => {
          const done = j < k;
          return (
            <div
              key={`pipe-${c.station}`}
              aria-hidden
              className="absolute overflow-hidden rounded-full"
              style={{
                left: X - W / 2,
                top: -chord / 2,
                width: W,
                height: chord,
                transform: `rotateX(${-(j + 0.5) * ANG}deg) translateZ(${inset}px)`,
                backfaceVisibility: "hidden",
                background: done
                  ? "linear-gradient(90deg, #6FA834, #9BCB52 50%, #5E9A2A)"
                  : "linear-gradient(90deg, #E4ECDD, #F7FAF3 45%, #DCE6D3)",
                boxShadow: done ? "none" : "inset 0 0 0 1px #D6E2CF",
                opacity: seen(Math.abs(j + 0.5 - k)),
                transition: "opacity .9s ease",
              }}
            >
              {done && <div className="cn-streak absolute inset-0" />}
            </div>
          );
        })}
        {/* the stops, each with its name and app */}
        {items.map((c, j) => {
          const d = Math.abs(j - k);
          const now = d === 0;
          const done = j < k;
          return (
            <button
              key={c.station}
              type="button"
              onClick={() => goTo(j)}
              aria-current={now && live ? "step" : undefined}
              aria-label={label(c)}
              tabIndex={d > 2 ? -1 : 0}
              className="absolute left-0 flex h-[56px] items-center text-left"
              style={{
                top: -28,
                transform: `rotateX(${-j * ANG}deg) translateZ(${R}px)`,
                backfaceVisibility: "hidden",
                opacity: seen(d),
                transition: "opacity .9s ease",
              }}
            >
              <span className="flex w-10 flex-none justify-center">
                <span
                  className="block rounded-full"
                  style={{
                    width: now ? 24 : 15,
                    height: now ? 24 : 15,
                    background: now ? LIME : done ? "#88BB41" : "#FFFFFF",
                    border: `2px solid ${now || done ? FIELD : "#CBD9C3"}`,
                    boxShadow: now
                      ? "0 0 0 7px rgba(221,255,128,0.5)"
                      : "0 2px 4px rgba(2,43,54,0.12)",
                    transition: `all .7s ${SOFT}`,
                  }}
                />
              </span>
              <span
                className="ml-1.5 block origin-left whitespace-nowrap rounded-xl border bg-white px-3.5 py-2"
                style={{
                  borderColor: now ? "#A8D86A" : "#E1E9DA",
                  boxShadow: now
                    ? "0 0 0 4px rgba(221,255,128,0.5), 0 14px 28px -16px rgba(3,143,47,0.55)"
                    : "0 6px 14px -12px rgba(2,43,54,0.35)",
                  transform: `scale(${now ? 1.16 : 1})`,
                  transition: `all .7s ${SOFT}`,
                }}
              >
                <span
                  className="block text-[16px] font-bold leading-tight"
                  style={{ color: now ? "#03702A" : "#2F6B3A" }}
                >
                  {c.short}
                </span>
                <span className="block text-[12px] font-semibold text-[#6F877D]">
                  {c.app}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
