import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { LenisProvider } from "@/components/effects/lenis-provider";
import { NoiseOverlay } from "@/components/effects/noise-overlay";
import { ReducedMotionProvider } from "@/components/effects/reduced-motion-provider";
import { PwaProvider } from "@/components/pwa/pwa-provider";
import { JsonLd } from "@/components/seo/json-ld";
import { brand } from "@/data/brand";
import { INSTALL_CAPTURE_SCRIPT } from "@/lib/pwa-install";
import { buildMetadata, siteUrl } from "@/lib/seo";
import "./globals.css";

// Self-hosted + preloaded via next/font (was a plain @fontsource CSS @import,
// which wasn't preloaded → the serif hero text flashed/reflowed on load).
const instrumentSerif = localFont({
  src: "./fonts/instrument-serif-latin-400-italic.woff2",
  variable: "--font-instrument-serif",
  weight: "400",
  style: "italic",
  display: "swap",
});

export const metadata: Metadata = buildMetadata();

export const viewport: Viewport = {
  themeColor: "#0a0712",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  // Extend under the notch/home-indicator so `env(safe-area-inset-*)` returns
  // real insets — without this every safe-area rule in the app resolves to 0.
  // Pairs with the iOS `black-translucent` status bar (lib/seo.ts appleWebApp).
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} ${instrumentSerif.variable}`}
      data-motion="full"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: INSTALL_CAPTURE_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[999] focus:rounded-md focus:bg-[var(--color-accent)] focus:px-3 focus:py-2 focus:font-mono focus:text-xs focus:tracking-[0.08em] focus:text-[var(--color-canvas)] focus:uppercase"
        >
          Skip to content
        </a>
        <ReducedMotionProvider>
          <LenisProvider>
            {children}
            <NoiseOverlay />
          </LenisProvider>
        </ReducedMotionProvider>
        <PwaProvider />
        <Analytics />
        <SpeedInsights />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            "@id": `${siteUrl}/#organization`,
            // The entity people search for is "Ignaite" (not the legal name), and
            // the spelling is easily "corrected" to "ignite" — so lead with the
            // brand, carry the legal name separately, and say what it is.
            name: brand.name,
            legalName: brand.legalName,
            alternateName: [brand.legalName, brand.domain],
            disambiguatingDescription: brand.disambiguation,
            url: siteUrl,
            description: brand.positioning,
            logo: `${siteUrl}/apple-icon`,
            // Only profiles that carry the Ignaite name — personal/legacy-named
            // profiles dilute the entity. Add new brand profiles in data/brand.ts.
            sameAs: brand.entityProfiles,
            contactPoint: {
              "@type": "ContactPoint",
              email: brand.social.email,
              contactType: "customer support",
            },
          }}
        />
        {/* WebSite + SearchAction — the directory's ?q= search is a real,
            linkable surface (sitelinks-searchbox eligible). */}
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebSite",
            "@id": `${siteUrl}/#website`,
            name: brand.name,
            // Google's site-name system reads `alternateName` for variants.
            alternateName: [brand.domain, "Ignaite AI Apps Directory"],
            url: siteUrl,
            description: brand.tagline,
            publisher: { "@id": `${siteUrl}/#organization` },
            potentialAction: {
              "@type": "SearchAction",
              target: {
                "@type": "EntryPoint",
                urlTemplate: `${siteUrl}/?q={search_term_string}`,
              },
              "query-input": "required name=search_term_string",
            },
          }}
        />
      </body>
    </html>
  );
}
