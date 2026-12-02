import { ChevronDown } from "lucide-react";
import type { FaqEntry } from "@/lib/specs/category-model";

/**
 * Data-written FAQ for a compared category — visible content (FAQ rich
 * results are retired, but AI answers quote self-contained, dated sentences).
 * Native <details> so it works without JS. Pure RSC.
 */
export function CategoryFaq({ entries }: Readonly<{ entries: ReadonlyArray<FaqEntry> }>) {
  if (entries.length === 0) return null;
  return (
    <section aria-labelledby="faq-heading" className="mt-16 max-w-3xl">
      <h2
        id="faq-heading"
        className="text-display text-2xl tracking-[-0.02em] text-[var(--color-ink)]"
      >
        Questions, answered from the data
      </h2>
      <div className="mt-5 divide-y divide-white/[0.06] rounded-2xl ring-1 ring-white/[0.06] ring-inset">
        {entries.map((e, i) => (
          <details key={e.q} open={i === 0} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-base text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none [&::-webkit-details-marker]:hidden">
              <h3>{e.q}</h3>
              <ChevronDown
                aria-hidden
                className="mt-1 size-4 shrink-0 text-[var(--color-ink-dim)] transition-transform group-open:rotate-180"
              />
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">{e.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
