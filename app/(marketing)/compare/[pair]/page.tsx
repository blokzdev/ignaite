import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { ArrowRight, Check, Minus } from "lucide-react";
import { GlowOrb } from "@/components/effects/glow-orb";
import { JsonLd } from "@/components/seo/json-ld";
import { ComparePicker } from "@/components/compare/compare-picker";
import { CompareTable } from "@/components/compare/compare-table";
import { ComparisonVerdict } from "@/components/tools/comparison-verdict";
import { buildMetadata, siteUrl } from "@/lib/seo";
import { alternativeApps } from "@/lib/apps";
import { COMPARE_MAX, buildCompareGroups, compareHref } from "@/lib/compare/compare-model";
import { CATEGORY_LABEL } from "@/lib/tools/category-labels";
import { categoryHref } from "@/lib/tools/facet-links";
import { buildPairSummary } from "@/lib/compare/pair-model";
import { monthYear } from "@/lib/specs/derive";
import { pairDescription, pairTitle } from "@/lib/seo-titles";
import { comparisonHref, comparisonPairs, resolvePairRoute } from "@/lib/tools/comparisons";
import { buildComparisonVerdict } from "@/lib/tools/verdict";
import type { App } from "@/types/app";

interface PageProps {
  params: Promise<{ pair: string }>;
}

// One static page per INDEXABLE head-to-head (lib/tools/comparisons.ts: the
// alternatives graph, gated on sourced spec coverage, demand-ranked, capped per
// wave) — a build-time projection over two live `App` records. SSG, zero client
// JS: re-verify an app and the comparison reflects it on the next build.
//
// Every other slug renders on demand and only ever redirects or 404s
// (resolvePairRoute — Map membership, NEVER splitting "-vs-", since an app slug
// can contain "vs"):
//   · the reversed spelling of an indexable pair → 308 to the canonical URL;
//   · a candidate pair without its own page (the thin pre-C2b set) → 307 into
//     the /compare tool pre-filled with both apps. Temporary on purpose: a pair
//     re-qualifies as /fill-specs fills its apps in, and a cached permanent
//     redirect would then loop against the tool's own curated-pair redirect;
//   · anything else → 404.
export const dynamicParams = true;

export function generateStaticParams() {
  return comparisonPairs().map((p) => ({ pair: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { pair } = await params;
  const route = resolvePairRoute(pair);
  if (route.kind !== "page") return buildMetadata({ title: "Compare", path: "/compare" });
  const { a, b } = route.pair;
  return buildMetadata({
    title: pairTitle(a, b, buildPairSummary(a, b).pricesAsOf),
    absoluteTitle: true,
    description: pairDescription(a, b),
    path: comparisonHref(a.slug, b.slug),
    // No per-pair OG yet — use the generated root card, like /category.
    ogImage: "/opengraph-image",
  });
}

function AppColumn({ app }: { app: App }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/[0.08] ring-inset">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-display text-2xl tracking-[-0.02em] text-[var(--color-ink)]">
          {app.name}
        </h2>
        <span className="font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
          {CATEGORY_LABEL[app.category]}
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">{app.tagline}</p>
      <Link
        href={`/apps/${app.slug}`}
        className="mt-4 inline-flex items-center gap-1.5 rounded font-mono text-[11px] tracking-[0.08em] text-[var(--color-accent)] uppercase underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
      >
        View {app.name}
        <ArrowRight aria-hidden className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function BriefColumn({ app }: { app: App }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/[0.08] ring-inset">
      <h3 className="text-display text-xl tracking-[-0.02em] text-[var(--color-ink)]">
        {app.name}
      </h3>
      {app.edge ? (
        <p className="mt-3 border-l-2 border-[var(--color-accent)] pl-3 text-sm leading-relaxed text-[var(--color-ink-soft)] italic">
          {app.edge}
        </p>
      ) : null}
      {app.pros?.length ? (
        <ul className="mt-4 space-y-1.5">
          {app.pros.map((pro) => (
            <li key={pro} className="flex gap-2 text-sm text-[var(--color-ink-soft)]">
              <Check
                aria-hidden
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-success)]"
              />
              <span>{pro}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {app.cons?.length ? (
        <ul className="mt-3 space-y-1.5">
          {app.cons.map((con) => (
            <li key={con} className="flex gap-2 text-sm text-[var(--color-ink-dim)]">
              <Minus aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{con}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export default async function ComparePage({ params }: PageProps) {
  const { pair } = await params;
  const route = resolvePairRoute(pair);
  if (route.kind === "canonical") permanentRedirect(route.href);
  if (route.kind === "tool") redirect(compareHref(route.slugs));
  if (route.kind === "none") notFound();

  const { a, b } = route.pair;
  const sameCat = a.category === b.category;
  const summary = buildPairSummary(a, b);
  const hasBrief = !!(
    a.edge ||
    a.pros?.length ||
    a.cons?.length ||
    b.edge ||
    b.pros?.length ||
    b.cons?.length
  );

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
              <Link
                href="/"
                className="rounded transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
              >
                Directory
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link
                href="/compare"
                className="rounded transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
              >
                Compare
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-[var(--color-ink)]">
              {a.name} vs {b.name}
            </li>
          </ol>
        </nav>

        <div className="max-w-3xl">
          <h1 className="text-display text-4xl tracking-[-0.02em] text-[var(--color-ink)] sm:text-5xl">
            {a.name} <span className="text-[var(--color-accent)]">vs</span> {b.name}
          </h1>
          <p className="mt-4 max-w-[68ch] text-base leading-relaxed text-[var(--color-ink-soft)] sm:text-lg">
            A side-by-side comparison of {a.name} and {b.name}
            {sameCat ? `, two ${CATEGORY_LABEL[a.category]} tools` : ""}, drawn from Ignaite&apos;s
            continuously-verified listings.
          </p>
          {summary.pricesAsOf ? (
            <p className="mt-3 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
              Prices verified{" "}
              <time dateTime={summary.pricesAsOf}>{monthYear(summary.pricesAsOf)}</time> ·{" "}
              {summary.sharedFacts} sourced facts compared
            </p>
          ) : null}
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <AppColumn app={a} />
          <AppColumn app={b} />
        </div>

        <section className="mt-12 max-w-3xl" aria-labelledby="glance-heading">
          <h2
            id="glance-heading"
            className="text-eyebrow font-mono text-[11px] tracking-[0.12em] text-[var(--color-ink-dim)] uppercase"
          >
            At a glance
          </h2>
          {summary.pricing.map((sentence) => (
            <p key={sentence} className="mt-3 text-base leading-relaxed text-[var(--color-ink)]">
              {sentence}
            </p>
          ))}
          {summary.lines.length > 0 ? (
            <dl className="mt-4 divide-y divide-white/[0.06] overflow-hidden rounded-2xl bg-white/[0.02] ring-1 ring-white/[0.06] ring-inset">
              {summary.lines.map((l) => (
                <div
                  key={l.id}
                  className="grid grid-cols-1 gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[9rem_minmax(0,1fr)]"
                >
                  <dt className="pt-0.5 font-mono text-[11px] tracking-[0.06em] text-[var(--color-ink-dim)] uppercase">
                    {l.label}
                  </dt>
                  <dd className="text-sm text-[var(--color-ink-soft)]">{l.text}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <p className="mt-3 font-mono text-[10px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
            Every fact is read from the vendor&apos;s own pages and dated in the table below ·{" "}
            <Link
              href="/methodology"
              className="underline decoration-white/15 underline-offset-2 transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
            >
              How we verify
            </Link>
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
            <ComparePicker
              selected={[a.slug, b.slug]}
              suggestions={[...alternativeApps(a), ...alternativeApps(b)]
                .filter((x) => x.slug !== a.slug && x.slug !== b.slug)
                .slice(0, 8)
                .map((x) => ({ slug: x.slug, name: x.name, category: x.category }))}
              max={COMPARE_MAX}
            />
          </div>
          <CompareTable
            apps={[a, b]}
            groups={buildCompareGroups([a, b])}
            removeHref={(slug) => compareHref([a.slug, b.slug].filter((s) => s !== slug))}
          />
        </section>

        {hasBrief ? (
          <section className="mt-12" aria-labelledby="brief-heading">
            <h2
              id="brief-heading"
              className="text-eyebrow mb-4 font-mono text-[11px] tracking-[0.12em] text-[var(--color-ink-dim)] uppercase"
            >
              The honest brief
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <BriefColumn app={a} />
              <BriefColumn app={b} />
            </div>
          </section>
        ) : null}

        <ComparisonVerdict verdict={buildComparisonVerdict(a, b)} />

        <div className="mt-12 flex flex-wrap gap-3">
          <Link
            href={`/apps/${a.slug}`}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white/[0.04] px-6 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink)] uppercase ring-1 ring-white/[0.08] transition-colors ring-inset hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
          >
            {a.name} details
            <ArrowRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
          <Link
            href={`/apps/${b.slug}`}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white/[0.04] px-6 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink)] uppercase ring-1 ring-white/[0.08] transition-colors ring-inset hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
          >
            {b.name} details
            <ArrowRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
          {sameCat ? (
            <Link
              href={categoryHref(a.category)}
              className="inline-flex h-11 items-center gap-2 rounded-full px-6 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
            >
              All {CATEGORY_LABEL[a.category]} apps
              <ArrowRight aria-hidden className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>
      </div>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `${a.name} vs ${b.name} — Ignaite`,
          url: `${siteUrl}${comparisonHref(a.slug, b.slug)}`,
          description: `A side-by-side comparison of ${a.name} and ${b.name} from Ignaite's AI-managed directory.`,
          isPartOf: { "@type": "WebSite", name: "Ignaite", url: siteUrl },
          // Exactly the two apps under comparison — the right altitude for crawl
          // coverage; no Review/FAQPage markup (we carry no review/Q&A data).
          hasPart: [a, b].map((x) => ({
            "@type": "SoftwareApplication",
            name: x.name,
            url: `${siteUrl}/apps/${x.slug}`,
            applicationCategory: CATEGORY_LABEL[x.category],
          })),
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Directory", item: siteUrl },
            { "@type": "ListItem", position: 2, name: "Compare", item: `${siteUrl}/compare` },
            {
              "@type": "ListItem",
              position: 3,
              name: `${a.name} vs ${b.name}`,
              item: `${siteUrl}${comparisonHref(a.slug, b.slug)}`,
            },
          ],
        }}
      />
    </div>
  );
}
