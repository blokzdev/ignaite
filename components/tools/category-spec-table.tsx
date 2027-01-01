import Link from "next/link";
import type { CategoryTable } from "@/lib/specs/category-model";
import { monthYear } from "@/lib/specs/derive";
import { cn } from "@/lib/utils";

/**
 * The category page's primary listing once a category has sourced spec data:
 * one row per app, columns chosen by coverage (lib/specs/category-model). A
 * real <table> — caption, column + row headers — pinned first column, scrolls
 * horizontally on narrow screens. Pure RSC; per-fact sources live on each
 * app's page (linked from the name).
 */
export function CategorySpecTable({
  table,
  caption,
}: Readonly<{ table: CategoryTable; caption: string }>) {
  return (
    <div className="-mx-6 overflow-x-auto px-6 sm:mx-0 sm:px-0">
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-sm [content-visibility:auto]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th
              scope="col"
              className="sticky left-0 z-10 border-b border-white/[0.08] bg-[var(--color-canvas)] p-3 font-mono text-[10px] font-normal tracking-[0.12em] text-[var(--color-ink-dim)] uppercase"
            >
              App
            </th>
            {table.columns.map((c) => (
              <th
                key={c.id}
                scope="col"
                title={c.help}
                className="border-b border-white/[0.08] p-3 align-bottom font-mono text-[10px] font-normal tracking-[0.12em] text-[var(--color-ink-dim)] uppercase"
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r) => (
            <tr key={r.app.slug} className="group">
              <th
                scope="row"
                className="sticky left-0 z-10 border-b border-white/[0.05] bg-[var(--color-canvas)] p-3 font-normal"
              >
                <Link
                  href={`/apps/${r.app.slug}`}
                  className="text-[var(--color-ink)] transition-colors hover:text-[var(--color-accent)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
                >
                  {r.app.name}
                </Link>
              </th>
              {r.cells.map((cell, i) => (
                <td
                  key={table.columns[i].id}
                  className={cn(
                    "border-b border-white/[0.05] p-3 align-top",
                    cell.missing || cell.na
                      ? "text-[var(--color-ink-dim)]"
                      : "text-[var(--color-ink-soft)]",
                  )}
                >
                  {cell.text}
                  {cell.missing ? <span className="sr-only"> (not verified yet)</span> : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-[var(--color-ink-dim)]">
        {table.pricesAsOf ? `Prices verified ${monthYear(table.pricesAsOf)}. ` : ""}
        &ldquo;—&rdquo; means not verified yet, not that the app lacks it. Every fact&apos;s source
        and date is on the app&apos;s page.{" "}
        <Link href="/methodology" className="underline underline-offset-2">
          How we verify
        </Link>
      </p>
    </div>
  );
}
