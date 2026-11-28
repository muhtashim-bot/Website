/*
 * Minimal version of the homepage: the season told with iFarmer's own photos and app screens,
 * one idea per screen, short lines, and no motion except what the visitor does (hover, choosing
 * an app). See README → Site versions.
 */
import Link from 'next/link';
import { AppShowcase, type ShowcaseApp } from '@/components/AppShowcase';
import { metrics } from '@/content/metrics';
import { backers, stories } from '@/content/company';
import { audiences, products } from '@/content/offerings';

/** one of our field photos, served at the size the layout needs */
function Photo({ name, alt, className = '', sizes = '100vw', eager = false }: { name: string; alt: string; className?: string; sizes?: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/photos/${name}-1920.jpg`}
      srcSet={`/photos/${name}-1080.jpg 1080w, /photos/${name}-1920.jpg 1920w`}
      sizes={sizes}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={`object-cover ${className}`}
    />
  );
}

const season = [
  {
    step: '01',
    service: 'Access to Finance',
    title: 'A loan the farmer can actually get',
    body: 'Farmers apply on Folon or with a field facilitator. Collateral-free, backed by partner banks and iHarvst funders, repaid at harvest.',
    photo: 'center-farmers',
    alt: 'An iFarmer officer helps a group of farmers apply for loans at an iFarmer Center',
    href: '/access-to-finance/',
  },
  {
    step: '02',
    service: 'Agri Input & Machinery',
    title: 'The right input, close to the farm',
    body: 'Village retailers order quality seed, fertilizer and crop protection on KriShop. Farmers pay later with the Farmer Card.',
    photo: 'krishop-counter',
    alt: 'A KriShop retailer in his shop holds up the KriShop app',
    href: '/agri-input/',
  },
  {
    step: '03',
    service: 'Advisory & Insurance',
    title: 'Advice that knows the field',
    body: 'Folon-AI answers in Bangla by text, voice or photo, and agronomists take the hard cases. Insurance covers crop, cattle and family.',
    photo: 'farmer-phone',
    alt: 'A farmer in an iFarmer T-shirt talks on his phone beside his rice field',
    href: '/agri-advisory/',
  },
  {
    step: '04',
    service: 'Market Linkage',
    title: 'A buyer before the harvest',
    body: 'Traders share crops and prices on Supplier Connect. We match them with institutional and export buyers, with quality checks at every hand-off.',
    photo: 'collection-center',
    alt: 'Farmers bring bitter gourds and other vegetables to an iFarmer collection center',
    href: '/forward-market-linkage/',
  },
  {
    step: '05',
    service: 'Paid at harvest',
    title: 'Farmer paid. Funders repaid.',
    body: 'The sale settles the loan, funders get their share, and the farmer keeps the rest, with a stronger record for next season.',
    photo: 'harvest-market',
    alt: 'A smiling farmer sits among his harvest of bottle gourds',
    href: '/impact/',
  },
];

const showcase: ShowcaseApp[] = [
  { slug: 'product-folon', who: 'Farmers', screen: 'folon-apply' },
  {
    slug: 'product-sofol',
    who: 'Field facilitators',
    screen: 'sofol-register',
  },
  { slug: 'product-krishop', who: 'Retailers', screen: 'krishop-order' },
  { slug: 'product-iharvst', who: 'Funders', screen: 'iharvst-fund' },
  {
    slug: 'product-supplier-connect',
    who: 'Traders',
    screen: 'supplier-share',
  },
].map((a) => {
  const p = products.find((x) => x.slug === a.slug)!;
  return { ...a, name: p.name, line: p.title };
});

const forYou = [
  {
    slug: 'for-farmers',
    photo: 'seed-farmer',
    alt: 'A young farmer holds a bag of maize seed in his field',
  },
  {
    slug: 'for-retailers',
    photo: 'krishop-shop',
    alt: 'A KriShop retailer shows the app in his input shop',
  },
  {
    slug: 'for-funders',
    photo: 'farmer-meeting',
    alt: 'Farmers meet iFarmer staff in the open beside their fields',
  },
  {
    slug: 'for-buyers',
    photo: 'harvest-crates',
    alt: 'Crates of fresh cucumbers ready for buyers',
  },
].map((f) => ({ ...f, a: audiences.find((x) => x.slug === f.slug)! }));

// a summary of her testimonial on the live site (company.ts → stories), told with her name first
const story = stories.find((s) => s.name === 'China Begum')!;
const storyLine = story.story.replace(/^Through iFarmer she/, `Through iFarmer, ${story.name}`);

export default function Home() {
  return (
    <>
      {/* 1. the point, then the picture */}
      <section className="container pt-14 md:pt-20">
        <h1 className="max-w-[13ch] text-[clamp(2.7rem,6.2vw,5.6rem)] font-bold leading-[1.0] tracking-[-0.035em] text-ink">Every harvest starts with a farmer.</h1>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <p className="max-w-[34rem] text-[1.2rem] leading-relaxed text-ink-soft">Finance, inputs, advice and a buyer for Bangladesh’s smallholder farmers, in one place.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/for-farmers/" className="btn-primary">
              Find your path
            </Link>
            <a href="#season" className="btn-ghost">
              See a season
            </a>
          </div>
        </div>
      </section>
      <div className="container mt-10 md:mt-14">
        <Photo
          name="advisory-field"
          eager
          alt="An iFarmer field officer and a farmer check a young rice crop together"
          className="aspect-[4/3] w-full rounded-[1.75rem] object-[50%_40%] sm:aspect-[16/9] lg:aspect-[21/9] lg:rounded-[2.25rem]"
        />
      </div>

      {/* 2. proof */}
      <section aria-label="iFarmer in numbers" className="container py-20 md:py-28">
        <dl className="grid gap-y-10 sm:grid-cols-3 sm:divide-x sm:divide-ink/10">
          {(['registeredFarmers', 'financeFacilitated', 'centers'] as const).map((id, i) => (
            <div key={id} className={i ? 'sm:pl-10' : 'sm:pr-10'}>
              <dd className="text-[clamp(2.4rem,4.4vw,3.8rem)] font-bold leading-none tracking-[-0.03em] text-field">{metrics[id].value}</dd>
              <dt className="mt-3 text-[1.05rem] text-ink-soft">{metrics[id].label}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-14 text-[0.95rem] text-ink-mute">
          Backed by{' '}
          <span className="font-semibold text-ink-soft">
            {backers
              .map((b) => b.name)
              .join(', ')
              .replace(/, ([^,]*)$/, ' and $1')}
          </span>
        </p>
      </section>

      {/* 3. the statement */}
      <section className="border-t border-ink/[0.07]">
        <div className="container py-20 md:py-28">
          <p className="max-w-[60rem] text-[clamp(1.6rem,3vw,2.5rem)] font-bold leading-[1.22] tracking-[-0.02em]">
            <span className="text-ink">One partner for the whole season.</span>{' '}
            <span className="text-ink/50">
              iFarmer finances smallholder farmers, brings them quality inputs and advice, and connects their harvest to buyers, through our apps and {metrics.centers.value} iFarmer Centers in{' '}
              {metrics.districts.value} districts.
            </span>
          </p>
        </div>
      </section>

      {/* 4. the season, one chapter per screen */}
      <section id="season" aria-labelledby="season-title" className="scroll-mt-24 bg-mint">
        <div className="container py-20 md:py-28">
          <h2 id="season-title" className="max-w-[18ch] text-[clamp(2rem,3.6vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em]">
            One season, from the first loan to a paid harvest.
          </h2>
          <ol className="mt-14 space-y-20 md:mt-20 md:space-y-28">
            {season.map((c, i) => (
              <li key={c.step} className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
                <Photo name={c.photo} alt={c.alt} sizes="(min-width: 768px) 50vw, 100vw" className={`aspect-[4/3] w-full rounded-[1.75rem] ${i % 2 ? 'md:order-2' : ''}`} />
                <div className={i % 2 ? 'md:order-1' : ''}>
                  <p className="text-sm font-semibold text-field">
                    <span className="tabular-nums">{c.step}</span>
                    <span className="mx-2 text-ink/25">/</span>
                    {c.service}
                  </p>
                  <h3 className="mt-3 text-[clamp(1.7rem,2.8vw,2.4rem)] font-bold leading-[1.1] tracking-[-0.025em]">{c.title}</h3>
                  <p className="mt-4 max-w-[30rem] text-[1.1rem] leading-relaxed text-ink-soft">{c.body}</p>
                  <Link href={c.href} className="mt-6 inline-block font-semibold text-field underline decoration-field/30 underline-offset-4 hover:decoration-field">
                    {c.step === '05' ? 'See our impact' : `More on ${c.service}`}
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. the apps */}
      <section aria-labelledby="apps-title" className="bg-teal text-white">
        <div className="container py-20 md:py-28">
          <h2 id="apps-title" className="max-w-[20ch] text-[clamp(2rem,3.6vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white">
            Five apps. One farmer’s season.
          </h2>
          <p className="mt-4 max-w-[34rem] text-[1.1rem] leading-relaxed text-white/70">Each person in the season has an app made for their part of it.</p>
          <div className="mt-14">
            <AppShowcase apps={showcase} />
          </div>
        </div>
      </section>

      {/* 6. one farmer */}
      <section aria-labelledby="story-title" className="container py-20 md:py-28">
        <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr] md:gap-16">
          <Photo name="maize-harvest" alt="Farmers harvesting maize" sizes="(min-width: 768px) 50vw, 100vw" className="aspect-[4/3] w-full rounded-[1.75rem]" />
          <div>
            <h2 id="story-title" className="text-sm font-semibold text-field">
              One farmer’s season
            </h2>
            <p className="mt-4 text-[clamp(1.5rem,2.6vw,2.1rem)] font-bold leading-[1.25] tracking-[-0.02em]">{storyLine}</p>
            <p className="mt-6 text-[1.05rem] font-semibold">{story.name}</p>
            <p className="text-ink-mute">{story.role}</p>
            <Link href="/impact/" className="mt-8 inline-block font-semibold text-field underline decoration-field/30 underline-offset-4 hover:decoration-field">
              More farmer stories
            </Link>
          </div>
        </div>
      </section>

      {/* 7. who it is for */}
      <section aria-labelledby="for-title" className="border-t border-ink/[0.07]">
        <div className="container py-20 md:py-28">
          <h2 id="for-title" className="text-[clamp(2rem,3.6vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em]">
            Where do you fit?
          </h2>
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {forYou.map((f) => (
              <li key={f.slug}>
                <Link href={`/${f.slug}/`} className="group block">
                  <Photo name={f.photo} alt={f.alt} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="aspect-[4/3] w-full rounded-[1.5rem]" />
                  <span className="mt-4 block text-[1.3rem] font-bold leading-tight group-hover:text-field">{f.a.name}</span>
                  <span className="mt-1 block text-ink-soft">{f.a.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 8. close */}
      <section className="bg-cream">
        <div className="container flex flex-col items-start gap-8 py-20 md:flex-row md:items-end md:justify-between md:py-24">
          <h2 className="max-w-[16ch] text-[clamp(2rem,3.6vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em]">Let’s reach more farmers together.</h2>
          <div className="flex flex-wrap gap-3">
            <Link href="/for-partners/" className="btn-primary">
              Partner with us
            </Link>
            <Link href="/apps/" className="btn-ghost">
              Get the apps
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
