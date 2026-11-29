import Image from "next/image";
import { Utensils } from "lucide-react";

/** A cover photo, or a neutral placeholder when there's no image. */
export function Photo({ src, alt, sizes, className = "", priority = false }: { src?: string; alt: string; sizes: string; className?: string; priority?: boolean }) {
  if (!src)
    return (
      <span className={`absolute inset-0 flex items-center justify-center bg-blush text-maroon/40 ${className}`}>
        <Utensils size={22} />
      </span>
    );
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`object-cover ${className}`} />;
}
