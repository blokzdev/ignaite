/**
 * Is an app already in the directory? Used by /add-app and /discover-apps before authoring.
 *
 *   node scripts/check-candidates.mjs "Bland AI|https://bland.ai" "Cursor|https://cursor.com"
 *
 * Prints DUP (with why) or ok per candidate. It matches more than `velite --strict` can:
 *   name        same normalized name ("Bland AI" = "bland-ai")
 *   former      the listing says it was formerly / previously / renamed from that name
 *   domain      same host as any of the listing's website links, not only the primary one
 *   repo        same GitHub repository
 *   retired     the slug redirects to another listing in next.config.ts, so a new page there
 *               would never be reachable
 * A domain-only hit can be a sibling product on a shared company domain (langchain / langgraph).
 * An archived hit should be relisted by an audit if the app is back, never added again.
 */
import { readdirSync, readFileSync } from "node:fs";

const DIR = "data/apps";
const SHARED_HOSTS =
  /^(github\.com|apps\.apple\.com|play\.google\.com|chromewebstore\.google\.com|huggingface\.co)$/;

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
const host = (url) => {
  try {
    return new URL(url).host.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
};

const repo = (url) =>
  /^https?:\/\/(?:www\.)?github\.com\/([^/]+\/[^/?#]+)/i.exec(url)?.[1].toLowerCase() ?? "";

/** Capitalized names that follow "formerly", "previously", "renamed from", … in the listing's copy. */
function formerNames(app) {
  const text = [app.tagline, app.description, app.insight].filter(Boolean).join(" ");
  const word = "[A-Z0-9][\\w+-]*(?:\\.\\w+)*";
  const re = new RegExp(
    "\\b(?:[Ff]ormerly|[Pp]reviously|[Oo]riginally|[Rr]enamed from|[Rr]ebranded from|[Rr]ebrand of|[Ll]aunched as|[Ss]tarted as|[Bb]egan as|known as|once called)" +
      `\\s+(?:known as\\s+|called\\s+|named\\s+)?(${word}(?:\\s+${word})*)`,
    "g",
  );
  return [...text.matchAll(re)].map((m) => norm(m[1])).filter((n) => n.length > 2);
}

const listings = readdirSync(DIR)
  .filter((f) => f.endsWith(".json"))
  .map((f) => {
    const app = JSON.parse(readFileSync(`${DIR}/${f}`, "utf8"));
    return {
      slug: app.slug,
      archived: app.status === "archived",
      name: norm(app.name),
      former: formerNames(app),
      hosts: app.links
        .filter((l) => l.primary || l.kind === "website")
        .map((l) => host(l.url))
        .filter((h) => h && !SHARED_HOSTS.test(h)),
      repos: app.links.map((l) => repo(l.url)).filter(Boolean),
    };
  });

const retired = new Map(
  [
    ...readFileSync("next.config.ts", "utf8").matchAll(
      /source: "\/apps\/([a-z0-9-]+)", destination: "\/apps\/([a-z0-9-]+)"/g,
    ),
  ].map((m) => [norm(m[1]), m[2]]),
);

const candidates = process.argv.slice(2).map((arg) => arg.split("|").map((s) => s.trim()));
if (!candidates.length || candidates.some(([name, url]) => !name || !host(url ?? ""))) {
  console.error('usage: node scripts/check-candidates.mjs "Name|https://primary-url" …');
  process.exit(1);
}

for (const [name, url] of candidates) {
  const n = norm(name);
  const h = host(url);
  const hits = listings.flatMap((l) => {
    const why = [
      (l.name === n || norm(l.slug) === n) && "name",
      l.former.includes(n) && "former",
      l.hosts.includes(h) && "domain",
      l.repos.includes(repo(url)) && "repo",
    ].filter(Boolean);
    return why.length ? [`${l.slug} [${why.join("+")}${l.archived ? ", archived" : ""}]`] : [];
  });
  if (retired.has(n)) hits.push(`${retired.get(n)} [retired slug]`);
  console.log(hits.length ? `DUP  ${name}  ->  ${hits.join(", ")}` : `ok   ${name}`);
}
