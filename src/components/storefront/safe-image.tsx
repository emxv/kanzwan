"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";

const DEFAULT_FALLBACK = "/placeholders/product-1.svg";

/**
 * Drop-in replacement for next/image's <Image> that swaps to a placeholder
 * on load failure instead of showing a broken-image icon. Product/category
 * images can 404 (missing file, bad URL, object storage hiccup) without
 * the page looking broken — the product itself still renders normally.
 */
export function SafeImage({ src, fallbackSrc = DEFAULT_FALLBACK, alt, ...props }: ImageProps & { fallbackSrc?: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <Image
      {...props}
      alt={alt}
      src={failed ? fallbackSrc : src}
      onError={() => setFailed(true)}
    />
  );
}
