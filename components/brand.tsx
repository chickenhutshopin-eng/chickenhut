import type { ReactNode } from "react";

/** The "Y" bird from the Chicken Hut flyer: cupped body, long neck, red comb. */
export function LogoMark({ color = "currentColor", className = "h-10 w-10" }: { color?: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden fill="none">
      <path d="M8 13c-.5 9 4.5 15 13 15.5" stroke={color} strokeWidth="5.5" strokeLinecap="round" />
      <path d="M14 15.5c.8 4.5 3.5 7 7.5 7.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M21.5 28.5c6-1 10-7.5 12.5-17" stroke={color} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M21.5 28V42" stroke={color} strokeWidth="5.5" strokeLinecap="round" />
      <path d="M29.5 8.5c1.5-4.5 8-5.5 10.5-1.5-3.5-.8-7-.3-10.5 1.5z" fill="#E8473F" />
    </svg>
  );
}

/** Mark + heavy slab CHICKEN HUT™. */
export function Wordmark({ size = "md", className = "" }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const s = {
    sm: { mark: "h-8 w-8 -mr-0.5", text: "text-[1.5rem]", tm: "text-[0.4375rem]" },
    md: { mark: "h-11 w-11 -mr-1", text: "text-[2.2rem]", tm: "text-[0.5625rem]" },
    lg: { mark: "h-16 w-16 -mr-1 sm:h-20 sm:w-20", text: "text-[3.2rem] sm:text-7xl", tm: "text-[0.625rem]" },
  }[size];
  return (
    <span className={`inline-flex items-end ${className}`}>
      <LogoMark className={`${s.mark} shrink-0`} />
      <span className={`wordmark ${s.text}`}>Chicken Hut</span>
      <sup className={`ml-0.5 self-start font-bold ${s.tm}`}>TM</sup>
    </span>
  );
}

/** Yellow brush-stroke label, like the flyer's section headers. */
export function Brush({ children, className = "", fill = "#F2C12E" }: { children: ReactNode; className?: string; fill?: string }) {
  return (
    <span className={`relative inline-block px-4 py-1 ${className}`}>
      <svg viewBox="0 0 200 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        <path d="M6 10C40 3 110 5 197 7l-3 6 5 4-4 7 2 6C130 35 60 37 9 33l5-5-11-3 7-4-8-5z" fill={fill} />
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}

export function Chillies({ n, className = "" }: { n: number; className?: string }) {
  if (!n) return null;
  return (
    <span className={`inline-flex gap-[2px] ${className}`} aria-label={`Spice level ${n} of 3`} title={`Spice ${n}/3`}>
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 10 14" className="h-2.5 w-2" style={{ opacity: i < n ? 1 : 0.2 }} aria-hidden>
          <path d="M5 2c3 1 3 6 1 10-1 2-3 1-2-1 1-3 1-6 1-9z" fill="#D9372D" />
          <path d="M5 2c0-1 1-2 2-1" stroke="#1F7A45" strokeWidth="1.2" fill="none" />
        </svg>
      ))}
    </span>
  );
}

/** Indian non-veg mark (brown triangle in a square). */
/** Green dot in a green square: vegetarian. */
export function Veg({ className = "" }: { className?: string }) {
  return (
    <span className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] border-[#1F7A45] ${className}`} aria-label="Veg" title="Veg">
      <span className="h-1.5 w-1.5 rounded-full bg-[#1F7A45]" />
    </span>
  );
}

/** The right veg / non-veg mark. */
export const FoodMark = ({ veg, className = "" }: { veg?: boolean; className?: string }) => (veg ? <Veg className={className} /> : <NonVeg className={className} />);

export function NonVeg({ className = "" }: { className?: string }) {
  return (
    <span className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] border-[#A0331E] ${className}`} aria-label="Non-veg" title="Non-veg">
      <span className="h-0 w-0 border-x-[3.5px] border-b-[6px] border-x-transparent border-b-[#A0331E]" />
    </span>
  );
}
