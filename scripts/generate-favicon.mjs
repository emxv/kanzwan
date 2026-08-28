/**
 * Generates the site favicon/app icons from a simplified version of the
 * brand's gem-cut diamond mark (see generate-placeholder-art.mjs) — the
 * full woven-lattice pattern is illegible at 16-32px, so this drops the
 * internal linework and keeps just the diamond silhouette + border on a
 * dark rounded backdrop, matching the hero's charcoal/gold palette.
 *
 * Re-run after changing any parameter below: node scripts/generate-favicon.mjs
 */
import fs from "node:fs";
import sharp from "sharp";

const CX = 128;
const CY = 128;
const RX = 78;
const RY_TOP = 92;
const RY_BOTTOM = 110;
const BG = "#2E2A26";
const BG_RADIUS = 56;
const GRAD_FROM = "#8C6239";
const GRAD_TO = "#D9B98A";
const BORDER = "#D9B98A";
const BORDER_WIDTH = 6;

const points = [
  `${CX},${CY - RY_TOP}`,
  `${CX + RX},${CY}`,
  `${CX},${CY + RY_BOTTOM}`,
  `${CX - RX},${CY}`,
].join(" ");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="g" x1="${CX - RX}" y1="${CY - RY_TOP}" x2="${CX + RX}" y2="${CY + RY_BOTTOM}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${GRAD_FROM}"/>
      <stop offset="100%" stop-color="${GRAD_TO}"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="${BG_RADIUS}" fill="${BG}"/>
  <polygon points="${points}" fill="url(#g)" stroke="${BORDER}" stroke-width="${BORDER_WIDTH}" stroke-linejoin="round"/>
</svg>
`;

fs.writeFileSync("src/app/icon.svg", svg);
console.log("wrote src/app/icon.svg");

function icoDirEntry(size, dataLength, offset) {
  const buf = Buffer.alloc(16);
  buf.writeUInt8(size >= 256 ? 0 : size, 0);
  buf.writeUInt8(size >= 256 ? 0 : size, 1);
  buf.writeUInt8(0, 2); // no palette
  buf.writeUInt8(0, 3); // reserved
  buf.writeUInt16LE(1, 4); // color planes
  buf.writeUInt16LE(32, 6); // bits per pixel
  buf.writeUInt32LE(dataLength, 8);
  buf.writeUInt32LE(offset, 12);
  return buf;
}

async function main() {
  const sizes = [16, 32, 48];
  const pngBuffers = await Promise.all(
    sizes.map((size) => sharp(Buffer.from(svg)).resize(size, size).png().toBuffer()),
  );

  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(sizes.length, 4);

  let offset = 6 + 16 * sizes.length;
  const entries = [];
  for (let i = 0; i < sizes.length; i++) {
    entries.push(icoDirEntry(sizes[i], pngBuffers[i].length, offset));
    offset += pngBuffers[i].length;
  }

  fs.writeFileSync("src/app/favicon.ico", Buffer.concat([header, ...entries, ...pngBuffers]));
  console.log("wrote src/app/favicon.ico");

  const appleIcon = await sharp(Buffer.from(svg)).resize(180, 180).png().toBuffer();
  fs.writeFileSync("src/app/apple-icon.png", appleIcon);
  console.log("wrote src/app/apple-icon.png");
}

main();
