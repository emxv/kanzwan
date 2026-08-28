/**
 * Exports the Kanzwan logo as ready-to-use static assets in public/logo/
 * (SVG + a 2x-scale PNG for each): the two canonical standalone marks with
 * no background rect, so each drops cleanly onto any surface (dark fill for
 * light pages, light fill for dark pages), plus every diamond-mark variant
 * already in use on the site (the hero mark, the 6 pastel product-card
 * fills, and the category banner fill) — a flat, ready-to-use set of logo
 * files on disk instead of only inside SVGs referenced by generated pages.
 *
 * Re-run after regenerating scripts/generate-placeholder-art.mjs's output:
 * node scripts/generate-logo.mjs
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { buildDiamond } from "./generate-placeholder-art.mjs";

const SRC_DIR = "public/placeholders";
const OUT_DIR = "public/logo";
const SCALE = 2;

// Copies of the site's own placeholder-art SVGs, saved under recognizable
// logo-variant names (SVG source + rasterized PNG).
const SITE_VARIANTS = [
  ["hero-banner.svg", "kanzwan-logo-hero"],
  ["product-1.svg", "kanzwan-logo-sand"],
  ["product-2.svg", "kanzwan-logo-blush"],
  ["product-3.svg", "kanzwan-logo-blue"],
  ["product-4.svg", "kanzwan-logo-sage"],
  ["product-5.svg", "kanzwan-logo-mauve"],
  ["product-6.svg", "kanzwan-logo-beige"],
  ["category-desk.svg", "kanzwan-logo-category-desk"],
];

// The two canonical standalone marks: transparent background, solid diamond
// fill (not the pastel/gradient site fills) so the mark alone carries the
// contrast — "dark" for light surfaces (e.g. GitHub's light theme), "light"
// for dark ones. "#F5E6D3" is the same sand tone as product-1.svg.
const STANDALONE_MARKS = [
  { name: "kanzwan-logo-dark", mode: "dark", color: "#2E2A26" },
  { name: "kanzwan-logo-light", mode: "light", color: "#F5E6D3" },
];

async function rasterize(svg, outPath) {
  const [, w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/) ?? [];
  if (!w || !h) throw new Error(`Couldn't read viewBox for ${outPath}`);

  const buffer = await sharp(Buffer.from(svg))
    .resize(Number(w) * SCALE, Number(h) * SCALE)
    .png()
    .toBuffer();

  fs.writeFileSync(outPath, buffer);
  console.log(`wrote ${outPath} (${Number(w) * SCALE}x${Number(h) * SCALE})`);
}

async function writeBoth(svg, baseName) {
  fs.writeFileSync(path.join(OUT_DIR, `${baseName}.svg`), svg);
  console.log(`wrote ${OUT_DIR}/${baseName}.svg`);
  await rasterize(svg, path.join(OUT_DIR, `${baseName}.png`));
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (const [srcName, outName] of SITE_VARIANTS) {
    const svg = fs.readFileSync(path.join(SRC_DIR, srcName), "utf8");
    await writeBoth(svg, outName);
  }

  for (const { name, mode, color } of STANDALONE_MARKS) {
    const svg = buildDiamond({
      width: 800, height: 800, ariaLabel: "Kanzwan logo", mode,
      cx: 400, cy: 330, r: 230, wordmarkY: 700, wordmarkSize: 34, wordmarkSpacing: 8,
      bg: null, fill: { type: "solid", color },
    });
    await writeBoth(svg, name);
  }
}

main();
