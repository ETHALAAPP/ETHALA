import { useEffect, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import owner600 from "@/assets/illustrations/journeys/owner-600.webp";
import owner1200 from "@/assets/illustrations/journeys/owner-1200.webp";
import sitter600 from "@/assets/illustrations/journeys/sitter-600.webp";
import sitter1200 from "@/assets/illustrations/journeys/sitter-1200.webp";

const artwork = {
  owner: { small: owner600, large: owner1200, height: 831 },
  sitter: { small: sitter600, large: sitter1200, height: 992 },
};

// Measure the flat hit area once, before writing either transform.
function updateHover(link: HTMLAnchorElement, clientX: number, clientY: number) {
  const rect = link.getBoundingClientRect();
  const left = clientX - rect.left;
  const top = clientY - rect.top;
  const x = Math.max(0, Math.min(1, left / rect.width));
  const y = Math.max(0, Math.min(1, top / rect.height));
  const scale = Math.min(16, 10 / Math.hypot(x - 0.5, y - 0.5));
  const panel = link.querySelector<HTMLElement>(".journey-panel")!;
  const spot = link.querySelector<HTMLElement>(".journey-spot")!;
  if (!link.hasAttribute("data-mouse")) link.setAttribute("data-mouse", "");
  panel.style.setProperty("--journey-tilt", `rotateX(${(0.5 - y) * scale}deg) rotateY(${(x - 0.5) * scale}deg)`);
  spot.style.transform = `translate3d(${left}px, ${top}px, 0)`;
}

export default function WelcomeCards({ owner, sitter }: { owner: string; sitter: string }) {
  const { t } = useTranslation();
  const frame = useRef<number | null>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  function clearHover(event: PointerEvent<HTMLAnchorElement>) {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    event.currentTarget.removeAttribute("data-mouse");
  }

  function trackPointer(event: PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType !== "mouse") return clearHover(event);
    const link = event.currentTarget;
    pointer.current.x = event.clientX;
    pointer.current.y = event.clientY;
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      updateHover(link, pointer.current.x, pointer.current.y);
    });
  }

  return (
    <section id="journeys" aria-labelledby="journeys-title" tabIndex={-1} className="welcome-wrap welcome-choices focus:outline-none">
      <h2 id="journeys-title"><span>{t("start.choose")}</span></h2>
      <p><span>{t("entry.choiceIntro")}</span></p>
      <ul>
        {(["owner", "sitter"] as const).map((role) => {
          const art = artwork[role];
          return (
            <li key={role}>
              <Link className="journey-link" to={role === "owner" ? owner : sitter}
                aria-labelledby={`journey-${role}`} aria-describedby={`description-${role}`}
                onPointerMove={trackPointer} onPointerEnter={trackPointer}
                onPointerLeave={clearHover} onPointerCancel={clearHover}>
                <div className={`journey-panel journey-${role}`}>
                  <div>
                    <h3 id={`journey-${role}`}>{t(`start.${role}.title`)}</h3>
                    <p id={`description-${role}`}>{t(role === "owner" ? "entry.ownerIntro" : "entry.sitterIntro")}</p>
                  </div>
                  <img alt="" draggable={false} width={1200} height={art.height} decoding="async"
                    src={art.small} srcSet={`${art.small} 600w, ${art.large} 1200w`}
                    sizes="(min-width: 900px) min(22vw, 290px), min(44vw, 300px)" />
                  <span className="journey-glow" aria-hidden="true">
                    <span><span className="journey-spot" /></span>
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
