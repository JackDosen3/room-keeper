import Image from "next/image";
import { categories } from "@/lib/types";
import { cn } from "@/lib/utils";

const photos: Record<string, string> = {
  BUILDING: "building",
  RETAIL: "retail",
  LAND: "land",
  HOUSE: "house",
  FACTORY: "factory",
  WAREHOUSE: "warehouse",
};

export function PropertyPhoto({
  category,
  className,
  sizes = "96px",
}: {
  category: string;
  className?: string;
  sizes?: string;
}) {
  return (
    <div className={cn("relative shrink-0 overflow-hidden bg-slate-100", className)}>
      <Image
        src={`/images/properties/${photos[category] || "building"}.jpg`}
        alt={`${categories[category] || "매물"} 임시 참고 사진`}
        fill
        sizes={sizes}
        className="object-cover"
      />
    </div>
  );
}
