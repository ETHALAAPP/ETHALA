import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

/** One star of a rating: amber with a dark-amber edge when counted, a control
    outline when not (`.rating-star`, index.css). The only place a star's
    colours are decided. */
export default function RatingStar({ filled, className }: { filled: boolean; className?: string }) {
  return <Star aria-hidden="true" data-empty={filled ? undefined : ""} className={cn("rating-star", className)} />;
}
