import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GlowOrb } from "@/components/effects/glow-orb";
import { apps } from "@/.velite";

// Live count (it used to hardcode "~125", long outdated).
const liveCount = apps.filter((a) => (a.status ?? "active") === "active").length;

export function NowNextBand() {
  return (
    <section id="now-next" className="section-y relative overflow-hidden px-6">
      <GlowOrb
        className="-top-32 left-1/2 -translate-x-1/2"
        size={520}
        color="var(--color-violet)"
        opacity={0.05}
      />

      <div className="relative mx-auto grid max-w-5xl gap-px overflow-hidden rounded-3xl bg-white/[0.06] ring-1 ring-white/[0.06] backdrop-blur-xl md:grid-cols-2">
        {/* Now */}
        <div className="flex flex-col gap-4 bg-[var(--color-canvas)]/85 p-8 sm:p-10">
          <p className="text-eyebrow text-[var(--color-accent)]">{"// What it is"}</p>
          <h2 className="text-3xl sm:text-4xl">
            <span className="text-display text-[var(--color-ink)]">An AI-managed directory.</span>
          </h2>
          <p className="text-base text-[var(--color-ink-dim)]">
            {liveCount.toLocaleString("en-US")} AI apps, agents, and tooling — every listing
            researched, written, and given a one-line insight by Claude Code. Curated by an agent,
            to rules set by people.
          </p>
          <p className="text-sm text-[var(--color-ink-dim)]">
            The name is <span className="text-[var(--color-ink)]">ignite + AI</span>:{" "}
            <span className="text-[var(--color-ink)]">Ignaite</span>, at ignaite.app, operated by
            Ignaite Labs.
          </p>
        </div>

        {/* Next */}
        <div className="flex flex-col gap-4 bg-[var(--color-canvas)]/85 p-8 sm:p-10">
          <p className="text-eyebrow text-[var(--color-violet)]">{"// How it stays current"}</p>
          <h2 className="text-3xl sm:text-4xl">
            <span className="text-display text-[var(--color-ink)]">Oldest checked first,</span>{" "}
            <span className="text-display text-[var(--color-violet)]">dated openly.</span>
          </h2>
          <p className="text-base text-[var(--color-ink-dim)]">
            A scheduled Claude Code audit re-checks a batch of listings every week, oldest first:
            links, pricing, licenses, and insights. Every listing shows when it was last verified,
            and what changed.
          </p>
          <Link
            href="#how-we-work"
            className="mt-auto inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-[var(--color-violet)] uppercase transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
          >
            See how we ship
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
