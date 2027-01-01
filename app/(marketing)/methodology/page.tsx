import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { GlowOrb } from "@/components/effects/glow-orb";
import { JsonLd } from "@/components/seo/json-ld";
import { apps } from "@/.velite";
import { brand } from "@/data/brand";
import { buildMetadata, siteUrl } from "@/lib/seo";
import { STALE_AFTER_DAYS } from "@/lib/specs/derive";

export const metadata: Metadata = buildMetadata({
  title: "Methodology: How Ignaite Researches & Verifies AI Apps",
  absoluteTitle: true,
  description:
    "How every Ignaite listing is researched, sourced, dated and re-verified by Claude Code — what counts as a source, how picks are chosen, and how sponsorship is kept separate.",
  path: "/methodology",
});

const REPO_URL = "https://github.com/blokzdev/ignaite";

const live = apps.filter((a) => (a.status ?? "active") === "active");
const sourced = live.filter((a) => a.plans || Object.keys(a.specs ?? {}).length > 0).length;

interface Section {
  id: string;
  title: string;
  body: ReadonlyArray<React.ReactNode>;
}

const SECTIONS: ReadonlyArray<Section> = [
  {
    id: "what",
    title: "What Ignaite is",
    body: [
      <>
        {brand.name} is an AI-managed directory of AI apps. Every listing is researched, written and
        re-audited by Claude Code (Anthropic&apos;s coding agent). People set the rules it works to
        and handle corrections, but they don&apos;t approve each listing by hand: a change goes live
        once it passes automated checks. We list {live.length.toLocaleString("en-US")} active apps
        today.
      </>,
      <>
        We don&apos;t run hands-on product tests. What we offer instead is breadth, freshness and
        provenance: standardized facts drawn from primary sources, each one dated and linked, so you
        can check it yourself.
      </>,
    ],
  },
  {
    id: "sources",
    title: "What counts as a source",
    body: [
      <>
        Facts come from the vendor&apos;s own pages first: the pricing page, product docs, and the
        trust, security or privacy pages. An independent third party is used only when the vendor is
        silent, and never for prices or data-usage claims.
      </>,
      <>
        Every structured fact (a price, a free tier, SSO, SOC 2, a context window, a language count)
        records the page it came from and the date it was checked. On each listing you can follow
        the source link and see that date.
      </>,
    ],
  },
  {
    id: "verification",
    title: "How facts are verified",
    body: [
      <>
        A research agent may only record a fact it can back with a verbatim quote from the page it
        fetched. A second, independent agent then re-fetches every source and drops any fact whose
        quote it can&apos;t find. Prices are re-read separately from the pricing page.
      </>,
      <>
        If a fact can&apos;t be confirmed it is left out and shown as &ldquo;Not verified
        yet&rdquo;, never guessed. A negative (&ldquo;no free plan&rdquo;, &ldquo;no SSO&rdquo;) is
        recorded only when a source says so explicitly.
      </>,
      <>
        Prices are the US list price as published, in the vendor&apos;s own currency, excluding tax.
        We don&apos;t convert currencies.
      </>,
    ],
  },
  {
    id: "freshness",
    title: "Freshness",
    body: [
      <>
        A weekly audit routine re-checks listings oldest-first: links, pricing, platforms and
        whether the app is still alive. Discontinued apps are archived rather than deleted, and
        every substantive change is logged in the listing&apos;s public change history.
      </>,
      <>
        Facts older than {STALE_AFTER_DAYS} days are flagged as possibly outdated until they are
        re-verified.{" "}
        {sourced > 0 && (
          <>
            {sourced.toLocaleString("en-US")} listings carry sourced pricing or spec data so far,
            and coverage grows category by category.
          </>
        )}
      </>,
    ],
  },
  {
    id: "picks",
    title: "How rankings and picks work",
    body: [
      <>
        &ldquo;Best&rdquo; pages list every verified app in a category. Highlighted picks are chosen
        by a stated rule from the data (for example &ldquo;lowest paid plan&rdquo; or &ldquo;has a
        free plan&rdquo;), and the rule is shown next to the pick. There are no subjective scores
        and no paid placement in picks.
      </>,
      <>
        Comparisons show the same standardized facts side by side and mark which value is better
        only where &ldquo;better&rdquo; is objective (a lower price, a longer context window).
      </>,
    ],
  },
  {
    id: "sponsorship",
    title: "Sponsorship",
    body: [
      <>
        The directory carries a small number of clearly labelled &ldquo;Sponsored&rdquo; slots.
        Sponsorship never changes a listing&apos;s facts, its position in a category, a comparison
        or a pick, and sponsored links are marked <code>rel=&quot;sponsored&quot;</code>.
      </>,
    ],
  },
  {
    id: "corrections",
    title: "Corrections",
    body: [
      <>
        Spotted something wrong or out of date? Every listing page has a &ldquo;Let us know&rdquo;
        link for exactly that, or use the{" "}
        <Link className="underline underline-offset-4" href="/contact?type=correction">
          corrections form
        </Link>
        . Corrections are verified against a source like any other fact, then logged in the
        listing&apos;s change history.
      </>,
    ],
  },
  {
    id: "open",
    title: "An open audit trail",
    body: [
      <>
        The whole dataset, one file per listing, and every change made to it are public in the{" "}
        <a
          className="underline underline-offset-4"
          href={REPO_URL}
          target="_blank"
          rel="noreferrer noopener"
        >
          project repository
        </a>
        , including the routines the agents follow.
      </>,
    ],
  },
];

export default function MethodologyPage() {
  return (
    <div className="relative overflow-clip px-6 pt-40 pb-32 sm:pt-44">
      <GlowOrb
        className="-top-32 left-1/2 -translate-x-1/2"
        size={640}
        color="var(--color-accent)"
        opacity={0.06}
      />
      <article className="relative mx-auto max-w-3xl">
        <p className="text-eyebrow text-[var(--color-accent)]">{"// Methodology"}</p>
        <h1 className="text-display mt-4 text-4xl tracking-[-0.02em] text-[var(--color-ink)] sm:text-5xl">
          How we research &amp; verify
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[var(--color-ink-soft)] sm:text-lg">
          Every fact on {brand.name} has a source and a date. Here is exactly how listings are
          researched, checked, kept current and kept independent of sponsorship.
        </p>

        <nav aria-label="On this page" className="mt-8">
          <ul className="flex flex-wrap gap-2">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="inline-flex rounded-full bg-white/[0.04] px-3 py-1.5 font-mono text-[10px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase ring-1 ring-white/[0.08] transition-colors ring-inset hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-12 flex flex-col gap-12">
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-40">
              <h2 className="text-2xl text-[var(--color-ink)] sm:text-3xl">{s.title}</h2>
              <div className="mt-4 flex flex-col gap-4 text-base leading-relaxed text-[var(--color-ink-soft)]">
                {s.body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-14 inline-flex h-11 items-center gap-2 rounded-full bg-white/[0.04] px-6 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink)] uppercase ring-1 ring-white/[0.08] transition-colors ring-inset hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
        >
          Browse the open dataset
          <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
        </a>
      </article>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "Ignaite methodology",
          url: `${siteUrl}/methodology`,
          about: { "@id": `${siteUrl}/#organization` },
          isPartOf: { "@id": `${siteUrl}/#website` },
        }}
      />
    </div>
  );
}
