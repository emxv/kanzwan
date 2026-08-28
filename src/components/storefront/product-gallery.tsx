"use client";

import { useState } from "react";
import { SafeImage } from "./safe-image";

export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const displayImages = images.length > 0 ? images : ["/placeholders/product-1.svg"];
  const [active, setActive] = useState(0);

  return (
    <div>
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-background">
        <SafeImage
          src={displayImages[active]}
          alt={alt}
          fill
          priority
          className="object-cover"
          sizes="(min-width: 768px) 50vw, 100vw"
        />
      </div>
      {displayImages.length > 1 && (
        <div className="mt-3 flex gap-2">
          {displayImages.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              aria-current={i === active}
              className={`relative h-16 w-16 overflow-hidden rounded border-2 ${
                i === active ? "border-brand" : "border-border"
              }`}
            >
              <SafeImage src={src} alt="" fill className="object-cover" sizes="64px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
