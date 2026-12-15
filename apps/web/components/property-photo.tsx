"use client";
import { useState } from "react";
import { ImageOff } from "lucide-react";
import { categories } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PropertyPhoto({
  category,
  photos,
  className,
}: {
  category: string;
  photos?: string[];
  className?: string;
  sizes?: string;
}) {
  return (
    <div className={cn("relative shrink-0 overflow-hidden bg-slate-100", className)}>
      {photos?.[0] ? (
        // Uploaded photographs can be data URLs, so they are rendered directly.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photos[0]}
          alt={`${categories[category] || "매물"} 등록 사진`}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-slate-400" aria-label="등록된 사진 없음">
          <ImageOff size={20} strokeWidth={1.5} aria-hidden="true" />
          <span className="text-[10px]">사진 없음</span>
        </div>
      )}
    </div>
  );
}

export function PropertyGallery({
  category,
  photos = [],
}: {
  category: string;
  photos?: string[];
}) {
  const [selected, setSelected] = useState(0);
  const activeIndex = selected < photos.length ? selected : 0;
  return (
    <div className="mb-5">
      <PropertyPhoto
        category={category}
        photos={photos.length ? [photos[activeIndex]] : []}
        className="aspect-[16/10] w-full rounded-xl"
      />
      {photos.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="매물 사진 선택">
          {photos.map((photo, index) => (
            <button
              key={`${index}-${photo.slice(-20)}`}
              type="button"
              className={cn("shrink-0 rounded-lg border-2 p-0.5", index === activeIndex ? "border-primary" : "border-transparent")}
              aria-label={`사진 ${index + 1} 보기`}
              aria-pressed={index === activeIndex}
              onClick={() => setSelected(index)}
            >
              <PropertyPhoto category={category} photos={[photo]} className="h-20 w-28 rounded-md" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
