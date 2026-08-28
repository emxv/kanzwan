/**
 * Resizes + re-compresses images in public/products (and public/categories,
 * if present) in place: caps width at 1600px (plenty for the PDP gallery —
 * next/image serves smaller responsive variants from this at request time)
 * and re-encodes as PNG with strong compression. Run this on any new image
 * before committing it — source photos/renders often arrive at several MB
 * and multiple thousand px wide, and the project's own image rule caps
 * uploads at 1MB.
 *
 * Usage: node scripts/optimize-product-images.mjs
 */
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const MAX_WIDTH = 1600;
const DIRS = ["public/products", "public/categories"];

for (const dir of DIRS) {
  if (!fs.existsSync(dir)) continue;

  for (const file of fs.readdirSync(dir)) {
    if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
    const filePath = path.join(dir, file);
    const before = fs.statSync(filePath).size;

    const image = sharp(filePath).resize({ width: MAX_WIDTH, withoutEnlargement: true });
    const buffer = /\.png$/i.test(file)
      ? await image.png({ compressionLevel: 9, adaptiveFiltering: true, quality: 90 }).toBuffer()
      : /\.webp$/i.test(file)
        ? await image.webp({ quality: 85 }).toBuffer()
        : await image.jpeg({ quality: 85, mozjpeg: true }).toBuffer();

    // Write-then-rename rather than writing filePath directly: on Windows,
    // sharp/libvips can still hold the source file open by the time the
    // promise above resolves, and overwriting it in place intermittently
    // fails with EBUSY/UNKNOWN. Writing to a sibling temp path first avoids
    // touching the still-open handle; renaming over the original is atomic.
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, buffer);
    fs.renameSync(tmpPath, filePath);
    const after = fs.statSync(filePath).size;
    const flag = after > 1024 * 1024 ? "  ⚠ still over 1MB" : "";
    console.log(
      `${dir}/${file}: ${(before / 1024).toFixed(0)}KB -> ${(after / 1024).toFixed(0)}KB${flag}`,
    );
  }
}
