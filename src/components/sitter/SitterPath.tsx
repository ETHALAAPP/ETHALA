import { useTranslation } from "react-i18next";

import { PREVIEW } from "@/assets/previews";
import sitterArt600 from "@/assets/illustrations/journeys/sitter-600.webp";
import sitterArt1200 from "@/assets/illustrations/journeys/sitter-1200.webp";
import { ProgressiveImage } from "@/components/shared/ProgressiveImage";
import { Rail, type RailStep } from "@/components/shared/Rail";
import { cn } from "@/lib/utils";

/* The real path, in the order the domain imposes (`admission.ts`): the
   application, the team's review, the public profile, and the activation only
   the sitter decides. Nothing is promised about income, demand or how long a
   review takes. */
const PATH = ["apply", "review", "profile", "activate"] as const;

/** The entrance of the sitter's space, and what stands beside the application
    while there is no profile to show yet. */
export default function SitterPath({ className, stacked = false }: { className?: string; stacked?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={cn("grid gap-8", !stacked && "md:grid-cols-[minmax(0,1fr)_15rem] md:items-start md:gap-10", className)}>
      <ProgressiveImage
        preview={PREVIEW.sitter}
        src={sitterArt1200}
        srcSet={`${sitterArt600} 600w, ${sitterArt1200} 1200w`}
        sizes={stacked ? "20rem" : "(min-width: 768px) 15rem, min(22rem, 92vw)"}
        width={1200}
        height={992}
        alt=""
        aria-hidden="true"
        decoding="async"
        draggable={false}
        className={cn("mx-auto h-auto w-full select-none", stacked ? "max-w-[20rem]" : "max-w-[22rem] md:order-2 md:max-w-none")}
      />
      <section aria-labelledby="sitter-path" className={stacked ? "mx-auto w-full max-w-[30rem]" : "md:order-1"}>
        <h2 id="sitter-path" className="text-name font-semibold text-foreground">
          {t("sitterFlow.start.pathTitle")}
        </h2>
        <Rail
          className={cn("mt-3", !stacked && "[--knot-ground:var(--background)]")}
          steps={PATH.map(
            (key, i): RailStep => ({
              key,
              state: i === 0 ? "current" : "upcoming",
              label: t(`sitterFlow.start.path.${key}.label`),
              hint: t(`sitterFlow.start.path.${key}.hint`),
            }),
          )}
        />
      </section>
    </div>
  );
}
