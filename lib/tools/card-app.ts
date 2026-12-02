// The CARD projection of a listing — exactly the fields the browse surfaces
// (card, row, featured rail, filters, search, sort, facet counts) read, and
// nothing else. Everything the client directory receives is a CardApp, never a
// full App: the full record carries references, changelog, capabilities, the
// honest-brief prose and (soon) spec data, which only the server-rendered detail
// pages need. Shipping full records as RSC props + a client import used to put
// ~4.6 MB on the homepage alone.
//
// Pure + relative imports only: velite.config.ts imports this to write the
// generated `.velite/apps-card.json` the client modules load.
import type { App } from "../../types/app";

export const CARD_APP_KEYS = [
  "slug",
  "name",
  "vendor",
  "tagline",
  "description",
  "insight",
  "category",
  "secondaryCategories",
  "pricing",
  "openSource",
  "deployment",
  "platforms",
  "modelSupport",
  "tags",
  "accentColor",
  "featured",
  "links",
  "addedSeq",
  "status",
  "pros",
  "cons",
] as const satisfies ReadonlyArray<keyof App>;

export type CardApp = Pick<App, (typeof CARD_APP_KEYS)[number]>;

/** Project a full listing to its card fields. Search only reads model names, so
 *  `modelSupport.notes` is dropped too. */
export function toCardApp(app: App): CardApp {
  const card = {} as Record<string, unknown>;
  for (const key of CARD_APP_KEYS) {
    if (app[key] !== undefined) card[key] = app[key];
  }
  if (app.modelSupport) {
    card.modelSupport = { kind: app.modelSupport.kind, models: app.modelSupport.models };
  }
  return card as CardApp;
}
