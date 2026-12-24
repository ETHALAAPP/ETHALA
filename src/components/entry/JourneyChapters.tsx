import type { ReactNode, RefObject } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

import SpaceCard from "./SpaceCard";
import "./entry.css";

/** The elements the entry thread measures (`/welcome` only). */
export type ChapterRefs = {
  head: RefObject<HTMLDivElement>;
  list: RefObject<HTMLUListElement>;
  owner: RefObject<HTMLLIElement>;
  sitter: RefObject<HTMLLIElement>;
  ownerArt: RefObject<HTMLImageElement>;
  sitterArt: RefObject<HTMLImageElement>;
};

type Door = { to: string; onClick?: () => void };

/**
 * The two journeys (ETHALA 1.5, Gate B): « Faire garder mon animal » on the
 * owner's ground and « Devenir pet-sitter » on the sitter's, staggered. Each
 * chapter's ONLY control is the 56 px arrow, named by its title. The pictures
 * are decorative, stand on their chapter and never mirror. Shared by `/welcome`
 * (with the thread) and the `/start` fallback (without it).
 */
export default function JourneyChapters({
  owner,
  sitter,
  heading,
  refs,
  className,
  titleAs: Title = "h3",
}: {
  owner: Door;
  sitter: Door;
  /** The section's heading block (an h2 and one sentence). */
  heading: ReactNode;
  refs?: ChapterRefs;
  className?: string;
  /** The chapters' heading level: h3 under the section's h2 (/welcome), h2
      under a page h1 (/start). */
  titleAs?: "h2" | "h3";
}) {
  const { t } = useTranslation();
  return (
    <section id="journeys" aria-labelledby="journeys-title" tabIndex={-1} className={cn("entry-wrap entry-journeys focus:outline-none", className)}>
      <div ref={refs?.head} className="entry-j-head">
        {heading}
      </div>
      <ul ref={refs?.list} className="entry-chapters">
        <SpaceCard
          variant="chapter"
          space="owner"
          title={t("start.owner.title")}
          body={t("start.owner.body")}
          titleAs={Title}
          door={owner}
          itemRef={refs?.owner}
          artRef={refs?.ownerArt}
        />
        <SpaceCard
          variant="chapter"
          space="sitter"
          title={t("start.sitter.title")}
          body={t("start.sitter.body")}
          titleAs={Title}
          door={sitter}
          itemRef={refs?.sitter}
          artRef={refs?.sitterArt}
        />
      </ul>
    </section>
  );
}
