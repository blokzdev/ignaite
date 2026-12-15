import Link from "next/link";
import { ArrowRight, GitCompareArrows } from "lucide-react";
import type { App } from "@/types/app";
import { COMPARE_MAX, compareHref } from "@/lib/compare/compare-model";
import {
  alternativesHref,
  comparisonHref,
  curatedPair,
  getAlternativesPage,
} from "@/lib/tools/comparisons";

/**
 * "Compare Cursor with …" — one-tap head-to-heads from a listing page. Each chip
 * goes to the curated "X vs Y" page when one exists, otherwise straight into the
 * /compare tool; "Compare all" opens the tool with the app + its alternatives,
 * and — where the app has one — a link to its gated alternatives page.
 * Pure RSC.
 */
export function CompareWith({ app, others }: Readonly<{ app: App; others: ReadonlyArray<App> }>) {
  if (others.length === 0) return null;
  const all = [app.slug, ...others.map((o) => o.slug)].slice(0, COMPARE_MAX);
  const altPage = getAlternativesPage(app.slug);
  return (
    <section aria-labelledby="compare-with-heading" className="mt-16">
      <h2
        id="compare-with-heading"
        className="flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-[var(--color-ink-dim)] uppercase"
      >
        <GitCompareArrows aria-hidden className="size-3.5 text-[var(--color-accent)]" />
        Compare {app.name} with
      </h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {others.map((o) => {
          const pair = curatedPair(app.slug, o.slug);
          const href = pair
            ? comparisonHref(pair.a.slug, pair.b.slug)
            : compareHref([app.slug, o.slug]);
          return (
            <li key={o.slug}>
              <Link
                href={href}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/[0.04] px-4 text-sm text-[var(--color-ink-soft)] ring-1 ring-white/[0.08] transition-colors ring-inset hover:bg-white/[0.08] hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
              >
                <span className="text-[var(--color-ink-dim)]">{app.name} vs</span> {o.name}
              </Link>
            </li>
          );
        })}
        {all.length > 2 ? (
          <li>
            <Link
              href={compareHref(all)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 font-mono text-[11px] tracking-[0.08em] text-[var(--color-accent)] uppercase transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
            >
              Compare all {all.length}
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </li>
        ) : null}
        {altPage ? (
          <li>
            <Link
              href={alternativesHref(app.slug)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 font-mono text-[11px] tracking-[0.08em] text-[var(--color-accent)] uppercase transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
            >
              {altPage.alternatives.length} {app.name} alternatives compared
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
