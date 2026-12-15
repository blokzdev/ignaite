import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { GlowOrb } from "@/components/effects/glow-orb";
import { JsonLd } from "@/components/seo/json-ld";
import { CompareTable } from "@/components/compare/compare-table";
import { buildMetadata, siteUrl } from "@/lib/seo";
import { COMPARE_MAX, buildCompareGroups, compareHref } from "@/lib/compare/compare-model";
import { CATEGORY_LABEL } from "@/lib/tools/category-labels";
import { categoryHref } from "@/lib/tools/facet-links";
import { monthYear, pricingSentence, sharedFactCount, sourceById } from "@/lib/specs/derive";
import { alternativesDescription, alternativesTitle } from "@/lib/seo-titles";
import {
  alternativesHref,
  alternativesPages,
  comparisonHref,
  curatedPair,
  getAlternativesPage,
} from "@/lib/tools/comparisons";
import type { App } from "@/types/app";

interface PageProps {
  params: Promise<{ slug: string }>;
}

// /apps/<slug>/alternatives — "N <Name> alternatives compared" (Iteration 13 · F).
// One SSG page per app whose graph neighbours pass the pair-page data gate at
// least ALT_PAGE_MIN times (lib/tools/comparisons.ts), so every page carries a
// real sourced side-by-side rather than a templated list. Pure RSC, zero client
// JS; the set grows on its own as /fill-specs covers more categories.
export const dynamicParams = false;

export function generateStaticParams() {
  return alternativesPages().map((p) => ({ slug: p.app.slug }));
}

const pricedAt = (a: App) => (a.plans ? sourceById(a, a.plans.src)?.asOf : undefined);

function pricesAsOf(list: ReadonlyArray<App>): string | null {
  const dates = list.map(pricedAt).filter((d): d is string => !!d);
  return dates.length ? dates.sort().at(-1)! : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = getAlternativesPage(slug);
  if (!page) return {};
  const { app, alternatives } = page;
  return buildMetadata({
    title: alternativesTitle(app, alternatives.length, pricesAsOf([app, ...alternatives])),
    absoluteTitle: true,
    description: alternativesDescription(app, alternatives),
    path: alternativesHref(app.slug),
    ogImage: `/apps/${app.slug}/opengraph-image`,
  });
}

const linkCls =
  "rounded underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none";

function AlternativeCard({ app, alt, rank }: { app: App; alt: App; rank: number }) {
  const pair = curatedPair(app.slug, alt.slug);
  const vsHref = pair
    ? comparisonHref(pair.a.slug, pair.b.slug)
    : compareHref([app.slug, alt.slug]);
  const price = pricingSentence(alt);
  return (
    <li className="rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/[0.08] ring-inset">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-display text-xl tracking-[-0.02em] text-[var(--color-ink)]">
          <span className="mr-2 font-mono text-xs text-[var(--color-ink-dim)] not-italic">
            {rank}.
          </span>
          {alt.name}
        </h3>
        <span className="shrink-0 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
          {CATEGORY_LABEL[alt.category]}
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">{alt.tagline}</p>
      {alt.edge ? (
        <p className="mt-3 border-l-2 border-[var(--color-accent)] pl-3 text-sm leading-relaxed text-[var(--color-ink-soft)] italic">
          {alt.edge}
        </p>
      ) : null}
      {price ? (
        <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink)]">{price}</p>
      ) : null}
      <p className="mt-2 font-mono text-[10px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
        {sharedFactCount(app, alt)} sourced facts in common with {app.name}
      </p>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] tracking-[0.08em] uppercase">
        <Link href={vsHref} className={`${linkCls} text-[var(--color-accent)]`}>
          {app.name} vs {alt.name}
        </Link>
        <Link
          href={`/apps/${alt.slug}`}
          className={`${linkCls} inline-flex items-center gap-1 text-[var(--color-ink-soft)]`}
        >
          {alt.name} details
          <ArrowRight aria-hidden className="h-3.5 w-3.5" />
        </Link>
      </div>
    </li>
  );
}

export default async function AlternativesPage({ params }: PageProps) {
  const { slug } = await params;
  const page = getAlternativesPage(slug);
  if (!page) notFound();
  const { app, alternatives } = page;
  const asOf = pricesAsOf([app, ...alternatives]);
  // The side-by-side is the app + its top alternatives, at the tool's width.
  const tableApps = [app, ...alternatives].slice(0, COMPARE_MAX);
  const url = `${siteUrl}${alternativesHref(app.slug)}`;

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
          <ol className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
            <li>
              <Link href="/" className={`${linkCls} hover:text-[var(--color-ink)]`}>
                Directory
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link
                href={`/apps/${app.slug}`}
                className={`${linkCls} hover:text-[var(--color-ink)]`}
              >
                {app.name}
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-[var(--color-ink)]">
              Alternatives
            </li>
          </ol>
        </nav>

        <div className="max-w-3xl">
          <h1 className="text-display text-4xl tracking-[-0.02em] text-[var(--color-ink)] sm:text-5xl">
            {alternatives.length} {app.name}{" "}
            <span className="text-[var(--color-accent)]">alternatives</span>
          </h1>
          <p className="mt-4 max-w-[68ch] text-base leading-relaxed text-[var(--color-ink-soft)] sm:text-lg">
            The tools most often weighed against {app.name}, compared on price, free plan and
            features — each one carries sourced, dated facts from its vendor&apos;s own pages, so
            the side-by-side below says something a list can&apos;t.
          </p>
          {pricingSentence(app) ? (
            <p className="mt-3 text-base leading-relaxed text-[var(--color-ink)]">
              {pricingSentence(app)}
            </p>
          ) : null}
          {asOf ? (
            <p className="mt-3 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
              Prices verified <time dateTime={asOf}>{monthYear(asOf)}</time> ·{" "}
              <Link href="/methodology" className={`${linkCls} hover:text-[var(--color-ink)]`}>
                How we verify
              </Link>
            </p>
          ) : null}
        </div>

        <section className="mt-12" aria-labelledby="alts-heading">
          <h2
            id="alts-heading"
            className="text-eyebrow mb-4 font-mono text-[11px] tracking-[0.12em] text-[var(--color-ink-dim)] uppercase"
          >
            The alternatives
          </h2>
          <ol className="grid gap-4 sm:grid-cols-2">
            {alternatives.map((alt, i) => (
              <AlternativeCard key={alt.slug} app={app} alt={alt} rank={i + 1} />
            ))}
          </ol>
          <p className="mt-3 font-mono text-[10px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
            Order: {app.name}&apos;s curated alternatives first, then by sourced facts in common.
            Sponsorship never affects inclusion or order.
          </p>
        </section>

        <section className="mt-12" aria-labelledby="spec-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
            <h2
              id="spec-heading"
              className="text-eyebrow font-mono text-[11px] tracking-[0.12em] text-[var(--color-ink-dim)] uppercase"
            >
              Side by side
            </h2>
            <Link
              href={compareHref(tableApps.map((a) => a.slug))}
              className={`${linkCls} font-mono text-[11px] tracking-[0.08em] text-[var(--color-accent)] uppercase`}
            >
              Open in the Compare tool →
            </Link>
          </div>
          <CompareTable
            apps={tableApps}
            groups={buildCompareGroups(tableApps)}
            removeHref={(s) => compareHref(tableApps.map((a) => a.slug).filter((x) => x !== s))}
          />
        </section>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link
            href={`/apps/${app.slug}`}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white/[0.04] px-6 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink)] uppercase ring-1 ring-white/[0.08] transition-colors ring-inset hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
          >
            {app.name} details
            <ArrowRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
          <Link
            href={categoryHref(app.category)}
            className="inline-flex h-11 items-center gap-2 rounded-full px-6 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
          >
            All {CATEGORY_LABEL[app.category]} apps
            <ArrowRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `${app.name} alternatives — Ignaite`,
          url,
          description: alternativesDescription(app, alternatives),
          isPartOf: { "@type": "WebSite", name: "Ignaite", url: siteUrl },
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: alternatives.length,
            itemListElement: alternatives.map((alt, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: alt.name,
              url: `${siteUrl}/apps/${alt.slug}`,
            })),
          },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Directory", item: siteUrl },
            {
              "@type": "ListItem",
              position: 2,
              name: app.name,
              item: `${siteUrl}/apps/${app.slug}`,
            },
            { "@type": "ListItem", position: 3, name: "Alternatives", item: url },
          ],
        }}
      />
    </div>
  );
}
