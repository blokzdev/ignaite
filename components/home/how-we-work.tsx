import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GlowOrb } from "@/components/effects/glow-orb";
import { apps } from "@/.velite";

const liveCount = apps.filter((a) => (a.status ?? "active") === "active").length;

// High-level positioning only — this is the public-facing "how we work"
// touch, deliberately not a process playbook. The detail lives on /methodology,
// so each pillar stays to one or two sentences and says something the hero and
// the manifesto don't.
const pillars: ReadonlyArray<{ label: string; body: string }> = [
  {
    label: "Researched",
    body: "Claude Code reads each app's own site and docs, then writes the listing.",
  },
  {
    label: "Checked",
    body: "Automated checks run on every change before it goes live.",
  },
  {
    label: "Maintained",
    body: "A weekly audit starts with the oldest listings. Each one shows when it was last verified.",
  },
];

export function HowWeWork() {
  return (
    <section id="how-we-work" className="section-y relative overflow-hidden px-6">
      <GlowOrb className="top-0 right-0" size={460} color="var(--color-accent)" opacity={0.05} />

      <div className="relative mx-auto max-w-5xl">
        <header className="max-w-2xl">
          <p className="text-eyebrow text-[var(--color-accent)]">{"// About"}</p>
          <h2 className="mt-4 text-3xl sm:text-4xl md:text-5xl">
            <span className="text-display text-[var(--color-ink)]">How it works.</span>
          </h2>
          <p className="mt-6 text-base text-[var(--color-ink-dim)] sm:text-lg">
            Ignaite (ignite + AI) lists {liveCount.toLocaleString("en-US")} AI apps, agents, and
            tools. It is built and operated by Ignaite Labs.
          </p>
        </header>

        <ul className="mt-12 grid gap-px overflow-hidden rounded-3xl bg-white/[0.06] ring-1 ring-white/[0.06] backdrop-blur-xl sm:grid-cols-3">
          {pillars.map((pillar) => (
            <li
              key={pillar.label}
              className="flex flex-col gap-2 bg-[var(--color-canvas)]/85 p-7 sm:p-8"
            >
              <h3 className="font-mono text-[11px] tracking-[0.08em] text-[var(--color-accent)] uppercase">
                {pillar.label}
              </h3>
              <p className="text-sm text-[var(--color-ink-dim)]">{pillar.body}</p>
            </li>
          ))}
        </ul>

        <Link
          href="/methodology"
          className="mt-8 inline-flex items-center gap-2 rounded font-mono text-[11px] tracking-[0.08em] text-[var(--color-accent)] uppercase transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
        >
          Read the methodology
          <ArrowRight aria-hidden className="h-3 w-3" />
        </Link>
      </div>
    </section>
  );
}
