/**
 * Generates the Kanzwan placeholder/hero SVGs in public/placeholders: a thin
 * gold arabesque lattice (eight-point stars, diamonds, and pointed "shield"
 * tiles) woven inside an elongated diamond mark, cut like a real gem (top
 * half shorter than the bottom half). Hero keeps its full dark background
 * rect since it's shown with object-cover in a container of arbitrary
 * aspect ratio; product/category art is the diamond itself with everything
 * outside it transparent, since those containers match the SVG's own aspect
 * ratio exactly (object-cover does no cropping there) and already sit on a
 * themed background.
 *
 * Re-run after changing any parameter below: node scripts/generate-placeholder-art.mjs
 */
import fs from "node:fs";
import path from "node:path";

const OUT_DIR = "public/placeholders";

// --- shared geometry, ported 1:1 from the approved design mockup ---

function starPoints(cx, cy, rOuter, rInner, n, rotDeg) {
  const pts = [];
  const rot = (rotDeg * Math.PI) / 180;
  const step = Math.PI / n;
  for (let i = 0; i < 2 * n; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const angle = rot + i * step - Math.PI / 2;
    pts.push((cx + r * Math.cos(angle)).toFixed(2) + "," + (cy + r * Math.sin(angle)).toFixed(2));
  }
  return pts.join(" ");
}

function polygonPoints(cx, cy, r, sides, rotDeg) {
  const pts = [];
  const rot = (rotDeg * Math.PI) / 180;
  const step = (2 * Math.PI) / sides;
  for (let i = 0; i < sides; i++) {
    const angle = rot + i * step - Math.PI / 2;
    pts.push((cx + r * Math.cos(angle)).toFixed(2) + "," + (cy + r * Math.sin(angle)).toFixed(2));
  }
  return pts.join(" ");
}

function shieldPoints(cx, cy, w, h, peak) {
  return [
    [cx - w, cy + h], [cx - w, cy - h], [cx, cy - h - peak], [cx + w, cy - h], [cx + w, cy + h],
  ].map((p) => p[0].toFixed(2) + "," + p[1].toFixed(2)).join(" ");
}

function diamondPoints(cx, cy, rx, ryTop, ryBottom = ryTop) {
  return [[cx, cy - ryTop], [cx + rx, cy], [cx, cy + ryBottom], [cx - rx, cy]]
    .map((p) => p[0].toFixed(2) + "," + p[1].toFixed(2)).join(" ");
}

function symmetricOffsets(halfSpan, s) {
  const n = Math.round(halfSpan / s);
  const offsets = [];
  for (let k = -n; k <= n; k++) offsets.push(k * s);
  return offsets;
}

// Fixed ratios approved in the design review, relative to a reference size R.
const RX_RATIO = 160 / 220;
const RY_TOP_RATIO = 190 / 220;
const RY_BOTTOM_RATIO = 225 / 220;
// Original approved stroke weights — thin, fine linework. (A heavier ~2x
// variant was tried to fight sub-device-pixel softness at small render
// sizes, but read as too heavy/bold overall, so this reverts to the
// original design review's thin lines per explicit feedback.)
const TILE = { S: 0.16, outerR: 0.062, innerR: 0.0236, connR: 0.0292, shW: 0.0256, shH: 0.018, shPeak: 0.0236, sw: 0.0102 };
const BORDER_SW_RATIO = 0.018;

function buildLatticeMarkup(cx, cy, rx, halfY, s, outerR, innerR, connR, shW, shH, shPeak, strokeRef, sw) {
  const xs = symmetricOffsets(rx, s).map((d) => cx + d);
  const ys = symmetricOffsets(halfY, s).map((d) => cy + d);
  const lines = [];

  for (const y of ys) {
    for (const x of xs) {
      lines.push(`<polygon points="${starPoints(x, y, outerR, innerR, 8, 0)}" stroke="${strokeRef}" stroke-width="${sw.toFixed(2)}" fill="none" stroke-linejoin="round"/>`);
    }
  }
  for (const y of ys) {
    for (let i = 0; i < xs.length - 1; i++) {
      const mx = (xs[i] + xs[i + 1]) / 2;
      lines.push(`<polygon points="${polygonPoints(mx, y, connR, 4, 45)}" stroke="${strokeRef}" stroke-width="${(sw * 0.85).toFixed(2)}" fill="none" stroke-linejoin="round"/>`);
    }
  }
  for (let j = 0; j < ys.length - 1; j++) {
    const my = (ys[j] + ys[j + 1]) / 2;
    for (const x of xs) {
      lines.push(`<polygon points="${shieldPoints(x, my, shW, shH, shPeak)}" stroke="${strokeRef}" stroke-width="${(sw * 0.85).toFixed(2)}" fill="none" stroke-linejoin="round" transform="rotate(90 ${x} ${my})"/>`);
    }
  }
  return lines.join("\n      ");
}

// mode: "dark" (hero, gold-on-charcoal) | "light" (product/category, gold-on-pastel)
// Exported so other generator scripts (e.g. generate-logo.mjs) can build
// one-off variants without hand-transcribing this geometry a second time.
export function buildDiamond({ width, height, ariaLabel, mode, cx, cy, r, wordmarkY, wordmarkSize, wordmarkSpacing, bg, fill }) {
  const rx = Math.round(r * RX_RATIO);
  const ryTop = Math.round(r * RY_TOP_RATIO);
  const ryBottom = Math.round(r * RY_BOTTOM_RATIO);
  const primary = mode === "dark" ? "#D9B98A" : "#B8895A";
  const gradStops = mode === "dark" ? ["#EEDFC0", "#B8895A"] : ["#8C6239", "#D9B98A"];
  const wordmarkOpacity = mode === "dark" ? 0.9 : bg ? 0.6 : 0.7;

  const cfg = {
    s: r * TILE.S, outerR: r * TILE.outerR, innerR: r * TILE.innerR, connR: r * TILE.connR,
    shW: r * TILE.shW, shH: r * TILE.shH, shPeak: r * TILE.shPeak, sw: r * TILE.sw,
  };
  const borderSw = (r * BORDER_SW_RATIO).toFixed(2);
  const pts = diamondPoints(cx, cy, rx, ryTop, ryBottom);
  const lattice = buildLatticeMarkup(cx, cy, rx, Math.max(ryTop, ryBottom), cfg.s, cfg.outerR, cfg.innerR, cfg.connR, cfg.shW, cfg.shH, cfg.shPeak, "url(#patternGrad)", cfg.sw);

  const fillDefs = fill.type === "solid"
    ? ""
    : `<linearGradient id="fillGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${fill.stops[0]}"/>
      <stop offset="100%" stop-color="${fill.stops[1]}"/>
    </linearGradient>`;
  const fillPolygon = bg
    ? ""
    : `<polygon points="${pts}" fill="${fill.type === "solid" ? fill.color : "url(#fillGrad)"}"/>\n  `;
  const bgRect = bg ? `<rect width="${width}" height="${height}" fill="url(#bgGrad)"/>\n  ` : "";
  const bgDefs = bg
    ? `<linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg.stops[0]}"/>
      <stop offset="100%" stop-color="${bg.stops[1]}"/>
    </linearGradient>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${ariaLabel}">
  <defs>
    ${bgDefs}${fillDefs}
    <linearGradient id="patternGrad" x1="${cx - rx}" y1="${cy - ryTop}" x2="${cx + rx}" y2="${cy + ryBottom}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${gradStops[0]}"/>
      <stop offset="100%" stop-color="${gradStops[1]}"/>
    </linearGradient>
    <filter id="engraveShadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="1.2" dy="2" stdDeviation="1.2" flood-color="#000" flood-opacity="0.35"/>
    </filter>
    <clipPath id="diamondClip" clipPathUnits="userSpaceOnUse">
      <polygon points="${pts}"/>
    </clipPath>
  </defs>
  ${bgRect}${fillPolygon}<g clip-path="url(#diamondClip)">
    <g filter="url(#engraveShadow)">
      ${lattice}
    </g>
  </g>
  <polygon points="${pts}" stroke="${primary}" stroke-width="${borderSw}" fill="none" stroke-linejoin="round"/>
  <text x="${cx}" y="${wordmarkY}" text-anchor="middle" font-family="Georgia, serif" font-size="${wordmarkSize}" letter-spacing="${wordmarkSpacing}" fill="${primary}" opacity="${wordmarkOpacity}">KANZWAN</text>
</svg>
`;
}

const files = {
  "hero-banner.svg": buildDiamond({
    width: 1600, height: 600, ariaLabel: "Kanzwan hero banner", mode: "dark",
    cx: 800, cy: 255, r: 140, wordmarkY: 455, wordmarkSize: 30, wordmarkSpacing: 10,
    bg: { stops: ["#2E2A26", "#4A3F33"] }, fill: { type: "solid", color: "" },
  }),
  "product-1.svg": buildDiamond({
    width: 800, height: 800, ariaLabel: "Product placeholder image", mode: "light",
    cx: 400, cy: 330, r: 230, wordmarkY: 700, wordmarkSize: 34, wordmarkSpacing: 8,
    bg: null, fill: { type: "solid", color: "#F5E6D3" },
  }),
  "product-2.svg": buildDiamond({
    width: 800, height: 800, ariaLabel: "Product placeholder image", mode: "light",
    cx: 400, cy: 330, r: 230, wordmarkY: 700, wordmarkSize: 34, wordmarkSpacing: 8,
    bg: null, fill: { type: "solid", color: "#FCE8E8" },
  }),
  "product-3.svg": buildDiamond({
    width: 800, height: 800, ariaLabel: "Product placeholder image", mode: "light",
    cx: 400, cy: 330, r: 230, wordmarkY: 700, wordmarkSize: 34, wordmarkSpacing: 8,
    bg: null, fill: { type: "solid", color: "#E0EAF5" },
  }),
  "product-4.svg": buildDiamond({
    width: 800, height: 800, ariaLabel: "Product placeholder image", mode: "light",
    cx: 400, cy: 330, r: 230, wordmarkY: 700, wordmarkSize: 34, wordmarkSpacing: 8,
    bg: null, fill: { type: "solid", color: "#D4E4DD" },
  }),
  "product-5.svg": buildDiamond({
    width: 800, height: 800, ariaLabel: "Product placeholder image", mode: "light",
    cx: 400, cy: 330, r: 230, wordmarkY: 700, wordmarkSize: 34, wordmarkSpacing: 8,
    bg: null, fill: { type: "solid", color: "#E8D5E8" },
  }),
  "product-6.svg": buildDiamond({
    width: 800, height: 800, ariaLabel: "Product placeholder image", mode: "light",
    cx: 400, cy: 330, r: 230, wordmarkY: 700, wordmarkSize: 34, wordmarkSpacing: 8,
    bg: null, fill: { type: "solid", color: "#F0EAD6" },
  }),
  "category-desk.svg": buildDiamond({
    width: 800, height: 400, ariaLabel: "Desk category banner", mode: "light",
    cx: 400, cy: 165, r: 95, wordmarkY: 330, wordmarkSize: 28, wordmarkSpacing: 6,
    bg: null, fill: { type: "gradient", stops: ["#E0EAF5", "#C7D9EE"] },
  }),
  "category-smart-home.svg": buildDiamond({
    width: 800, height: 400, ariaLabel: "Smart Home category banner", mode: "light",
    cx: 400, cy: 165, r: 95, wordmarkY: 330, wordmarkSize: 28, wordmarkSpacing: 6,
    bg: null, fill: { type: "gradient", stops: ["#D4E4DD", "#B9D3C6"] },
  }),
  "category-decorative.svg": buildDiamond({
    width: 800, height: 400, ariaLabel: "Decorative category banner", mode: "light",
    cx: 400, cy: 165, r: 95, wordmarkY: 330, wordmarkSize: 28, wordmarkSpacing: 6,
    bg: null, fill: { type: "gradient", stops: ["#E8D5E8", "#D6BBD9"] },
  }),
};

// Guarded so other scripts can `import { buildDiamond }` from this file
// (to build one-off variants) without triggering a full regeneration of
// every placeholder as a side effect of the import.
if (import.meta.main) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const [name, svg] of Object.entries(files)) {
    fs.writeFileSync(path.join(OUT_DIR, name), svg);
    console.log(`wrote ${OUT_DIR}/${name}`);
  }
}
