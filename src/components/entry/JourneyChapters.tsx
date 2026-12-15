import type { ReactNode, RefObject } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import ownerArt600 from "@/assets/illustrations/journeys/owner-600.webp";
import ownerArt1200 from "@/assets/illustrations/journeys/owner-1200.webp";
import sitterArt600 from "@/assets/illustrations/journeys/sitter-600.webp";
import sitterArt1200 from "@/assets/illustrations/journeys/sitter-1200.webp";
import { cn } from "@/lib/utils";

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
        <li ref={refs?.owner} className="entry-chapter entry-chapter--owner">
          <div className="entry-ch-copy">
            <Title id="journey-owner" className="text-persuade-3 font-semibold text-foreground">
              {t("start.owner.title")}
            </Title>
            <p className="text-lead font-light text-muted-foreground">{t("start.owner.body")}</p>
            <Link to={owner.to} onClick={owner.onClick} aria-labelledby="journey-owner" className="entry-go">
              <ArrowRight aria-hidden="true" strokeWidth={2} />
            </Link>
          </div>
          <img
            ref={refs?.ownerArt}
            src={ownerArt1200}
            srcSet={`${ownerArt600} 600w, ${ownerArt1200} 1200w`}
            sizes="(min-width: 1024px) 34vw, 92vw"
            width={1200}
            height={831}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            draggable={false}
            className="entry-ch-art entry-rise"
          />
        </li>
        <li ref={refs?.sitter} className="entry-chapter entry-chapter--sitter">
          <img
            ref={refs?.sitterArt}
            src={sitterArt1200}
            srcSet={`${sitterArt600} 600w, ${sitterArt1200} 1200w`}
            sizes="(min-width: 1024px) 30vw, 92vw"
            width={1200}
            height={992}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            draggable={false}
            className="entry-ch-art entry-rise"
          />
          <div className="entry-ch-copy">
            <Title id="journey-sitter" className="text-persuade-3 font-semibold text-foreground">
              {t("start.sitter.title")}
            </Title>
            <p className="text-lead font-light text-muted-foreground">{t("start.sitter.body")}</p>
            <Link to={sitter.to} onClick={sitter.onClick} aria-labelledby="journey-sitter" className="entry-go">
              <ArrowRight aria-hidden="true" strokeWidth={2} />
            </Link>
          </div>
        </li>
      </ul>
    </section>
  );
}
