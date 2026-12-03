'use client';

/*
 * The "story" version's opening: one season told as a story, scroll by scroll.
 *
 * It opens on the turning map of iFarmer's services, in the centre, with one button. Scrolling (or
 * the button) moves into the story: the map stops, grows a little and fades into the background,
 * and pans so the station for each chapter slides into a patch of full colour at the lower left.
 * Over it sit a journey bar of seven points across the top, the chapter told in words, an album
 * print of the moment and the phone with the app the farmer uses for it.
 *
 * The stage is designed at a fixed size (1440 x 816 on wide screens, 390 x 760 on phones) and
 * scaled to fit the screen, so the composition holds; every change between chapters is a CSS
 * transition, so it moves smoothly whichever way the reader scrolls.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ServiceFlow, type ServiceFlowHandle } from './ServiceFlow';
import { Phone } from './PhoneScreens';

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
    station: 'finance',
    short: 'Loan',
    word: 'one',
    stage: 'Before sowing',
    title: 'It begins with a loan',
    story: 'Before the first seed goes in, the farmer sits down with a field officer and applies for crop finance on Folon. No collateral; it is repaid from the harvest.',
    caption: "Applying for the season's loan",
    photo: 'center-farmers',
    alt: 'Farmers apply at an iFarmer desk with a field officer',
    screen: 'folon-apply',
    icon: 'M6 3h9l3 3v15H6z M9 9h6 M9 13h6 M9 17h3',
  },
  {
    station: 'inputs',
    short: 'Inputs',
    word: 'two',
    stage: 'Sowing',
    title: 'Good seed, on credit',
    story: 'At the KriShop down the road, the retailer has seed, fertilizer and crop protection ready. He takes what he needs and pays later with the Farmer Card.',
    caption: 'Picking up seed at the village KriShop',
    photo: 'krishop-retailer',
    alt: 'A KriShop retailer serves a farmer at the counter',
    screen: 'farmer-card',
    icon: 'M12 21v-9 M12 12c0-4 3-7 8-7 0 5-3 7-8 7z M12 14c0-3-2-6-7-6 0 4 2 6 7 6z',
  },
  {
    station: 'advice',
    short: 'Advice',
    word: 'three',
    stage: 'Growing',
    title: 'Someone to ask',
    story: 'When the leaves start to look wrong, he asks Folon-AI in Bangla, by voice or with a photo, and an agronomist follows up on the hard cases.',
    caption: 'A visit from the agronomist',
    photo: 'advisory-field',
    alt: 'An iFarmer agronomist checks a rice crop with a farmer',
    screen: 'folonai-ask',
    icon: 'M4 5h16v11H10l-5 4v-4H4z M8 9h8 M8 12h5',
  },
  {
    station: 'insurance',
    short: 'Weather',
    word: 'four',
    stage: 'Before the storms',
    title: 'A warning in time',
    story: 'An alert arrives before the heavy rain, so he holds off on fertilizer. His crop, his cattle and his family are insured.',
    caption: "Checking this week's alerts",
    photo: 'farmer-phone',
    alt: 'A farmer on his phone beside his rice field',
    screen: 'folon-advice',
    icon: 'M7 15a4 4 0 0 1 .6-8 5.5 5.5 0 0 1 10.4 1.6A3.3 3.3 0 0 1 17.5 15z M9 18l-1 2.5 M13 18l-1 2.5 M17 18l-1 2.5',
  },
  {
    station: 'market',
    short: 'Selling',
    word: 'five',
    stage: 'Harvest',
    title: 'Buyers waiting',
    story: 'The harvest goes on Supplier Connect with its price and date, and iFarmer matches it with institutional and export buyers.',
    caption: 'Harvest day at the market',
    photo: 'harvest-market',
    alt: 'A trader sits among a heap of freshly picked gourds',
    screen: 'supplier-share',
    icon: 'M3 10h18l-2 9H5z M8 10l3-6 M16 10l-3-6 M9 14v2 M15 14v2',
  },
  {
    station: 'paid',
    short: 'Paid',
    word: 'six',
    stage: 'Payday',
    title: 'Paid, and settled',
    story: 'The sale is paid, the loan is settled straight from the harvest, and the people who funded it get their share.',
    caption: 'Packed and ready for the buyer',
    photo: 'harvest-crates',
    alt: 'Crates of harvest lined up for dispatch',
    screen: 'folon-paid',
    icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M8 12.5l2.8 2.8L16.5 9',
  },
  {
    station: 'next',
    short: 'Next season',
    word: 'seven',
    stage: 'A new season',
    title: 'Ready for the next one',
    story: 'Every season repaid adds to his record. Then the fields are ready again, and the next season begins.',
    caption: 'Planning the next season together',
    photo: 'farmer-meeting',
    alt: 'Farmers meet in a field with iFarmer staff',
    screen: 'sofol-profile',
    icon: 'M3 19h18 M6.5 19a5.5 5.5 0 0 1 11 0 M12 8V5 M5 12l-2-1.5 M19 12l2-1.5 M7.5 8.5 6 6.5 M16.5 8.5 18 6.5',
  },
];

/* where everything sits on the stage, wide and narrow */
const WIDE = {
  w: 1440,
  h: 816,
  map: { x: 220, y: 12, w: 1000, ratio: 726 / 1064 },
  zoom: 1.3,
  spot: { x: 420, y: 686, rx: 230, ry: 175 },
  bar: { x: 120, y: 16, w: 1200 },
  text: { x: 120, y: 154, w: 430 },
  buttons: { x: 120, y: 454 },
  card: { x: 640, y: 138, w: 420, photo: 322, cap: 70 },
  phone: { x: 1010, y: 216, w: 250 },
  follow: 722,
};
const NARROW = {
  w: 390,
  h: 760,
  map: { x: 10, y: 196, w: 370, ratio: 724 / 1012 },
  zoom: 1.5,
  spot: { x: 195, y: 676, rx: 150, ry: 96 },
  bar: { x: 18, y: 10, w: 354 },
  text: { x: 20, y: 318, w: 350 },
  buttons: null,
  card: { x: 16, y: 62, w: 224, photo: 168, cap: 44 },
  phone: { x: 250, y: 74, w: 126 },
  follow: 496,
};

// scrolling: the opening holds for HOLD of a screen's height, then each chapter takes STEP
const HOLD = 0.45;
const STEP = 0.85;
const N = CHAPTERS.length;
const EASE = 'cubic-bezier(.45,0,.2,1)';
const SOFT = 'cubic-bezier(.2,.7,.2,1)';

export function SeasonStory() {
  const section = useRef<HTMLElement>(null);
  const flow = useRef<ServiceFlowHandle>(null);
  const [narrow, setNarrow] = useState(false);
  const [fit, setFit] = useState<{ s: number; x: number; y: number } | null>(null);
  const [step, setStep] = useState(-1);
  const [pan, setPan] = useState<{ x: number; y: number } | null>(null);
  const L = narrow ? NARROW : WIDE;
  const story = step >= 0;
  const ch = CHAPTERS[Math.max(0, step)];

  // scale the stage to the screen below the header
  useEffect(() => {
    const measure = () => {
      const vw = document.documentElement.clientWidth;
      const n = vw < 1024;
      const D = n ? NARROW : WIDE;
      const head = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;
      const ah = window.innerHeight - head;
      const s = Math.min(vw / D.w, ah / D.h);
      setNarrow(n);
      setFit({ s, x: (vw - D.w * s) / 2, y: head + Math.max(0, (ah - D.h * s) / 2) });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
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
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      cancelAnimationFrame(raf);
    };
  }, []);

  // pan the held map so this chapter's station lands in the patch of colour
  useEffect(() => {
    if (!story) return;
    const p = flow.current?.where(ch.station);
    if (!p) return;
    const w = L.map.w;
    const h = w * L.map.ratio;
    setPan({ x: L.spot.x - L.map.x - L.zoom * w * p.x, y: L.spot.y - L.map.y - L.zoom * h * p.y });
  }, [story, ch.station, L]);

  const goTo = useCallback((k: number) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const vh = window.innerHeight;
    const to = k < 0 ? top : k >= N ? top + el.offsetHeight - vh + 2 : top + (HOLD + STEP * k + 0.3) * vh;
    window.scrollTo({ top: to, behavior: 'smooth' });
  }, []);

  // a station clicked on the opening map goes to its chapter
  const onStation = useCallback(
    (id: string) => {
      const k = CHAPTERS.findIndex((c) => c.station === id);
      if (k < 0) return false;
      goTo(k);
      return true;
    },
    [goTo],
  );

  const fade = (on: boolean, delay = 0): CSSProperties => ({
    opacity: on ? 1 : 0,
    transition: `opacity .7s ease ${delay}s, transform 1.1s ${SOFT} ${delay}s`,
    pointerEvents: on ? 'auto' : 'none',
  });
  const progress = Math.max(0, step) / (N - 1);
  const M = 1400; // room round the stage for the map to pan into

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
          style={{ width: L.w, height: L.h, transform: fit ? `translate(${fit.x}px, ${fit.y}px) scale(${fit.s})` : undefined, opacity: fit ? 1 : 0, transition: 'opacity .4s ease' }}
        >
          {/* the map: whole and turning at the start; held, larger and faded in the story, but for one patch of colour */}
          <div
            className="lp-map absolute"
            style={
              {
                left: -M,
                top: -M,
                width: L.w + 2 * M,
                height: L.h + 2 * M,
                '--lp-fade': story ? 0.22 : 1,
                WebkitMaskImage: `radial-gradient(ellipse ${L.spot.rx}px ${L.spot.ry}px at ${L.spot.x + M}px ${L.spot.y + M}px, #000 30%, rgba(0,0,0,var(--lp-fade)) 100%)`,
                maskImage: `radial-gradient(ellipse ${L.spot.rx}px ${L.spot.ry}px at ${L.spot.x + M}px ${L.spot.y + M}px, #000 30%, rgba(0,0,0,var(--lp-fade)) 100%)`,
              } as CSSProperties
            }
          >
            <div
              className="absolute origin-top-left"
              style={{
                left: L.map.x + M,
                top: L.map.y + M,
                width: L.map.w,
                transform: story && pan ? `translate(${pan.x}px, ${pan.y}px) scale(${L.zoom})` : 'none',
                transition: `transform 1.5s ${EASE}`,
                pointerEvents: story ? 'none' : 'auto',
              }}
            >
              <ServiceFlow ref={flow} compact={narrow} hold={story} active={story ? ch.station : undefined} onStation={onStation} />
            </div>
          </div>

          {/* the opening's one button */}
          <div className="absolute inset-x-0 flex justify-center" style={{ top: L.follow, ...fade(!story) }}>
            <button
              type="button"
              onClick={() => goTo(0)}
              className={`rounded-full bg-field font-bold text-white shadow-[0_14px_30px_-16px_rgba(3,143,47,0.8)] transition-colors hover:bg-[#027a28] ${narrow ? 'px-7 py-3.5 text-[1rem]' : 'px-[38px] py-[17px] text-[19px]'}`}
            >
              Follow a season
            </button>
          </div>

          {/* the journey bar: seven points through the season */}
          <nav aria-label="The season, chapter by chapter" className="absolute" style={{ left: L.bar.x, top: L.bar.y, width: L.bar.w, ...fade(story) }}>
            {!narrow && (
              <button
                type="button"
                onClick={() => goTo(-1)}
                className="absolute left-0 top-[6px] flex items-center gap-2 rounded-full border border-[#D6E2CF] bg-white py-2 pl-2.5 pr-3.5 text-[14px] font-bold text-[#38574D] hover:border-field"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" />
                  <path d="M9 4v14" />
                  <path d="M15 6v14" />
                </svg>
                Map
              </button>
            )}
            <div className="absolute right-0 top-0" style={{ left: narrow ? 0 : 150 }}>
              {(() => {
                const d = narrow ? 30 : 44;
                return (
                  <>
                    <div className="absolute h-[3px] rounded bg-[#E2EADB]" style={{ left: d / 2, right: d / 2, top: d / 2 - 1 }} />
                    <div className="absolute h-[3px] rounded bg-field" style={{ left: d / 2, top: d / 2 - 1, width: `calc(${progress} * (100% - ${d}px))`, transition: `width 1.2s ${EASE}` }} />
                    <ol className="relative flex justify-between">
                      {CHAPTERS.map((c, j) => {
                        const now = j === step;
                        const done = j < step;
                        return (
                          <li key={c.station} style={{ width: d }}>
                            <button
                              type="button"
                              onClick={() => goTo(j)}
                              aria-current={now ? 'step' : undefined}
                              aria-label={`Chapter ${c.word}: ${c.title}`}
                              className="relative block"
                              style={{ width: d, height: narrow ? d : 92 }}
                            >
                              <span
                                className="absolute left-0 top-0 flex items-center justify-center rounded-full border-2"
                                style={{
                                  width: d,
                                  height: d,
                                  background: now ? '#DDFF80' : done ? '#038F2F' : '#FFFFFF',
                                  borderColor: now || done ? '#038F2F' : '#D6E2CF',
                                  color: now ? '#03702A' : done ? '#FFFFFF' : '#8FA79A',
                                  boxShadow: now ? `0 0 0 ${narrow ? 5 : 7}px rgba(221,255,128,0.45)` : 'none',
                                  transform: `scale(${now ? 1 : 0.82})`,
                                  transition: 'background .6s ease, border-color .6s ease, color .6s ease, box-shadow .6s ease, transform .6s ease',
                                }}
                              >
                                <svg
                                  width={narrow ? 15 : 20}
                                  height={narrow ? 15 : 20}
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
                              </span>
                              {!narrow && (
                                <span className="absolute left-1/2 top-[52px] -translate-x-1/2 whitespace-nowrap text-center">
                                  <span className="block text-[14px] font-bold" style={{ color: now ? '#022B36' : done ? '#38574D' : '#6F877D', transition: 'color .6s ease' }}>
                                    {c.short}
                                  </span>
                                  <span className="mt-0.5 block text-[12px] font-semibold text-[#6F877D]">{c.stage}</span>
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </>
                );
              })()}
            </div>
          </nav>

          {/* the chapter, told */}
          <div className="absolute" style={{ left: L.text.x, top: L.text.y, width: L.text.w }} aria-live="polite">
            {CHAPTERS.map((c, j) => (
              <div
                key={c.station}
                className="absolute left-0 top-0 w-full"
                aria-hidden={j !== step}
                style={{
                  opacity: j === step ? 1 : 0,
                  transform: `translateY(${j === step ? 0 : j < step ? -20 : 20}px)`,
                  transition: j === step ? `opacity .6s ease .32s, transform .9s ${SOFT} .25s` : `opacity .28s ease, transform .5s ${SOFT}`,
                  pointerEvents: 'none',
                }}
              >
                <p className={`font-bold text-field ${narrow ? 'text-[13px]' : 'text-[15px]'}`}>
                  Chapter {c.word}: {c.stage}
                </p>
                <h2 className={`mt-2.5 font-bold leading-[1.08] tracking-tight text-ink ${narrow ? 'text-[26px]' : 'text-[42px]'}`}>{c.title}</h2>
                <p className={`mt-3.5 font-medium text-[#2E4B44] ${narrow ? 'text-[15.5px] leading-[1.5]' : 'text-[19px] leading-[1.55]'}`}>{c.story}</p>
              </div>
            ))}
          </div>
          {L.buttons && (
            <div className="absolute flex gap-2.5" style={{ left: L.buttons.x, top: L.buttons.y, ...fade(story) }}>
              <button type="button" onClick={() => goTo(step - 1)} className="rounded-full border border-[#CFDCC9] bg-white px-5 py-[13px] text-[15px] font-bold text-ink hover:border-field">
                Back
              </button>
              <button type="button" onClick={() => goTo(step + 1)} className="rounded-full bg-field px-[22px] py-[13px] text-[15px] font-bold text-white hover:bg-[#027a28]">
                {step >= N - 1 ? 'Continue' : `Next: ${CHAPTERS[step + 1]?.short}`}
              </button>
            </div>
          )}

          {/* an album print of the moment, another tucked behind it */}
          <div
            aria-hidden
            className="absolute rounded-md bg-white shadow-[0_18px_40px_-26px_rgba(2,43,54,0.45)]"
            style={{ left: L.card.x + 12, top: L.card.y + 10, width: L.card.w, height: L.card.photo + L.card.cap + 12, transform: 'rotate(3.2deg)', ...fade(story) }}
          />
          <figure
            className="absolute m-0 rounded-md bg-white shadow-[0_28px_50px_-28px_rgba(2,43,54,0.55)]"
            style={{
              left: L.card.x,
              top: L.card.y,
              width: L.card.w,
              padding: narrow ? '8px 8px 0' : '12px 12px 0',
              ...fade(story),
              transform: `rotate(-2deg) translateY(${story ? 0 : 60}px)`,
            }}
          >
            <div className="relative overflow-hidden rounded-[3px] bg-[#DCE8D2]" style={{ height: L.card.photo }}>
              {CHAPTERS.map((c, j) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={c.station}
                  src={`/photos/${c.photo}-1080.jpg`}
                  alt={j === step ? c.alt : ''}
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ opacity: j === step ? 1 : 0, transform: `scale(${j === step ? 1.04 : 1.12})`, transition: `opacity 1s ease, transform 2.4s ${SOFT}` }}
                />
              ))}
            </div>
            <figcaption className="relative" style={{ height: L.card.cap }}>
              {CHAPTERS.map((c, j) => (
                <span
                  key={c.station}
                  className={`absolute inset-x-2 text-center font-semibold text-[#3B4F47] ${narrow ? 'top-[12px] text-[12.5px] leading-tight' : 'top-[22px] text-[17px]'}`}
                  style={{ opacity: j === step ? 1 : 0, transition: j === step ? 'opacity .6s ease .35s' : 'opacity .25s ease' }}
                >
                  {c.caption}
                </span>
              ))}
            </figcaption>
          </figure>

          {/* the phone, with the app for this moment */}
          <div className="absolute" style={{ left: L.phone.x, top: L.phone.y, width: L.phone.w, ...fade(story, 0.15), transform: `translateY(${story ? 0 : 120}px)` }}>
            <Phone screen={ch.screen} className="w-full" />
          </div>
        </div>
      </div>
    </section>
  );
}
