import { renderSitemapIndex, XML_HEADERS } from "@/lib/sitemaps";

// /sitemap.xml — the sitemap INDEX pointing at one child sitemap per page type
// (lib/sitemaps.ts). Prerendered at build, regenerated every deploy.
export const dynamic = "force-static";

export function GET(): Response {
  return new Response(renderSitemapIndex(), { headers: XML_HEADERS });
}
