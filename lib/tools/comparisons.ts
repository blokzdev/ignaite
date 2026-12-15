import { apps } from "@/.velite";
import type { App, AppCategory } from "@/types/app";
import { CATEGORY_LABEL } from "@/lib/tools/category-labels";
import { featureCoverage, sharedFactCount } from "@/lib/specs/derive";

// The Comparisons engine — a build-time PROJECTION over the verified corpus, no
// new entity. A candidate head-to-head is a pair (A, B) where one app lists the
// other in its editorial `alternatives` set (the hand-picked "evaluate this
// instead" graph) and both apps are active. `alternatives` is treated as
// UNDIRECTED (A→B or B→A both yield the pair) and the pair is deduped to a
// single canonical URL.
//
// Only a GATED, demand-ranked subset gets an indexable /compare/<a>-vs-<b> page
// (Iteration 13 · C2b): both apps must carry enough sourced spec data for the
// page to say something no other page says (PAIR_MIN_FEATURE_COVERAGE +
// PAIR_MIN_SHARED_FACTS), and the set is capped per wave (PAIR_WAVE_CAP) —
// comparison pages are where scaled-content risk is highest, so they grow as
// /fill-specs covers more categories and GSC shows them earning impressions.
// Every other graph pair is "retired": its URL redirects into the /compare
// tool pre-filled with the two apps (noindex), so no inbound link breaks.
//
// Cross-category curated pairs (an IDE vs a CLI agent) are kept on purpose; they
// are the most useful head-to-heads and a shared-category gate would wrongly drop
// them.
//
// Imports @/.velite, so this module is BUILD-TIME ONLY — never pull it into a
// client component (it would drag the full dataset into the bundle).

/** Both apps must have ≥ this share of their primary category's FEATURE facts
 *  (core + category attributes, plans counted as one) filled. */
export const PAIR_MIN_FEATURE_COVERAGE = 0.6;
/** …and ≥ this many facts in common, so the side-by-side has real rows. */
export const PAIR_MIN_SHARED_FACTS = 8;
/** Indexable pairs per wave, highest demand first. Raising it is the "next
 *  wave" decision (BACKLOG: pair prune & expansion review). */
export const PAIR_WAVE_CAP = 150;

const isActive = (a: App) => (a.status ?? "active") === "active";

export interface ComparisonPair {
  /** Canonical pair slug: `${slugA}-vs-${slugB}` with slugA < slugB lexically. */
  readonly slug: string;
  /** The two apps in canonical (lexicographic-slug) order. */
  readonly a: App;
  readonly b: App;
}

/** Canonical pair slug — lexicographic so (A,B) and (B,A) collapse to one URL.
 *  Pair slugs are validated by Set membership, never by splitting on "-vs-"
 *  (a real app slug can contain "vs"), so this encoding only has to be stable. */
export function comparisonSlug(slugA: string, slugB: string): string {
  return slugA < slugB ? `${slugA}-vs-${slugB}` : `${slugB}-vs-${slugA}`;
}

/** The comparison route for two app slugs (order-independent). */
export function comparisonHref(slugA: string, slugB: string): string {
  return `/compare/${comparisonSlug(slugA, slugB)}`;
}

const bySlug = new Map(apps.map((a) => [a.slug, a] as const));

// Build the candidate-pair graph once at module load (build time). The complete()
// hook already guarantees every `alternatives` slug exists and isn't a self-ref,
// so the only extra guard here is liveness (an alternative can point at an app
// that was later archived — those pairs drop out automatically).
const GRAPH: ReadonlyMap<string, ComparisonPair> = (() => {
  const pairs = new Map<string, ComparisonPair>();
  for (const app of apps) {
    if (!isActive(app)) continue;
    for (const altSlug of app.alternatives ?? []) {
      const alt = bySlug.get(altSlug);
      if (!alt || !isActive(alt)) continue;
      const [a, b] = app.slug < alt.slug ? [app, alt] : [alt, app];
      const slug = `${a.slug}-vs-${b.slug}`;
      if (!pairs.has(slug)) pairs.set(slug, { slug, a, b });
    }
  }
  return pairs;
})();

// ── Demand ranking ────────────────────────────────────────────────────────────
// How often an app is named as someone else's alternative is the best demand
// proxy we have in-corpus (the most-compared tools are the ones people search
// "X vs Y" for). A pair's score is both apps' in-degree, plus a bonus when each
// lists the other (a mutual, editorially-confirmed head-to-head).
const IN_DEGREE: ReadonlyMap<string, number> = (() => {
  const deg = new Map<string, number>();
  for (const app of apps) {
    if (!isActive(app)) continue;
    for (const alt of app.alternatives ?? []) deg.set(alt, (deg.get(alt) ?? 0) + 1);
  }
  return deg;
})();

const isMutual = (p: ComparisonPair) =>
  (p.a.alternatives ?? []).includes(p.b.slug) && (p.b.alternatives ?? []).includes(p.a.slug);

export function pairDemandScore(p: ComparisonPair): number {
  return (IN_DEGREE.get(p.a.slug) ?? 0) + (IN_DEGREE.get(p.b.slug) ?? 0) + (isMutual(p) ? 10 : 0);
}

const byDemand = (x: ComparisonPair, y: ComparisonPair) =>
  pairDemandScore(y) - pairDemandScore(x) || x.slug.localeCompare(y.slug);

/** Whether a candidate pair carries enough sourced data for its own page. */
export function passesPairGate(p: Pick<ComparisonPair, "a" | "b">): boolean {
  return (
    featureCoverage(p.a, p.a.category) >= PAIR_MIN_FEATURE_COVERAGE &&
    featureCoverage(p.b, p.b.category) >= PAIR_MIN_FEATURE_COVERAGE &&
    sharedFactCount(p.a, p.b) >= PAIR_MIN_SHARED_FACTS
  );
}

// The indexable set: gated, then the top PAIR_WAVE_CAP by demand.
const PAIRS: ReadonlyMap<string, ComparisonPair> = new Map(
  [...GRAPH.values()]
    .filter(passesPairGate)
    .sort(byDemand)
    .slice(0, PAIR_WAVE_CAP)
    .map((p) => [p.slug, p] as const),
);

/** Every indexable comparison pair (canonical, deduped). Drives generateStaticParams. */
export function comparisonPairs(): ReadonlyArray<ComparisonPair> {
  return [...PAIRS.values()];
}

/** Whether a pair slug maps to a real eligible comparison — the route + OG guard. */
export function isComparisonPair(pairSlug: string): boolean {
  return PAIRS.has(pairSlug);
}

/** Resolve a pair slug to its two apps in canonical order (undefined if not eligible). */
export function getComparison(pairSlug: string): ComparisonPair | undefined {
  return PAIRS.get(pairSlug);
}

/** The eligible comparisons that include a given app — powers the per-app
 *  "Compare with…" rail (Chunk Y) and the hub grouping. */
export function comparisonsForApp(slug: string): ReadonlyArray<ComparisonPair> {
  return [...PAIRS.values()].filter((p) => p.a.slug === slug || p.b.slug === slug);
}

export interface ComparisonGroup {
  readonly category: AppCategory;
  readonly label: string;
  readonly pairs: ReadonlyArray<ComparisonPair>;
}

/** Same-primary-category comparisons, grouped by that category (for the hub).
 *  Only pairs whose BOTH apps share a primary `category` — the cleanest,
 *  most scannable browse axis. Groups sorted by size desc, then label. */
export function sameCategoryGroups(): ReadonlyArray<ComparisonGroup> {
  const byCat = new Map<AppCategory, ComparisonPair[]>();
  for (const p of PAIRS.values()) {
    if (p.a.category !== p.b.category) continue;
    const list = byCat.get(p.a.category) ?? [];
    list.push(p);
    byCat.set(p.a.category, list);
  }
  return [...byCat.entries()]
    .map(([category, pairs]) => ({
      category,
      label: CATEGORY_LABEL[category],
      pairs: [...pairs].sort((x, y) => x.slug.localeCompare(y.slug)),
    }))
    .sort((x, y) => y.pairs.length - x.pairs.length || x.label.localeCompare(y.label));
}

/** Curated cross-category comparisons (different primary categories) — kept on
 *  purpose (IDE vs CLI agent, etc.); surfaced as their own hub section. */
export function crossCategoryPairs(): ReadonlyArray<ComparisonPair> {
  return [...PAIRS.values()]
    .filter((p) => p.a.category !== p.b.category)
    .sort((x, y) => x.slug.localeCompare(y.slug));
}

/** Total eligible comparison count (for hub copy + provenance). */
export function comparisonCount(): number {
  return PAIRS.size;
}

/** The most in-demand curated pairs, highest score first. */
export function popularPairs(limit: number): ReadonlyArray<ComparisonPair> {
  return [...PAIRS.values()].sort(byDemand).slice(0, limit);
}

/** The curated pair for two slugs, in either order (undefined if not curated). */
export function curatedPair(slugA: string, slugB: string): ComparisonPair | undefined {
  return PAIRS.get(comparisonSlug(slugA, slugB));
}

/** Canonical slug → the two apps, for EVERY candidate pair in either order —
 *  the lookup behind the pair route's redirects. */
const ANY_ORDER: ReadonlyMap<string, ComparisonPair> = (() => {
  const m = new Map<string, ComparisonPair>();
  for (const p of GRAPH.values()) {
    m.set(p.slug, p);
    m.set(`${p.b.slug}-vs-${p.a.slug}`, p);
  }
  return m;
})();

export type PairRoute =
  | { readonly kind: "page"; readonly pair: ComparisonPair }
  /** The reversed spelling of an indexable pair → its canonical URL (permanent). */
  | { readonly kind: "canonical"; readonly href: string }
  /** A candidate pair without its own page → the /compare tool pre-filled
   *  (temporary: the pair re-qualifies once its apps' spec data fills in). */
  | { readonly kind: "tool"; readonly slugs: readonly [string, string] }
  | { readonly kind: "none" };

/** How the /compare/[pair] route answers a slug. Resolved by Map membership,
 *  never by splitting on "-vs-" (an app slug can contain "vs"). */
export function resolvePairRoute(pairSlug: string): PairRoute {
  const page = PAIRS.get(pairSlug);
  if (page) return { kind: "page", pair: page };
  const p = ANY_ORDER.get(pairSlug);
  if (!p) return { kind: "none" };
  if (PAIRS.has(p.slug)) return { kind: "canonical", href: comparisonHref(p.a.slug, p.b.slug) };
  return { kind: "tool", slugs: [p.a.slug, p.b.slug] };
}

/** Candidate pairs in the alternatives graph (indexable + retired) — for stats. */
export function candidatePairCount(): number {
  return GRAPH.size;
}

// ── Alternatives pages (Iteration 13 · F) ─────────────────────────────────────
// /apps/<slug>/alternatives — "N <Name> alternatives compared". Built only where
// the page can carry real comparison data: the app's undirected graph
// neighbours (its own curated `alternatives` + every app that names it as one),
// each passing the SAME gate as an indexable pair page against it, and at least
// ALT_PAGE_MIN of them. Grows automatically as /fill-specs covers categories.

/** Minimum gated alternatives for an app to get its own alternatives page. */
export const ALT_PAGE_MIN = 4;
/** Alternatives listed per page (highest-signal first). */
export const ALT_PAGE_MAX = 8;

const NEIGHBOURS: ReadonlyMap<string, ReadonlyArray<App>> = (() => {
  const m = new Map<string, App[]>();
  for (const p of GRAPH.values()) {
    m.set(p.a.slug, [...(m.get(p.a.slug) ?? []), p.b]);
    m.set(p.b.slug, [...(m.get(p.b.slug) ?? []), p.a]);
  }
  return m;
})();

/** The app's gated alternatives: its own curated picks first (in their curated
 *  order), then apps that name it, by shared sourced facts — capped. */
function gatedAlternatives(app: App): ReadonlyArray<App> {
  const own = app.alternatives ?? [];
  const rank = (x: App) => {
    const i = own.indexOf(x.slug);
    return i === -1 ? own.length : i;
  };
  return (NEIGHBOURS.get(app.slug) ?? [])
    .filter((alt) => passesPairGate({ a: app, b: alt }))
    .sort(
      (x, y) =>
        rank(x) - rank(y) ||
        sharedFactCount(app, y) - sharedFactCount(app, x) ||
        x.slug.localeCompare(y.slug),
    )
    .slice(0, ALT_PAGE_MAX);
}

const ALT_PAGES: ReadonlyMap<string, { app: App; alternatives: ReadonlyArray<App> }> = new Map(
  apps
    .filter(isActive)
    .map((app) => ({ app, alternatives: gatedAlternatives(app) }))
    .filter((e) => e.alternatives.length >= ALT_PAGE_MIN)
    .map((e) => [e.app.slug, e] as const),
);

/** Every app with an alternatives page — drives generateStaticParams + sitemap. */
export function alternativesPages(): ReadonlyArray<{
  app: App;
  alternatives: ReadonlyArray<App>;
}> {
  return [...ALT_PAGES.values()];
}

/** The alternatives page for an app slug (undefined when it doesn't qualify). */
export function getAlternativesPage(
  slug: string,
): { app: App; alternatives: ReadonlyArray<App> } | undefined {
  return ALT_PAGES.get(slug);
}

/** The alternatives-page route for an app slug. */
export const alternativesHref = (slug: string) => `/apps/${slug}/alternatives`;
