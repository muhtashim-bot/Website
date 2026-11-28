'use client';

/*
 * The apps, Mercury-style: a short list beside one sharp app screen. Choosing an app swaps the
 * screen; nothing moves on its own.
 */
import Link from 'next/link';
import { useState } from 'react';
import { Phone } from './PhoneScreens';

export type ShowcaseApp = { slug: string; name: string; who: string; line: string; screen: string };

export function AppShowcase({ apps }: { apps: ShowcaseApp[] }) {
  const [on, setOn] = useState(0);
  const app = apps[on];
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
      <ul role="tablist" aria-label="iFarmer apps" className="divide-y divide-white/10 border-y border-white/10">
        {apps.map((a, i) => (
          <li key={a.slug}>
            <button
              type="button"
              role="tab"
              id={`app-tab-${a.slug}`}
              aria-selected={i === on}
              aria-controls="app-panel"
              onClick={() => setOn(i)}
              className={`group flex w-full items-baseline justify-between gap-6 py-5 text-left transition-colors ${i === on ? 'text-white' : 'text-white/55 hover:text-white/85'}`}
            >
              <span>
                <span className="block text-[1.35rem] font-bold leading-tight">{a.name}</span>
                <span className={`mt-1 block text-[0.98rem] ${i === on ? 'text-white/75' : 'text-white/45'}`}>{a.line}</span>
              </span>
              <span className={`shrink-0 text-sm font-semibold ${i === on ? 'text-lime' : 'text-white/40'}`}>{a.who}</span>
            </button>
          </li>
        ))}
      </ul>

      <div id="app-panel" role="tabpanel" aria-labelledby={`app-tab-${app.slug}`} className="flex flex-col items-center">
        <div className="phone-still w-[min(17rem,70vw)]">
          <Phone screen={app.screen} />
        </div>
        <Link href={`/${app.slug}/`} className="mt-8 font-semibold text-lime underline decoration-lime/40 underline-offset-4 hover:decoration-lime">
          More about {app.name}
        </Link>
      </div>
    </div>
  );
}
