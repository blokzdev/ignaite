import { notFound } from "next/navigation";
import {
  renderUrlset,
  sitemapEntries,
  SITEMAP_TYPES,
  XML_HEADERS,
  type SitemapType,
} from "@/lib/sitemaps";

// /sitemaps/<type>.xml — one child sitemap per page type (pages, categories,
// apps, compare, alternatives, recipes), listed by the /sitemap.xml index.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return SITEMAP_TYPES.map((type) => ({ type: `${type}.xml` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const name = type.replace(/\.xml$/, "");
  if (!(SITEMAP_TYPES as readonly string[]).includes(name)) notFound();
  return new Response(renderUrlset(sitemapEntries(name as SitemapType)), { headers: XML_HEADERS });
}
