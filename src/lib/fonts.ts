import localFont from "next/font/local";

/**
 * Both fonts are self-hosted from public/fonts/ (OFL-1.1 licensed IBM Plex
 * Sans / IBM Plex Sans Arabic) — no Google Fonts or other external font
 * service is loaded at runtime. They're combined into one font-family stack
 * in globals.css so the browser picks glyphs from whichever face actually
 * covers a given character, regardless of the active locale/direction.
 */

export const ibmPlexSansArabic = localFont({
  src: [
    { path: "../../public/fonts/ibm-plex-sans-arabic-400.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/ibm-plex-sans-arabic-500.woff2", weight: "500", style: "normal" },
    { path: "../../public/fonts/ibm-plex-sans-arabic-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-arabic",
  display: "swap",
});

export const ibmPlexSansLatin = localFont({
  src: [
    { path: "../../public/fonts/ibm-plex-sans-latin-400.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/ibm-plex-sans-latin-500.woff2", weight: "500", style: "normal" },
    { path: "../../public/fonts/ibm-plex-sans-latin-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-latin",
  display: "swap",
});
