import Link from "next/link";
import { ArrowRight, GitCompareArrows } from "lucide-react";
import type { CategoryPick } from "@/lib/specs/category-model";
import { compareHref } from "@/lib/compare/compare-model";

/**
 * Rule-labelled quick picks. Each card states the objective rule that selected
 * the app — no adjectives, no paid placement. Pure RSC.
 */
export function CategoryPicks({ picks }: Readonly<{ picks: ReadonlyArray<CategoryPick> }>) {
  if (picks.length < 2) return null;
  return (
    <section aria-labelledby="picks-heading" className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2
          id="picks-heading"
          className="text-display text-2xl tracking-[-0.02em] text-[var(--color-ink)]"
        >
          Quick picks
        </h2>
        <Link
          href={compareHref(picks.map((p) => p.app.slug))}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.08em] text-[var(--color-accent)] uppercase transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
        >
          <GitCompareArrows aria-hidden className="size-3.5" />
          Compare these {picks.length}
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </div>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {picks.map((p) => (
          <li
            key={p.id}
            className="flex flex-col rounded-2xl bg-white/[0.03] p-5 ring-1 ring-white/[0.06] ring-inset"
          >
            <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--color-accent)] uppercase">
              {p.title}
            </p>
            <Link
              href={`/apps/${p.app.slug}`}
              className="text-display mt-2 text-xl tracking-[-0.02em] text-[var(--color-ink)] transition-colors hover:text-[var(--color-accent)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
            >
              {p.app.name}
            </Link>
            <p className="mt-1 text-sm text-[var(--color-ink-soft)]">{p.detail}</p>
            <p className="mt-auto pt-4 text-xs leading-relaxed text-[var(--color-ink-dim)]">
              <span className="font-mono tracking-[0.08em] uppercase">Rule · </span>
              {p.rule}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
