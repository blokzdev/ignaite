"use client";
import { useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { CATEGORY_LABEL } from "@/lib/tools/category-labels";
import type { AppCategory } from "@/types/app";
import { cn } from "@/lib/utils";

interface IndexEntry {
  slug: string;
  name: string;
  vendor?: string;
  category: AppCategory;
  secondaryCategories: string[];
  tags?: string[];
}

export interface CompareSuggestion {
  slug: string;
  name: string;
  category: AppCategory;
}

interface Props {
  /** Slugs already in the comparison (kept in order). */
  selected: ReadonlyArray<string>;
  /** Server-picked suggestions (curated alternatives + same-category apps). */
  suggestions: ReadonlyArray<CompareSuggestion>;
  max: number;
}

const MAX_RESULTS = 8;

/**
 * Add-an-app combobox for /compare. The 180 KB search index is imported only on
 * first focus, so it never weighs on the page's initial JS. Choosing an app
 * navigates to the new `?apps=` URL — the comparison itself is server-rendered.
 */
export function ComparePicker({ selected, suggestions, max }: Readonly<Props>) {
  const router = useRouter();
  const listId = useId();
  const [index, setIndex] = useState<ReadonlyArray<IndexEntry> | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const loading = useRef(false);
  const full = selected.length >= max;

  const loadIndex = () => {
    if (index || loading.current) return;
    loading.current = true;
    void import("@/.velite/apps-search.json").then((m) =>
      setIndex(m.default as unknown as ReadonlyArray<IndexEntry>),
    );
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const taken = new Set(selected);
    if (!q) return suggestions.filter((s) => !taken.has(s.slug)).slice(0, MAX_RESULTS);
    if (!index) return [];
    const scored: Array<{ e: IndexEntry; score: number }> = [];
    for (const e of index) {
      if (taken.has(e.slug)) continue;
      const name = e.name.toLowerCase();
      const score =
        name === q
          ? 0
          : name.startsWith(q)
            ? 1
            : name.includes(q)
              ? 2
              : (e.vendor ?? "").toLowerCase().includes(q)
                ? 3
                : (e.tags ?? []).some((t) => t.toLowerCase().includes(q))
                  ? 4
                  : -1;
      if (score >= 0) scored.push({ e, score });
    }
    return scored
      .sort((a, b) => a.score - b.score || a.e.name.localeCompare(b.e.name))
      .slice(0, MAX_RESULTS)
      .map(({ e }) => ({ slug: e.slug, name: e.name, category: e.category }));
  }, [query, index, selected, suggestions]);

  const choose = (slug: string) => {
    setOpen(false);
    setQuery("");
    router.push(`/compare?apps=${[...selected, slug].join(",")}`);
  };

  if (full) {
    return (
      <p className="font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
        Comparing the maximum of {max} apps · remove one to add another
      </p>
    );
  }

  return (
    <div className="relative max-w-md">
      <label htmlFor={`${listId}-input`} className="sr-only">
        Add an app to compare
      </label>
      <div className="flex items-center gap-2 rounded-full bg-white/[0.04] px-4 ring-1 ring-white/[0.08] ring-inset focus-within:ring-[var(--color-accent)]/50">
        <Search aria-hidden className="size-4 shrink-0 text-[var(--color-ink-dim)]" />
        <input
          id={`${listId}-input`}
          type="search"
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && results[active] ? `${listId}-${results[active].slug}` : undefined
          }
          autoComplete="off"
          placeholder={selected.length ? "Add another app…" : "Search an app to compare…"}
          value={query}
          onFocus={() => {
            loadIndex();
            setOpen(true);
          }}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.min(i + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter" && results[active]) {
              e.preventDefault();
              choose(results[active].slug);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className="h-11 min-w-0 flex-1 bg-transparent text-base text-[var(--color-ink)] placeholder:text-[var(--color-ink-dim)] focus:outline-none"
        />
      </div>
      {open && results.length > 0 ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={query ? "Matching apps" : "Suggested apps"}
          className="absolute top-full right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl bg-[var(--color-surface)] py-1.5 shadow-[0_18px_50px_-12px_rgba(0,0,0,0.7)] ring-1 ring-white/[0.08]"
        >
          {!query ? (
            <li
              role="presentation"
              className="px-4 pt-1.5 pb-1 font-mono text-[10px] tracking-[0.12em] text-[var(--color-ink-dim)] uppercase"
            >
              Suggested
            </li>
          ) : null}
          {results.map((r, i) => (
            <li
              key={r.slug}
              id={`${listId}-${r.slug}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(r.slug)}
              onMouseEnter={() => setActive(i)}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm",
                i === active
                  ? "bg-white/[0.06] text-[var(--color-ink)]"
                  : "text-[var(--color-ink-soft)]",
              )}
            >
              <span className="flex items-center gap-2">
                <Plus aria-hidden className="size-3.5 text-[var(--color-accent)]" />
                {r.name}
              </span>
              <span className="font-mono text-[10px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
                {CATEGORY_LABEL[r.category]}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
