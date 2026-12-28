import type { CSSProperties } from "react";

import StoredPhoto from "@/components/shared/StoredPhoto";
import { cn } from "@/lib/utils";
import { initialsOf, portraitTone } from "@/utils/format";
import "./person-portrait.css";

/**
 * A person, everywhere the same: their own photograph, or their initials on a
 * pale tile of the space's zellige. The ground is one of four and follows the
 * name, so two people side by side are told apart and one person is the same
 * in the list, on their profile and in a conversation. The colour says nothing
 * else. Never a stock portrait. The place gives the size.
 */
export default function PersonPortrait({
  name,
  photoUrl,
  lazy = false,
  shared = false,
  className,
  style,
}: {
  name: string;
  photoUrl?: string | null;
  lazy?: boolean;
  /** The portrait that flies between a card and the profile it opens. */
  shared?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const mark = shared ? "portrait" : undefined;
  if (photoUrl) {
    return <StoredPhoto source={photoUrl} small={lazy} lazy={lazy} data-shared={mark} alt="" draggable={false} className={cn("rounded-full object-cover", className)} style={style} />;
  }
  return (
    <span aria-hidden="true" data-shared={mark} data-tone={portraitTone(name)} className={cn("person-portrait", className)} style={style}>
      <span>{initialsOf(name)}</span>
    </span>
  );
}
