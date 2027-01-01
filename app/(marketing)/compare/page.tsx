import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { GlowOrb } from "@/components/effects/glow-orb";
import { JsonLd } from "@/components/seo/json-ld";
import { ComparePicker, type CompareSuggestion } from "@/components/compare/compare-picker";
import { CompareTable } from "@/components/compare/compare-table";
import { ComparisonVerdict } from "@/components/tools/comparison-verdict";
import { alternativeApps, getApp, listApps } from "@/lib/apps";
import {
  COMPARE_MAX,
  buildCompareGroups,
  compareHref,
  joinNames,
  parseCompareSlugs,
} from "@/lib/compare/compare-model";
import { buildMetadata, siteUrl } from "@/lib/seo";
import { CATEGORY_LABEL } from "@/lib/tools/category-labels";
import { categoryHref } from "@/lib/tools/facet-links";
import { comparisonHref, curatedPair, popularPairs } from "@/lib/tools/comparisons";
import { topCategories } from "@/lib/tools/category-stats";
import { buildComparisonVerdict } from "@/lib/tools/verdict";
import type { App } from "@/types/app";

interface PageProps {
  searchParams: Promise<{ apps?: string | string[] }>;
}

const POPULAR = 24;

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const slugs = parseCompareSlugs((await searchParams).apps);
  const base = buildMetadata({
    title: "Compare AI Apps Side by Side: Pricing, Features & Specs",
    absoluteTitle: true,
    description:
      "Compare up to 4 AI apps side by side — pricing, free plans, license, hosting, platforms and sourced specs, from Ignaite's continuously verified directory.",
    path: "/compare",
    ogImage: "/opengraph-image",
  });
  if (slugs.length === 0) return base;
  // A specific selection is a tool state, not a page: keep it out of the index
  // (canonical stays /compare). Curated pairs have their own indexable URLs.
  const names = slugs.map((s) => getApp(s)?.name ?? s);
  return {
    ...base,
    title: `${names.join(" vs ")} | Ignaite`,
    robots: { index: false, follow: true },
  };
}

/** Suggestions for the picker: the selected apps' curated alternatives first,
 *  then same-category apps (featured first). Small, server-computed list. */
function suggestionsFor(selected: ReadonlyArray<App>): CompareSuggestion[] {
  const taken = new Set(selected.map((a) => a.slug));
  const out: CompareSuggestion[] = [];
  const push = (a: App) => {
    if (taken.has(a.slug) || out.some((o) => o.slug === a.slug)) return;
    out.push({ slug: a.slug, name: a.name, category: a.category });
  };
  for (const a of selected) alternativeApps(a).forEach(push);
  const cats = new Set(selected.map((a) => a.category));
  const live = listApps().filter((a) => (a.status ?? "active") === "active");
  live.filter((a) => cats.has(a.category) && a.featured).forEach(push);
  live.filter((a) => cats.has(a.category)).forEach(push);
  if (selected.length === 0) {
    popularPairs(12).forEach((p) => {
      push(p.a);
      push(p.b);
    });
  }
  return out.slice(0, 12);
}

export default async function ComparePage({ searchParams }: PageProps) {
  const slugs = parseCompareSlugs((await searchParams).apps);
  // Exactly two apps that form a curated head-to-head → its canonical page.
  if (slugs.length === 2) {
    const pair = curatedPair(slugs[0], slugs[1]);
    if (pair) redirect(comparisonHref(pair.a.slug, pair.b.slug));
  }
  const apps = slugs.map((s) => getApp(s)).filter((a): a is App => !!a);
  const removeHref = (slug: string) => compareHref(slugs.filter((s) => s !== slug));

  return (
    <div className="relative overflow-clip px-6 pt-40 pb-32 sm:pt-44">
      <GlowOrb
        className="-top-32 left-1/2 -translate-x-1/2"
        size={640}
        color="var(--color-accent)"
        opacity={0.06}
      />
      <div className="container-site relative">
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
            <li>
              <Link
                href="/"
                className="rounded transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
              >
                Directory
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-[var(--color-ink)]">
              Compare
            </li>
          </ol>
        </nav>

        <div className="max-w-3xl">
          <h1 className="text-display text-4xl tracking-[-0.02em] text-[var(--color-ink)] sm:text-5xl">
            {apps.length >= 2 ? (
              <>
                {apps.map((a, i) => (
                  <span key={a.slug}>
                    {i > 0 ? <span className="text-[var(--color-accent)]"> vs </span> : null}
                    {a.name}
                  </span>
                ))}
              </>
            ) : (
              <>
                Compare <span className="text-[var(--color-accent)]">AI apps</span>
              </>
            )}
          </h1>
          <p className="mt-4 max-w-[68ch] text-base leading-relaxed text-[var(--color-ink-soft)] sm:text-lg">
            {apps.length >= 2
              ? `${joinNames(apps.map((a) => a.name))} side by side — pricing, plans, license, hosting and sourced specs, from listings Claude Code keeps verified.`
              : apps.length === 1
                ? `Add up to ${COMPARE_MAX - 1} more apps to compare with ${apps[0].name}.`
                : `Pick up to ${COMPARE_MAX} apps and see them side by side — pricing, free plans, license, hosting and sourced specs. Every fact links to its source and date.`}
          </p>
          <div className="mt-6">
            <ComparePicker selected={slugs} suggestions={suggestionsFor(apps)} max={COMPARE_MAX} />
          </div>
        </div>

        {apps.length >= 1 ? (
          <section className="mt-12" aria-label="Comparison">
            <CompareTable apps={apps} groups={buildCompareGroups(apps)} removeHref={removeHref} />
            <p className="mt-4 text-xs text-[var(--color-ink-dim)]">
              ✓ marks the better value where it&apos;s objective (lower price, more languages, has
              the feature). &ldquo;Not verified yet&rdquo; means we haven&apos;t confirmed it from a
              source, not that the app lacks it.{" "}
              <Link href="/methodology" className="underline underline-offset-2">
                How we verify
              </Link>
            </p>
          </section>
        ) : null}

        {apps.length === 2 ? (
          <ComparisonVerdict verdict={buildComparisonVerdict(apps[0], apps[1])} />
        ) : null}

        {apps.length === 0 ? <CompareHub /> : null}
      </div>

      {apps.length === 0 ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Compare AI apps",
            url: `${siteUrl}/compare`,
            isPartOf: { "@id": `${siteUrl}/#website` },
          }}
        />
      ) : null}
    </div>
  );
}

function CompareHub() {
  const pairs = popularPairs(POPULAR);
  return (
    <div className="mt-16 grid gap-14 lg:grid-cols-[1.4fr_1fr]">
      <section aria-labelledby="popular-heading">
        <h2
          id="popular-heading"
          className="text-display text-2xl tracking-[-0.02em] text-[var(--color-ink)]"
        >
          Popular head-to-heads
        </h2>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {pairs.map((p) => (
            <li key={p.slug}>
              <Link
                href={comparisonHref(p.a.slug, p.b.slug)}
                className="group flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] px-4 py-3 text-sm text-[var(--color-ink-soft)] ring-1 ring-white/[0.06] transition-colors ring-inset hover:bg-white/[0.06] hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
              >
                <span>
                  {p.a.name} <span className="text-[var(--color-ink-dim)]">vs</span> {p.b.name}
                </span>
                <ArrowRight
                  aria-hidden
                  className="size-3.5 shrink-0 opacity-50 group-hover:opacity-100"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="by-category-heading">
        <h2
          id="by-category-heading"
          className="text-display text-2xl tracking-[-0.02em] text-[var(--color-ink)]"
        >
          Compare within a category
        </h2>
        <ul className="mt-5 flex flex-wrap gap-2">
          {topCategories(24).map(({ category, count }) => (
            <li key={category}>
              <Link
                href={categoryHref(category)}
                className="inline-flex items-center gap-2 rounded-full bg-white/[0.04] px-3.5 py-1.5 font-mono text-[11px] tracking-[0.06em] text-[var(--color-ink-soft)] uppercase ring-1 ring-white/[0.08] transition-colors ring-inset hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
              >
                {CATEGORY_LABEL[category]}
                <span className="text-[var(--color-ink-dim)]">{count}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/categories"
              className="inline-flex items-center rounded-full px-3.5 py-1.5 font-mono text-[11px] tracking-[0.06em] text-[var(--color-accent)] uppercase"
            >
              All categories →
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
