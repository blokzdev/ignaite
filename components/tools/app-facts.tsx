import Link from "next/link";
import { Flag } from "lucide-react";
import type { App } from "@/types/app";
import { monthYear } from "@/lib/specs/derive";
import {
  isItFreeAnswer,
  planRows,
  pricingSentence,
  specGroups,
  specsAsOf,
  unverifiedSpecCount,
  type FactRow,
} from "@/lib/specs/present";
import { cn } from "@/lib/utils";

const heading = "font-mono text-[10px] tracking-[0.16em] text-[var(--color-ink-dim)] uppercase";

/**
 * The app page's sourced "Pricing & plans" and "Specs" blocks. Every row cites
 * its source page + the date it was read; facts older than 180 days are flagged
 * "may be outdated". Renders nothing for a listing without spec data. Pure RSC.
 */
export function AppFacts({ app }: Readonly<{ app: App }>) {
  const plans = planRows(app);
  const groups = specGroups(app);
  if (plans.length === 0 && groups.length === 0) return null;
  const sentence = pricingSentence(app);
  const free = isItFreeAnswer(app);
  const asOf = specsAsOf(app);
  const missing = unverifiedSpecCount(app);
  const report = `/contact?type=correction&subject=${encodeURIComponent(
    `Outdated pricing or specs: ${app.name}`,
  )}`;

  return (
    <>
      {plans.length > 0 && (
        <section id="pricing" aria-labelledby="pricing-heading" className="mt-10 scroll-mt-40">
          <h2 id="pricing-heading" className={heading}>
            Pricing &amp; plans
          </h2>
          {sentence && (
            <p className="mt-3 max-w-[68ch] text-base leading-relaxed text-[var(--color-ink)]">
              {sentence}
            </p>
          )}
          <FactList rows={plans} />
          {free && (
            <div className="mt-4 max-w-[68ch]">
              <h3 className="text-sm font-medium text-[var(--color-ink)]">Is {app.name} free?</h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-soft)]">{free}</p>
            </div>
          )}
        </section>
      )}

      {groups.length > 0 && (
        <section id="specs" aria-labelledby="specs-heading" className="mt-10 scroll-mt-40">
          <h2 id="specs-heading" className={heading}>
            Specs
          </h2>
          {groups.map((g) => (
            <div key={g.id} className="mt-4">
              {groups.length > 1 && (
                <h3 className="font-mono text-[10px] tracking-[0.12em] text-[var(--color-accent)] uppercase">
                  {g.title}
                </h3>
              )}
              <FactList rows={g.rows} />
            </div>
          ))}
        </section>
      )}

      <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
        {asOf && <span>Sourced from vendor pages · {monthYear(asOf)}</span>}
        {missing > 0 && <span>{missing} more not yet verified</span>}
        <Link
          href="/methodology"
          className="underline decoration-white/15 underline-offset-2 transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
        >
          How we verify
        </Link>
        <Link
          href={report}
          className="inline-flex items-center gap-1 underline decoration-white/15 underline-offset-2 transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
        >
          <Flag aria-hidden className="size-3" />
          Report outdated
        </Link>
      </p>
    </>
  );
}

function FactList({ rows }: Readonly<{ rows: ReadonlyArray<FactRow> }>) {
  return (
    <dl className="mt-3 divide-y divide-white/[0.06] overflow-hidden rounded-2xl bg-white/[0.02] ring-1 ring-white/[0.06] ring-inset">
      {rows.map((r) => (
        <div
          key={r.id}
          className="grid grid-cols-1 gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[11rem_minmax(0,1fr)]"
        >
          <dt
            title={r.help}
            className="pt-0.5 font-mono text-[11px] tracking-[0.06em] text-[var(--color-ink-dim)] uppercase"
          >
            {r.label}
          </dt>
          <dd className="min-w-0 text-sm text-[var(--color-ink)]">
            <span>{r.text}</span>
            {r.note && (
              <span className="mt-0.5 block text-xs text-[var(--color-ink-dim)]">{r.note}</span>
            )}
            {r.source && (
              <a
                href={r.source.url}
                target="_blank"
                rel="noreferrer noopener nofollow"
                className={cn(
                  "mt-1 block w-fit font-mono text-[10px] tracking-[0.06em] uppercase underline decoration-white/15 underline-offset-2 transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none",
                  r.source.stale ? "text-[var(--color-warn)]" : "text-[var(--color-ink-dim)]",
                )}
              >
                Source · {monthYear(r.source.asOf)}
                {r.source.stale ? " · may be outdated" : ""}
                <span className="sr-only"> (opens the vendor page)</span>
              </a>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
