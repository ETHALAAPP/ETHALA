import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ProgressiveImage } from "@/components/shared/ProgressiveImage";
import { PREVIEW } from "@/assets/previews";
import { useTiltHover } from "@/hooks/use-tilt-hover";
import owner600 from "@/assets/illustrations/journeys/owner-600.webp";
import owner1200 from "@/assets/illustrations/journeys/owner-1200.webp";
import sitter600 from "@/assets/illustrations/journeys/sitter-600.webp";
import sitter1200 from "@/assets/illustrations/journeys/sitter-1200.webp";

const artwork = {
  owner: { small: owner600, large: owner1200, height: 831 },
  sitter: { small: sitter600, large: sitter1200, height: 992 },
};

export default function WelcomeCards({ owner, sitter }: { owner: string; sitter: string }) {
  const { t } = useTranslation();
  const hover = useTiltHover();

  return (
    <section id="journeys" aria-labelledby="journeys-title" tabIndex={-1} className="welcome-wrap welcome-choices focus:outline-none">
      <h2 id="journeys-title"><span>{t("start.choose")}</span></h2>
      <p><span>{t("entry.choiceIntro")}</span></p>
      <ul>
        {(["owner", "sitter"] as const).map((role) => {
          const art = artwork[role];
          return (
            <li key={role}>
              <Link className="journey-link tilt-link" to={role === "owner" ? owner : sitter}
                aria-labelledby={`journey-${role}`} aria-describedby={`description-${role}`}
                {...hover}>
                <div className={`journey-panel tilt-face journey-${role}`}>
                  <div>
                    <h3 id={`journey-${role}`}>{t(`start.${role}.title`)}</h3>
                    <p id={`description-${role}`}>{t(role === "owner" ? "entry.ownerIntro" : "entry.sitterIntro")}</p>
                  </div>
                  <ProgressiveImage preview={PREVIEW[role]} alt="" draggable={false} width={1200} height={art.height} decoding="async"
                    src={art.small} srcSet={`${art.small} 600w, ${art.large} 1200w`}
                    sizes="(min-width: 900px) min(22vw, 290px), min(44vw, 300px)" />
                  <span className="tilt-glow" aria-hidden="true">
                    <span><span className="tilt-spot" /></span>
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
