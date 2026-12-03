"use client";

/*
 * The "story" version's opening: one season told as a story, scroll by scroll.
 *
 * It opens on the turning map of iFarmer's services beside what iFarmer does, with one button.
 * Scrolling (or the button) moves into the story. The map grows, slips into the background across
 * the middle and right, and revolves so each chapter's station turns to face the reader at a fixed
 * spot below the words, where it shows in full colour while the rest of the map fades back. On the
 * left the chapters sit in a column that slides so the current one is always in focus, the others
 * fading away above and below; beside it, the chapter told in words, and at the lower right an
 * album print of the moment with the phone and its app on its side.
 *
 * The stage is designed at a fixed size (1440 x 816 on wide screens, 390 x 760 on phones) and
 * scaled to fit the screen, so the composition holds; every change between chapters is a CSS
 * transition or the map's own turn, so it moves smoothly whichever way the reader scrolls.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { ServiceFlow, type ServiceFlowHandle } from "./ServiceFlow";
import { Phone } from "./PhoneScreens";

type Chapter = {
  station: string;
  short: string;
  word: string;
  stage: string;
  title: string;
  story: string;
  caption: string;
  photo: string;
  alt: string;
  screen: string;
  icon: string;
};

const CHAPTERS: Chapter[] = [
  {
    station: "finance",
    short: "Loan",
    word: "one",
    stage: "Before sowing",
    title: "It begins with a loan",
    story:
      "Before the first seed goes in, the farmer sits down with a field officer and applies for crop finance on Folon. No collateral; it is repaid from the harvest.",
    caption: "Applying for the season's loan",
    photo: "center-farmers",
    alt: "Farmers apply at an iFarmer desk with a field officer",
    screen: "folon-apply",
    icon: "M6 3h9l3 3v15H6z M9 9h6 M9 13h6 M9 17h3",
  },
  {
    station: "inputs",
    short: "Inputs",
    word: "two",
    stage: "Sowing",
    title: "Good seed, on credit",
    story:
      "At the KriShop down the road, the retailer has seed, fertilizer and crop protection ready. He takes what he needs and pays later with the Farmer Card.",
    caption: "Picking up seed at the village KriShop",
    photo: "krishop-retailer",
    alt: "A KriShop retailer serves a farmer at the counter",
    screen: "farmer-card",
    icon: "M12 21v-9 M12 12c0-4 3-7 8-7 0 5-3 7-8 7z M12 14c0-3-2-6-7-6 0 4 2 6 7 6z",
  },
  {
    station: "advice",
    short: "Advice",
    word: "three",
    stage: "Growing",
    title: "Someone to ask",
    story:
      "When the leaves start to look wrong, he asks Folon-AI in Bangla, by voice or with a photo, and an agronomist follows up on the hard cases.",
    caption: "A visit from the agronomist",
    photo: "advisory-field",
    alt: "An iFarmer agronomist checks a rice crop with a farmer",
    screen: "folonai-ask",
    icon: "M4 5h16v11H10l-5 4v-4H4z M8 9h8 M8 12h5",
  },
  {
    station: "insurance",
    short: "Weather",
    word: "four",
    stage: "Before the storms",
    title: "A warning in time",
    story:
      "An alert arrives before the heavy rain, so he holds off on fertilizer. His crop, his cattle and his family are insured.",
    caption: "Checking this week's alerts",
    photo: "farmer-phone",
    alt: "A farmer on his phone beside his rice field",
    screen: "folon-advice",
    icon: "M7 15a4 4 0 0 1 .6-8 5.5 5.5 0 0 1 10.4 1.6A3.3 3.3 0 0 1 17.5 15z M9 18l-1 2.5 M13 18l-1 2.5 M17 18l-1 2.5",
  },
  {
    station: "market",
    short: "Selling",
    word: "five",
    stage: "Harvest",
    title: "Buyers waiting",
    story:
      "The harvest goes on Supplier Connect with its price and date, and iFarmer matches it with institutional and export buyers.",
    caption: "Harvest day at the market",
    photo: "harvest-market",
    alt: "A trader sits among a heap of freshly picked gourds",
    screen: "supplier-share",
    icon: "M3 10h18l-2 9H5z M8 10l3-6 M16 10l-3-6 M9 14v2 M15 14v2",
  },
  {
    station: "paid",
    short: "Paid",
    word: "six",
    stage: "Payday",
    title: "Paid, and settled",
    story:
      "The sale is paid, the loan is settled straight from the harvest, and the people who funded it get their share.",
    caption: "Packed and ready for the buyer",
    photo: "harvest-crates",
    alt: "Crates of harvest lined up for dispatch",
    screen: "folon-paid",
    icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M8 12.5l2.8 2.8L16.5 9",
  },
  {
    station: "next",
    short: "Next season",
    word: "seven",
    stage: "A new season",
    title: "Ready for the next one",
    story:
      "Every season repaid adds to his record. Then the fields are ready again, and the next season begins.",
    caption: "Planning the next season together",
    photo: "farmer-meeting",
    alt: "Farmers meet in a field with iFarmer staff",
    screen: "sofol-profile",
    icon: "M3 19h18 M6.5 19a5.5 5.5 0 0 1 11 0 M12 8V5 M5 12l-2-1.5 M19 12l2-1.5 M7.5 8.5 6 6.5 M16.5 8.5 18 6.5",
  },
];

/* where everything sits on the stage, wide and narrow */
const WIDE = {
  w: 1440,
  h: 816,
  map: { x: 40, y: 52, w: 900, ratio: 726 / 1064 },
  zoom: 1.35,
  // the spot every chapter's station turns to, and the patch of full colour round it
  spot: { x: 660, y: 640, rx: 290, ry: 190 },
  // behind the words and the photo the map all but disappears, from..to is where it comes back to its faded colour
  edge: { dir: 180, from: 380, to: 560 },
  facing: 125,
  intro: { x: 990, y: 112, w: 390 },
  text: { x: 360, y: 104, w: 380 },
  buttons: { x: 360, y: 404 },
  // the photo beside the words, the phone at its side
  card: { x: 800, y: 112, w: 360, photo: 276, cap: 56 },
  phone: { x: 1110, y: 164, w: 230 },
};
const NARROW = {
  w: 390,
  h: 760,
  map: { x: 10, y: 6, w: 370, ratio: 724 / 1012 },
  zoom: 1.5,
  spot: { x: 195, y: 676, rx: 160, ry: 100 },
  edge: { dir: 180, from: 560, to: 650 },
  facing: 125,
  intro: { x: 20, y: 286, w: 350 },
  text: { x: 20, y: 318, w: 350 },
  buttons: null,
  card: { x: 16, y: 62, w: 224, photo: 168, cap: 44 },
  phone: { x: 250, y: 74, w: 126 },
};

// scrolling: the opening holds for HOLD of a screen's height, then each chapter takes STEP
const HOLD = 0.45;
const STEP = 0.85;
const N = CHAPTERS.length;
const EASE = "cubic-bezier(.45,0,.2,1)";
const SOFT = "cubic-bezier(.2,.7,.2,1)";
// the chapter column: one row every GAP, the current one held at the middle
const GAP = 92;
const rowY = (j: number) => 40 + j * GAP;

export function SeasonStory() {
  const section = useRef<HTMLElement>(null);
  const flow = useRef<ServiceFlowHandle>(null);
  const [narrow, setNarrow] = useState(false);
  const [fit, setFit] = useState<{ s: number; x: number; y: number } | null>(
    null,
  );
  const [step, setStep] = useState(-1);
  const [pan, setPan] = useState<{ x: number; y: number } | null>(null);
  const L = narrow ? NARROW : WIDE;
  const story = step >= 0;
  const k = Math.max(0, step);
  const ch = CHAPTERS[k];

  // scale the stage to the screen below the header
  useEffect(() => {
    const measure = () => {
      const vw = document.documentElement.clientWidth;
      const n = vw < 1024;
      const D = n ? NARROW : WIDE;
      const head =
        parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue(
            "--header-h",
          ),
        ) || 72;
      const ah = window.innerHeight - head;
      const s = Math.min(vw / D.w, ah / D.h);
      setNarrow(n);
      setFit({
        s,
        x: (vw - D.w * s) / 2,
        y: head + Math.max(0, (ah - D.h * s) / 2),
      });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // which chapter the reader has scrolled to
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const el = section.current;
      if (!el) return;
      const u = -el.getBoundingClientRect().top / window.innerHeight;
      setStep(u < HOLD ? -1 : Math.min(N - 1, Math.floor((u - HOLD) / STEP)));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, []);

  // move the grown map so this chapter's station, once the land has turned to face us, lands on the spot
  useEffect(() => {
    if (!story) return;
    const p = flow.current?.where(ch.station, true);
    if (!p) return;
    const w = L.map.w;
    const h = w * L.map.ratio;
    setPan({
      x: L.spot.x - L.map.x - L.zoom * w * p.x,
      y: L.spot.y - L.map.y - L.zoom * h * p.y,
    });
  }, [story, ch.station, L]);

  const goTo = useCallback((j: number) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const vh = window.innerHeight;
    const to =
      j < 0
        ? top
        : j >= N
          ? top + el.offsetHeight - vh + 2
          : top + (HOLD + STEP * j + 0.3) * vh;
    window.scrollTo({ top: to, behavior: "smooth" });
  }, []);

  // a station clicked on the opening map goes to its chapter
  const onStation = useCallback(
    (id: string) => {
      const j = CHAPTERS.findIndex((c) => c.station === id);
      if (j < 0) return false;
      goTo(j);
      return true;
    },
    [goTo],
  );

  const fade = (on: boolean, delay = 0): CSSProperties => ({
    opacity: on ? 1 : 0,
    transition: `opacity .7s ease ${delay}s, transform 1.1s ${SOFT} ${delay}s`,
    pointerEvents: on ? "auto" : "none",
  });
  const swap = (now: boolean, enter: string, leave: string) =>
    now ? enter : leave;
  const progress = k / (N - 1);
  const M = 1400; // room round the stage for the map to move into
  // two layers added together: full colour round the spot, and the faded map, gone behind the words
  const mask =
    `radial-gradient(ellipse ${L.spot.rx}px ${L.spot.ry}px at ${L.spot.x + M}px ${L.spot.y + M}px, #000 40%, transparent 100%), ` +
    `linear-gradient(${L.edge.dir}deg, rgba(0,0,0,var(--lp-edge)) ${L.edge.from + M}px, rgba(0,0,0,var(--lp-fade)) ${L.edge.to + M}px)`;

  return (
    <section
      ref={section}
      id="season"
      aria-label="A farmer's season with iFarmer, chapter by chapter"
      className="relative bg-[#FFFDF5]"
      style={{ height: `calc(100svh + ${(HOLD + STEP * N) * 100}svh)` }}
    >
      <div
        className="sticky top-0 h-[100svh] w-full overflow-hidden [overflow:clip]"
        // the stage is larger than the screen; never let focus or a find-in-page scroll it out of place
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.scrollTop || el.scrollLeft) el.scrollTo(0, 0);
        }}
      >
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{
            width: L.w,
            height: L.h,
            transform: fit
              ? `translate(${fit.x}px, ${fit.y}px) scale(${fit.s})`
              : undefined,
            opacity: fit ? 1 : 0,
            transition: "opacity .4s ease",
          }}
        >
          {/* the map: whole and turning at the start; in the story larger and in the background, turning to each station */}
          <div
            className="lp-map absolute"
            style={
              {
                left: -M,
                top: -M,
                width: L.w + 2 * M,
                height: L.h + 2 * M,
                "--lp-fade": story ? 0.16 : 1,
                "--lp-edge": story ? 0.04 : 1,
                WebkitMaskImage: mask,
                maskImage: mask,
              } as CSSProperties
            }
          >
            <div
              className="absolute origin-top-left"
              style={{
                left: L.map.x + M,
                top: L.map.y + M,
                width: L.map.w,
                transform:
                  story && pan
                    ? `translate(${pan.x}px, ${pan.y}px) scale(${L.zoom})`
                    : "none",
                transition: `transform 1.5s ${EASE}`,
                pointerEvents: story ? "none" : "auto",
              }}
            >
              <ServiceFlow
                ref={flow}
                compact={narrow}
                hold={story}
                active={story ? ch.station : undefined}
                focusAngle={L.facing}
                onStation={onStation}
              />
            </div>
          </div>

          {/* the opening's words */}
          <div
            className="absolute"
            style={{
              left: L.intro.x,
              top: L.intro.y,
              width: L.intro.w,
              ...fade(!story),
              transform: `translateX(${story ? 40 : 0}px)`,
            }}
          >
            <p
              className={`font-bold text-field ${narrow ? "text-[13px]" : "text-[16px]"}`}
            >
              What iFarmer does
            </p>
            <h1
              className={`font-bold leading-[1.06] tracking-tight text-ink ${narrow ? "mt-1.5 text-[30px]" : "mt-3 text-[46px]"}`}
            >
              Every harvest starts with a farmer.
            </h1>
            <p
              className={`font-medium text-[#3B544C] ${narrow ? "mt-3 text-[15px] leading-[1.55]" : "mt-[18px] text-[17px] leading-[1.6]"}`}
            >
              iFarmer is an agritech company in Bangladesh. We finance
              smallholder farmers, bring them quality inputs and advice, and
              connect their harvest to buyers, through our apps and 1,200+
              iFarmer Centers in 42 districts.
            </p>
            <dl
              className={`flex ${narrow ? "mt-4 gap-5" : "mt-[26px] gap-[26px]"}`}
            >
              {[
                ["320K+", "registered farmers"],
                ["BDT 13.8B+", "finance facilitated"],
                ["280K+ t", "farm produce sold"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt
                    className={`font-bold text-field ${narrow ? "text-[18px]" : "text-[23px]"}`}
                  >
                    {n}
                  </dt>
                  <dd
                    className={`mt-0.5 font-semibold text-[#5E7A70] ${narrow ? "text-[11.5px]" : "text-[13px]"}`}
                  >
                    {l}
                  </dd>
                </div>
              ))}
            </dl>
            <button
              type="button"
              onClick={() => goTo(0)}
              className={`rounded-full bg-field font-bold text-white shadow-[0_14px_30px_-16px_rgba(3,143,47,0.8)] transition-colors hover:bg-[#027a28] ${narrow ? "mt-5 px-7 py-3.5 text-[1rem]" : "mt-[30px] px-[34px] py-4 text-[18px]"}`}
            >
              Follow a season
            </button>
          </div>

          {narrow ? (
            /* phones: a row of seven points across the top */
            <nav
              aria-label="The season, chapter by chapter"
              className="absolute"
              style={{ left: 18, top: 10, width: 354, ...fade(story) }}
            >
              <div
                className="absolute h-[3px] rounded bg-[#E2EADB]"
                style={{ left: 15, right: 15, top: 14 }}
              />
              <div
                className="absolute h-[3px] rounded bg-field"
                style={{
                  left: 15,
                  top: 14,
                  width: `calc(${progress} * (100% - 30px))`,
                  transition: `width 1.2s ${EASE}`,
                }}
              />
              <ol className="relative flex justify-between">
                {CHAPTERS.map((c, j) => (
                  <li key={c.station}>
                    <button
                      type="button"
                      onClick={() => goTo(j)}
                      aria-current={j === step ? "step" : undefined}
                      aria-label={`Chapter ${c.word}: ${c.title}`}
                      className="flex h-[30px] w-[30px] items-center justify-center rounded-full border-2"
                      style={{
                        background:
                          j === step
                            ? "#DDFF80"
                            : j < step
                              ? "#038F2F"
                              : "#FFFFFF",
                        borderColor: j <= step ? "#038F2F" : "#D6E2CF",
                        color:
                          j === step
                            ? "#03702A"
                            : j < step
                              ? "#FFFFFF"
                              : "#8FA79A",
                        boxShadow:
                          j === step
                            ? "0 0 0 5px rgba(221,255,128,0.45)"
                            : "none",
                        transform: `scale(${j === step ? 1 : 0.82})`,
                        transition:
                          "background .6s ease, border-color .6s ease, color .6s ease, box-shadow .6s ease, transform .6s ease",
                      }}
                    >
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d={c.icon} />
                      </svg>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          ) : (
            /* wide screens: the chapters in a column, the current one held in focus in the middle */
            <nav
              aria-label="The season, chapter by chapter"
              className="absolute overflow-hidden"
              style={{
                left: 110,
                top: 0,
                width: 236,
                height: L.h,
                WebkitMaskImage:
                  "linear-gradient(180deg, transparent 0%, #000 30%, #000 70%, transparent 100%)",
                maskImage:
                  "linear-gradient(180deg, transparent 0%, #000 30%, #000 70%, transparent 100%)",
                ...fade(story, 0.3),
              }}
            >
              <div
                className="absolute left-0 top-0 w-full"
                style={{
                  transform: `translateY(${L.h / 2 - rowY(k)}px)`,
                  transition: `transform 1s ${EASE}`,
                }}
              >
                <div
                  className="absolute w-[2px] bg-[#E2EADB]"
                  style={{
                    left: 15,
                    top: rowY(0),
                    height: rowY(N - 1) - rowY(0),
                  }}
                />
                <div
                  className="absolute w-[2px] bg-field"
                  style={{
                    left: 15,
                    top: rowY(0),
                    height: rowY(k) - rowY(0),
                    transition: `height 1s ${EASE}`,
                  }}
                />
                <ol>
                  {CHAPTERS.map((c, j) => {
                    const now = j === k;
                    const done = j < k;
                    const d = Math.abs(j - k);
                    return (
                      <li key={c.station}>
                        <button
                          type="button"
                          onClick={() => goTo(j)}
                          aria-current={now && story ? "step" : undefined}
                          aria-label={`Chapter ${c.word}: ${c.title}`}
                          className="absolute left-0 flex h-16 w-full items-center gap-4 text-left"
                          style={{
                            top: rowY(j) - 32,
                            opacity:
                              d === 0
                                ? 1
                                : d === 1
                                  ? 0.6
                                  : d === 2
                                    ? 0.34
                                    : 0.14,
                            transition: "opacity .8s ease",
                          }}
                        >
                          <span className="flex w-8 flex-none justify-center">
                            <span
                              className="block rounded-full border-2"
                              style={{
                                width: now ? 22 : 12,
                                height: now ? 22 : 12,
                                background: now
                                  ? "#DDFF80"
                                  : done
                                    ? "#038F2F"
                                    : "#FFFFFF",
                                borderColor:
                                  now || done ? "#038F2F" : "#C9D8C2",
                                boxShadow: now
                                  ? "0 0 0 8px rgba(221,255,128,0.45)"
                                  : "none",
                                transition:
                                  "width .6s ease, height .6s ease, background .6s ease, border-color .6s ease, box-shadow .6s ease",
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
                                color: now
                                  ? "#022B36"
                                  : done
                                    ? "#38574D"
                                    : "#6F877D",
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
            </nav>
          )}

          {/* the chapter, told */}
          <div
            className="absolute"
            style={{ left: L.text.x, top: L.text.y, width: L.text.w }}
            aria-live="polite"
          >
            {CHAPTERS.map((c, j) => (
              <div
                key={c.station}
                className="absolute left-0 top-0 w-full"
                aria-hidden={j !== step}
                style={{
                  opacity: j === step ? 1 : 0,
                  transform: `translateY(${j === step ? 0 : j < step ? -20 : 20}px)`,
                  transition: swap(
                    j === step,
                    `opacity .6s ease .32s, transform .9s ${SOFT} .25s`,
                    `opacity .28s ease, transform .5s ${SOFT}`,
                  ),
                  pointerEvents: "none",
                }}
              >
                <p
                  className={`font-bold text-field ${narrow ? "text-[13px]" : "text-[15px]"}`}
                >
                  Chapter {c.word}: {c.stage}
                </p>
                <h2
                  className={`mt-2.5 font-bold leading-[1.08] tracking-tight text-ink ${narrow ? "text-[26px]" : "text-[40px]"}`}
                >
                  {c.title}
                </h2>
                <p
                  className={`mt-3.5 font-medium text-[#2E4B44] ${narrow ? "text-[15.5px] leading-[1.5]" : "text-[18px] leading-[1.55]"}`}
                >
                  {c.story}
                </p>
              </div>
            ))}
          </div>
          {L.buttons && (
            <div
              className="absolute flex gap-2.5"
              style={{
                left: L.buttons.x,
                top: L.buttons.y,
                ...fade(story, 0.3),
              }}
            >
              <button
                type="button"
                onClick={() => goTo(step - 1)}
                className="rounded-full border border-[#CFDCC9] bg-white px-5 py-3 text-[15px] font-bold text-ink hover:border-field"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => goTo(step + 1)}
                className="rounded-full bg-field px-[22px] py-3 text-[15px] font-bold text-white hover:bg-[#027a28]"
              >
                {step >= N - 1
                  ? "Continue"
                  : `Next: ${CHAPTERS[step + 1]?.short}`}
              </button>
            </div>
          )}

          {/* an album print of the moment, another tucked behind it */}
          <div
            aria-hidden
            className="absolute rounded-md bg-white shadow-[0_18px_40px_-26px_rgba(2,43,54,0.45)]"
            style={{
              left: L.card.x + 12,
              top: L.card.y + 10,
              width: L.card.w,
              height: L.card.photo + L.card.cap + 12,
              transform: "rotate(3.2deg)",
              ...fade(story, 0.35),
            }}
          />
          <figure
            className="absolute m-0 rounded-md bg-white shadow-[0_28px_50px_-28px_rgba(2,43,54,0.55)]"
            style={{
              left: L.card.x,
              top: L.card.y,
              width: L.card.w,
              padding: narrow ? "8px 8px 0" : "12px 12px 0",
              ...fade(story, 0.35),
              transform: `rotate(-2deg) translateY(${story ? 0 : 60}px)`,
            }}
          >
            <div
              className="relative overflow-hidden rounded-[3px] bg-[#DCE8D2]"
              style={{ height: L.card.photo }}
            >
              {CHAPTERS.map((c, j) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={c.station}
                  src={`/photos/${c.photo}-1080.jpg`}
                  alt={j === step ? c.alt : ""}
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{
                    opacity: j === step ? 1 : 0,
                    transform: `scale(${j === step ? 1.04 : 1.12})`,
                    transition: `opacity 1s ease, transform 2.4s ${SOFT}`,
                  }}
                />
              ))}
            </div>
            <figcaption className="relative" style={{ height: L.card.cap }}>
              {CHAPTERS.map((c, j) => (
                <span
                  key={c.station}
                  className={`absolute inset-x-2 text-center font-semibold text-[#3B4F47] ${narrow ? "top-[12px] text-[12.5px] leading-tight" : "top-[16px] text-[15px]"}`}
                  style={{
                    opacity: j === step ? 1 : 0,
                    transition: swap(
                      j === step,
                      "opacity .6s ease .35s",
                      "opacity .25s ease",
                    ),
                  }}
                >
                  {c.caption}
                </span>
              ))}
            </figcaption>
          </figure>

          {/* the phone, with the app for this moment, on the photo's side */}
          <div
            className="absolute"
            style={{
              left: L.phone.x,
              top: L.phone.y,
              width: L.phone.w,
              ...fade(story, 0.45),
              transform: `translateY(${story ? 0 : 120}px)`,
            }}
          >
            <Phone screen={ch.screen} className="w-full" />
          </div>
        </div>
      </div>
    </section>
  );
}
