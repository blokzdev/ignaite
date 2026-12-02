import Link from "next/link";
import { Check, X } from "lucide-react";
import type { App } from "@/types/app";
import type { CompareCell, CompareGroup } from "@/lib/compare/compare-model";
import { monthYear } from "@/lib/specs/derive";
import { CATEGORY_LABEL } from "@/lib/tools/category-labels";
import { cn } from "@/lib/utils";

interface Props {
  apps: ReadonlyArray<App>;
  groups: ReadonlyArray<CompareGroup>;
  /** href that removes app i from the comparison (omit to hide remove buttons). */
  removeHref?: (slug: string) => string;
}

/**
 * The side-by-side grid shared by the /compare tool and the curated
 * /compare/<a>-vs-<b> pages. Pure RSC: a real <table> (row headers, caption,
 * column headers) that scrolls horizontally on narrow screens with the
 * attribute column pinned. "Best" marks are only drawn where the registry
 * defines an objective direction (lower price, longer context, has-feature).
 */
export function CompareTable({ apps, groups, removeHref }: Readonly<Props>) {
  const names = apps.map((a) => a.name).join(", ");
  return (
    <div className="-mx-6 overflow-x-auto px-6 sm:mx-0 sm:px-0">
      <table className="w-full min-w-[560px] border-separate border-spacing-0 text-left text-sm">
        <caption className="sr-only">Side-by-side comparison of {names}</caption>
        <thead>
          <tr>
            <th
              scope="col"
              className="sticky left-0 z-10 w-40 bg-[var(--color-canvas)] p-3 align-bottom font-mono text-[10px] tracking-[0.12em] text-[var(--color-ink-dim)] uppercase sm:w-48"
            >
              <span className="sr-only">Attribute</span>
            </th>
            {apps.map((a) => (
              <th
                key={a.slug}
                scope="col"
                className="min-w-[180px] border-b border-white/[0.08] p-3 align-bottom"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/apps/${a.slug}`}
                      className="text-display block truncate text-xl tracking-[-0.02em] text-[var(--color-ink)] transition-colors hover:text-[var(--color-accent)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
                    >
                      {a.name}
                    </Link>
                    <span className="mt-1 block font-mono text-[10px] font-normal tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
                      {CATEGORY_LABEL[a.category]}
                      {a.status === "archived" ? " · archived" : ""}
                    </span>
                  </div>
                  {removeHref && apps.length > 1 ? (
                    <Link
                      href={removeHref(a.slug)}
                      aria-label={`Remove ${a.name} from the comparison`}
                      className="grid size-7 shrink-0 place-items-center rounded-full text-[var(--color-ink-dim)] transition-colors hover:bg-white/[0.06] hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
                    >
                      <X aria-hidden className="size-3.5" />
                    </Link>
                  ) : null}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.id}>
            <tr>
              <th
                scope="colgroup"
                colSpan={apps.length + 1}
                className="sticky left-0 bg-[var(--color-canvas)] px-3 pt-8 pb-2 text-left font-mono text-[10px] tracking-[0.16em] text-[var(--color-accent)] uppercase"
              >
                {group.title}
              </th>
            </tr>
            {group.rows.map((row) => (
              <tr key={row.id}>
                <th
                  scope="row"
                  title={row.help}
                  className="sticky left-0 z-10 border-b border-white/[0.05] bg-[var(--color-canvas)] p-3 align-top font-mono text-[11px] font-normal tracking-[0.06em] text-[var(--color-ink-dim)] uppercase"
                >
                  {row.label}
                  {row.differs ? <span className="sr-only"> (differs)</span> : null}
                </th>
                {row.cells.map((cell, i) => (
                  <Cell key={apps[i].slug} cell={cell} emphasize={row.differs} />
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

function Cell({ cell, emphasize }: Readonly<{ cell: CompareCell; emphasize: boolean }>) {
  return (
    <td
      className={cn(
        "border-b border-white/[0.05] p-3 align-top",
        cell.missing || cell.na
          ? "text-[var(--color-ink-dim)]"
          : emphasize
            ? "text-[var(--color-ink)]"
            : "text-[var(--color-ink-soft)]",
      )}
    >
      <span className="inline-flex items-start gap-1.5">
        {cell.best ? (
          <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-[var(--color-success)]" />
        ) : null}
        <span className={cn(cell.missing && "italic")}>{cell.text}</span>
        {cell.best ? <span className="sr-only"> (best in this comparison)</span> : null}
      </span>
      {cell.note ? (
        <span className="mt-0.5 block text-xs text-[var(--color-ink-dim)]">{cell.note}</span>
      ) : null}
      {cell.source ? (
        <a
          href={cell.source.url}
          target="_blank"
          rel="noreferrer noopener nofollow"
          className={cn(
            "mt-1 block w-fit font-mono text-[10px] tracking-[0.06em] uppercase underline decoration-white/15 underline-offset-2 transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none",
            cell.source.stale ? "text-[var(--color-warn)]" : "text-[var(--color-ink-dim)]",
          )}
        >
          Source · {monthYear(cell.source.asOf)}
          {cell.source.stale ? " · may be outdated" : ""}
          <span className="sr-only"> (opens the vendor page)</span>
        </a>
      ) : null}
    </td>
  );
}
