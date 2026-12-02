"use client";
import { ArrowDown, ArrowDownUp, ArrowUp, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { directoryApps as apps } from "@/lib/tools/directory-data";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { countMatches } from "@/lib/tools/filter-apps";
import { facetCounts } from "@/lib/tools/facet-counts";
import { CATEGORY_CLUSTERS } from "@/lib/tools/category-clusters";
import { POPULATED_CATEGORIES } from "@/lib/tools/populated-categories";
import type { AppCategory } from "@/types/app";
import { CATEGORY_LABEL, useDirectoryFilters } from "@/hooks/use-directory-filters";
import { useViewMode } from "@/hooks/use-view-mode";
import {
  DEFAULT_SORT,
  FIELD_DEFAULT,
  flippedMode,
  SORT_DIR,
  SORT_FIELD,
  SORT_FIELD_LABEL,
  SORT_LABEL,
  type SortField,
} from "@/lib/tools/sort";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FilterControls } from "./filter-controls";
import { FilterDrawer } from "./filter-drawer";
import { ViewToggle } from "./view-toggle";
import { BackToTop } from "./back-to-top";

// The strip's clusters, intersected with the populated set once at module
// load (POPULATED_CATEGORIES preserves enum order = cluster order, so chip
// order is identical to the old flat map — deep-link scroll targets don't move).
const POPULATED = new Set<AppCategory>(POPULATED_CATEGORIES);
const STRIP_CLUSTERS = CATEGORY_CLUSTERS.map((cluster) => ({
  label: cluster.label,
  blurb: cluster.blurb,
  categories: cluster.categories.filter((c) => POPULATED.has(c)),
})).filter((cluster) => cluster.categories.length > 0);

// The integrated directory chrome that lives inside the site header on `/`:
// a persistent search field, an always-visible quick-Category strip, and the
// secondary facets behind a Filters popover (desktop) / sheet (mobile). It reads
// + writes the same nuqs URL state as the grid (useDirectoryFilters), so the two
// stay in lockstep with no prop-drilling. Dynamically imported + pathname-gated
// by site-nav, so its apps-data import never reaches /about or /contact.
export function DirectoryConsole() {
  const filters = useDirectoryFilters();
  const { filter, setQuery, setSort, sortMode, hasFilter, clearAll } = filters;
  const [view, setView] = useViewMode();

  // Debounced search → nuqs `q` (mirrors the retired filter bar). The focus guard
  // keeps the box from being clobbered when `q` is cleared elsewhere (a removed
  // pill, Clear-all + Undo) while the user is typing.
  const [text, setText] = useState(filter.q ?? "");
  useEffect(() => {
    const handle = setTimeout(() => setQuery(text.trim()), 220);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  const inputFocused = useRef(false);
  useEffect(() => {
    if (!inputFocused.current) setText(filter.q ?? "");
  }, [filter.q]);

  // The "/" shortcut focuses this field on the directory route (command-palette
  // dispatches the event instead of opening the ⌘K jump-to palette). ⌘K stays the
  // global palette — two distinct search affordances.
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onFocusSearch = () => {
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    window.addEventListener("blokz:focus-search", onFocusSearch);
    return () => window.removeEventListener("blokz:focus-search", onFocusSearch);
  }, []);

  // Keep the selected category chip visible: a deep-link (or toggle) to a category
  // far down the horizontally-scrolled strip would otherwise leave the active chip
  // off-screen with no cue. Scroll the first active chip into view (or back to the
  // start when only "All" is selected) on mount + whenever the selection changes.
  const reduced = useReducedMotion();
  // Responsive placeholder: the full prompt overflows the narrow mobile field
  // (the box shares its row with the Filters trigger), so it truncated mid-word.
  // A complete shorter prompt reads better than a clipped long one. (Console is
  // client-only, so the false-on-server default just means the safe short prompt
  // paints first — it never truncates.)
  const wide = useMediaQuery("(min-width: 640px)");
  const stripRef = useRef<HTMLDivElement>(null);
  // Focus target for the desktop Filters popover (keeps open-focus off the
  // in-panel Category type-ahead — see PopoverContent.onOpenAutoFocus).
  const popoverRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const active = strip.querySelector<HTMLElement>('[data-category][aria-pressed="true"]');
    if (active) {
      active.scrollIntoView({
        inline: "nearest",
        block: "nearest",
        behavior: reduced ? "auto" : "smooth",
      });
    } else {
      strip.scrollTo({ left: 0, behavior: reduced ? "auto" : "smooth" });
    }
  }, [filter.category, reduced]);

  // Live result count, scored by the same predicate as the grid (count-only pass,
  // no sort) so "{filtered} of {total}" can never disagree with the rendered list.
  const filtered = useMemo(
    () => countMatches(apps, filter),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      filter.category,
      filter.pricing,
      filter.deployment,
      filter.platform,
      filter.license,
      filter.status,
      filter.q,
    ],
  );

  // Live faceted counts for every facet (exclude-self) — one shared source for the
  // category strip + the Filters drawer/popover, so their numbers always agree.
  const counts = useMemo(
    () => facetCounts(apps, filter),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      filter.category,
      filter.pricing,
      filter.deployment,
      filter.platform,
      filter.license,
      filter.status,
      filter.q,
    ],
  );

  // Active-filter count for the Filters badge, shared by both surfaces (desktop
  // popover + mobile drawer now carry the same facets incl. Category). Counts
  // every narrowing facet; the free-text query and sort stay out — each has its
  // own visible control. Matches the active-filter pills row.
  const activeFilterCount =
    filter.category.length +
    filter.pricing.length +
    filter.deployment.length +
    filter.platform.length +
    (filter.license != null ? 1 : 0) +
    ((filter.status ?? "active") !== "active" ? 1 : 0);

  // The "{filtered} of {N}" denominator follows the current STATUS scope — the
  // universe the other facets narrow within — so it stays coherent (filtered ≤ N)
  // and at-rest reads the live/active total (matching the strip + masthead).
  const statusScope = useMemo(() => {
    const mode = filter.status ?? "active";
    return mode === "all"
      ? apps.length
      : apps.filter((a) => (a.status ?? "active") === mode).length;
  }, [filter.status]);

  // Mark the route so globals.css can grow --nav-h to clear the taller console
  // (drives scroll-padding-top / the skip-link landing only — no reflow).
  useEffect(() => {
    document.documentElement.dataset.route = "directory";
    return () => {
      delete document.documentElement.dataset.route;
    };
  }, []);

  return (
    <>
      <div className="container-site px-6">
        {/* Search row. pt-2.5 matches the strip's pb-2.5 so the console reads
            balanced once the nav row tucks away and it sits flush to the top. */}
        <div className="flex items-center gap-2 pt-2.5 pb-2.5">
          <div className="relative flex-1">
            <Search
              aria-hidden
              className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-ink-dim)]"
            />
            <input
              ref={inputRef}
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onFocus={() => (inputFocused.current = true)}
              onBlur={() => (inputFocused.current = false)}
              onKeyDown={(e) => {
                // Esc clears the query, then (on a second press) blurs the field.
                if (e.key === "Escape") {
                  if (text) setText("");
                  else e.currentTarget.blur();
                }
              }}
              placeholder={wide ? "Search apps, vendors, tags, models…" : "Search apps, vendors…"}
              aria-label="Search apps"
              className="h-8 w-full rounded-full bg-white/[0.04] pr-14 pl-9 font-mono text-[11px] tracking-[0.04em] text-[var(--color-ink)] ring-1 ring-white/[0.08] transition-colors ring-inset placeholder:text-[var(--color-ink-dim)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
            />
            {text.length > 0 ? (
              <button
                type="button"
                onClick={() => setText("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--color-ink-dim)] transition-colors hover:text-[var(--color-ink)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              // Hint that "/" focuses this filter field (⌘K opens the separate
              // global jump-to palette). Decorative — the listener owns the behavior.
              <kbd
                aria-hidden
                className="absolute top-1/2 right-3 hidden -translate-y-1/2 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-ink-dim)] sm:block"
              >
                /
              </kbd>
            )}
          </div>

          {/* Sort dropdown — shown on every viewport. Icon-only next to the
              Filters trigger on mobile (matching its compact treatment), icon +
              current-mode label on ≥sm. A non-default sort tints it accent so the
              icon-only mobile button still signals an active sort. */}
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={
                sortMode === DEFAULT_SORT ? "Sort apps" : `Sort apps, ${SORT_LABEL[sortMode]}`
              }
              className={cn(
                "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full px-0 font-mono text-[11px] tracking-[0.08em] uppercase ring-1 transition-colors ring-inset focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none sm:w-auto sm:justify-start sm:gap-2 sm:px-2.5",
                sortMode !== DEFAULT_SORT
                  ? "bg-[var(--color-accent)]/[0.12] text-[var(--color-accent)] ring-[var(--color-accent)]/30 hover:bg-[var(--color-accent)]/[0.18] data-[state=open]:bg-[var(--color-accent)]/[0.18]"
                  : "bg-white/[0.04] text-[var(--color-ink)] ring-white/[0.08] hover:bg-white/[0.08] data-[state=open]:bg-white/[0.08]",
              )}
            >
              <ArrowDownUp
                className={cn(
                  "h-3.5 w-3.5",
                  sortMode !== DEFAULT_SORT
                    ? "text-[var(--color-accent)]"
                    : "text-[var(--color-ink-dim)]",
                )}
              />
              <span className="hidden sm:inline">{SORT_LABEL[sortMode]}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[12rem]">
              {/* Two fields (Date added · Name). The active row is highlighted and
                  carries the direction; selecting it again flips asc/desc, selecting
                  the other switches field at its default direction. Menu stays open
                  on interaction so the flip is visible. */}
              {(["date", "name"] as SortField[]).map((field) => {
                const active = SORT_FIELD[sortMode] === field;
                const targetMode = active ? flippedMode(sortMode) : FIELD_DEFAULT[field];
                const dir = active ? SORT_DIR[sortMode] : SORT_DIR[FIELD_DEFAULT[field]];
                return (
                  <DropdownMenuItem
                    key={field}
                    onSelect={(e) => {
                      e.preventDefault();
                      setSort(targetMode);
                    }}
                    aria-label={
                      active
                        ? `Sorted by ${SORT_FIELD_LABEL[field].toLowerCase()}, ${SORT_LABEL[sortMode]}. Activate to reverse.`
                        : `Sort by ${SORT_FIELD_LABEL[field].toLowerCase()}`
                    }
                    className={cn(
                      "min-h-11 justify-between gap-6 font-mono text-[11px] tracking-[0.08em] uppercase sm:min-h-9",
                      active &&
                        "bg-[var(--color-accent)]/[0.12] text-[var(--color-accent)] focus:bg-[var(--color-accent)]/[0.18]",
                    )}
                  >
                    <span>{SORT_FIELD_LABEL[field]}</span>
                    {active && (
                      <span className="inline-flex items-center gap-1 text-[10px]">
                        {field === "date"
                          ? dir === "desc"
                            ? "Newest"
                            : "Oldest"
                          : SORT_LABEL[sortMode]}
                        {dir === "desc" ? (
                          <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUp className="h-3 w-3" />
                        )}
                      </span>
                    )}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          <ViewToggle view={view} onChange={setView} />

          <div className="hidden sm:block">
            <Popover>
              <PopoverTrigger
                aria-label={
                  activeFilterCount > 0 ? `Filters, ${activeFilterCount} applied` : "Filters"
                }
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-2 rounded-full px-2.5 font-mono text-[11px] tracking-[0.08em] uppercase ring-1 transition-colors ring-inset focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none",
                  activeFilterCount > 0
                    ? "bg-[var(--color-accent)]/[0.12] text-[var(--color-accent)] ring-[var(--color-accent)]/30 hover:bg-[var(--color-accent)]/[0.18] data-[state=open]:bg-[var(--color-accent)]/[0.18]"
                    : "bg-white/[0.04] text-[var(--color-ink)] ring-white/[0.08] hover:bg-white/[0.08] data-[state=open]:bg-white/[0.08]",
                )}
              >
                <SlidersHorizontal
                  className={cn(
                    "h-3.5 w-3.5",
                    activeFilterCount > 0
                      ? "text-[var(--color-accent)]"
                      : "text-[var(--color-ink-dim)]",
                  )}
                />
                Filters
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-accent)] px-1 text-[10px] text-[var(--color-canvas)]">
                    {activeFilterCount}
                  </span>
                )}
              </PopoverTrigger>
              <PopoverContent
                ref={popoverRef}
                align="end"
                tabIndex={-1}
                onOpenAutoFocus={(e) => {
                  // Don't yank focus into the Category type-ahead on open (it'd
                  // jump the view to the search field); land on the panel so Tab
                  // reaches the input first. Mirrors the mobile sheet.
                  e.preventDefault();
                  popoverRef.current?.focus();
                }}
                onEscapeKeyDown={(e) => {
                  // Two-stage Esc for the Category type-ahead: while it holds a
                  // query the input's own handler clears it, so veto Radix's
                  // dismiss here (capture-phase) — a second, empty Esc closes.
                  const el = document.activeElement;
                  if (el instanceof HTMLInputElement && el.value && el.dataset.escClears != null) {
                    e.preventDefault();
                  }
                }}
                className="flex max-h-[min(70vh,34rem)] w-80 flex-col"
              >
                <div className="no-scrollbar -mx-1 flex-1 overflow-y-auto px-1">
                  <FilterControls
                    filters={filters}
                    variant="stacked"
                    categoryIdPrefix="popover"
                    counts={counts}
                  />
                </div>
                <div className="mt-4 flex shrink-0 items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                  <p
                    className="font-mono text-[10px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase"
                    aria-live="polite"
                  >
                    {hasFilter ? `${filtered} of ${statusScope}` : `${statusScope} apps`}
                  </p>
                  {hasFilter && (
                    <button
                      type="button"
                      onClick={clearAll}
                      className="font-mono text-[10px] tracking-[0.08em] text-[var(--color-accent)] uppercase transition-opacity hover:opacity-75 focus-visible:rounded-full focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {/* Mobile: every facet — incl. Category (mirrored from the strip, which
              the sheet covers while open) — in the bottom-sheet drawer. Counts are
              faceted from the same source as the strip, so the two always agree. */}
          <div className="sm:hidden">
            <FilterDrawer
              activeCount={activeFilterCount}
              total={statusScope}
              filtered={filtered}
              counts={counts}
            />
          </div>

          <p
            className="hidden shrink-0 font-mono text-[10px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase lg:block"
            aria-live="polite"
          >
            {hasFilter ? (
              <>
                <span className="text-[var(--color-ink-soft)] tabular-nums">{filtered}</span> of{" "}
                <span className="text-[var(--color-ink-soft)] tabular-nums">{statusScope}</span>
              </>
            ) : (
              <>
                <span className="text-[var(--color-ink-soft)] tabular-nums">{statusScope}</span>{" "}
                apps
              </>
            )}
          </p>
        </div>

        {/* Quick-Category strip — the most-used facet, always visible. */}
        <div
          ref={stripRef}
          className="no-scrollbar scroll-fade-x -mx-6 flex items-center gap-1.5 overflow-x-auto px-6 pb-2.5"
          role="group"
          aria-label="Filter by category"
        >
          <CategoryChip
            label="All"
            active={filter.category.length === 0}
            onClick={filters.resetCategory}
            count={counts.all.category}
          />
          {STRIP_CLUSTERS.map((cluster) => (
            // ≥sm, each cluster opens with a rule + its label so the long strip
            // reads as five named runs instead of one undifferentiated row.
            // Mobile keeps the compact unmarked strip (it gets the fully
            // clustered sheet instead). The marker is aria-hidden — the group's
            // aria-label already carries label + blurb for screen readers.
            <span
              key={cluster.label}
              role="group"
              aria-label={`${cluster.label} — ${cluster.blurb}`}
              className="flex shrink-0 items-center gap-1.5"
            >
              <span aria-hidden className="hidden shrink-0 items-center gap-1.5 sm:flex">
                <span className="h-4 w-px bg-white/[0.08]" />
                <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--color-ink-dim)] uppercase">
                  {cluster.label}
                </span>
              </span>
              {cluster.categories.map((c) => (
                <CategoryChip
                  key={c}
                  category={c}
                  label={CATEGORY_LABEL[c]}
                  active={filter.category.includes(c)}
                  onClick={() => filters.toggleCategory(c)}
                  count={counts.category[c]}
                />
              ))}
            </span>
          ))}
        </div>
      </div>
      <BackToTop />
    </>
  );
}

function CategoryChip({
  active,
  onClick,
  category,
  count,
  label,
}: Readonly<{
  active: boolean;
  onClick: () => void;
  category?: string;
  count?: number;
  label: string;
}>) {
  const showCount = count != null;
  // A category with no results under the current filters is a dead end — dim it
  // and drop it from the tab order. Never the "All" reset chip (no `category`),
  // and never an active chip (so a selection can always be undone).
  const dead = category != null && !active && count === 0;
  return (
    <button
      type="button"
      data-category={category}
      onClick={onClick}
      disabled={dead}
      aria-pressed={active}
      // Spell out the count so the bare number isn't ambiguous to a screen reader.
      aria-label={
        !showCount ? label : count === 0 ? `${label}, no matches` : `${label}, ${count} apps`
      }
      className={cn(
        "inline-flex h-8 shrink-0 items-center rounded-full px-2.5 font-mono text-[11px] tracking-[0.08em] whitespace-nowrap uppercase transition-colors",
        "focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none",
        active
          ? "bg-[var(--color-accent)] text-[var(--color-canvas)] shadow-[0_0_12px_-2px_var(--color-accent)]"
          : "bg-white/[0.04] text-[var(--color-ink-dim)] ring-1 ring-white/[0.08] ring-inset hover:bg-white/[0.08] hover:text-[var(--color-ink)]",
        dead &&
          "pointer-events-none opacity-40 hover:bg-white/[0.04] hover:text-[var(--color-ink-dim)]",
      )}
    >
      {label}
      {showCount && (
        // Count inherits the pill's text colour (so it flips with active/hover)
        // and steps down in size to read as secondary metadata. Full token colour
        // (no opacity) keeps small text AA-legible per the styling rules.
        <span className="ml-1.5 text-[10px] tracking-normal tabular-nums">{count}</span>
      )}
    </button>
  );
}
