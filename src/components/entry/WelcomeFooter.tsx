import { Instagram } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { GmailMark } from "@/components/icons/ethala-icons";
import BrandMark from "@/components/shared/BrandMark";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { dragSheet, seam, sheetOf } from "@/lib/sheet-drag";
import type { Rest } from "@/lib/sheet-motion";

function Info({ label, paragraphs }: { label: string; paragraphs: string[] }) {
  return (
    <Dialog>
      <DialogTrigger>{label}</DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[85dvh] overflow-y-auto text-start">
        <DialogTitle className="px-4 text-primary">{label}</DialogTitle>
        {paragraphs.map((text) => <p key={text} className="whitespace-pre-line leading-relaxed">{text}</p>)}
      </DialogContent>
    </Dialog>
  );
}

const INSTAGRAM = "https://www.instagram.com/ethala.dz/";
const EMAIL = "ethala.app@gmail.com";

/** On a phone the footer is a sheet (welcome.css): once the choice screen
 * is reached, a bar waits at the bottom — Instagram on the left, Gmail on the
 * right, the sheet's handle between them, which raises the footer and lowers
 * it again, pressed or drawn by a finger (`lib/sheet-drag`, as every sheet;
 * this one waits under its bar instead of leaving). Elsewhere the footer stays in the page and the bar is hidden. */
const SHEET = "(max-width: 719px)";

function useSheet() {
  const [open, setOpen] = useState(false);
  const [peek, setPeek] = useState(false);
  const [phone, setPhone] = useState(() => window.matchMedia(SHEET).matches);
  const handle = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const move = useRef<(to?: Rest) => void>(() => {});

  useLayoutEffect(() => {
    const [footer, face, behind] = [root.current, body.current, scrim.current];
    if (!phone || !footer || !face || !behind) return;
    let rest: Rest = 1, seamed = seam(face, behind);
    const sized = new ResizeObserver(() => { seamed = seam(face, behind); });
    sized.observe(face);
    const sheet = sheetOf({
      face, scrim: behind, seamed: () => seamed,
      /* Lowered, it stands behind the bar and past the screen's edge. */
      travel: () => footer.offsetHeight + face.offsetHeight,
    });
    const go = (to: Rest, speed?: number) => {
      const from = sheet.flying || sheet.y ? undefined : rest;
      rest = to;
      footer.dataset.moving = behind.dataset.moving = "";
      setOpen(!to);
      sheet.go(to, { speed, from }, () => {
        /* Lowered, its place is the style sheet's again. */
        if (to) sheet.stop();
        delete footer.dataset.moving;
        delete behind.dataset.moving;
      });
    };
    move.current = (to = rest ? 0 : 1) => { if (to !== rest) go(to); };
    const undrag = dragSheet(footer, sheet, {
      from: () => rest,
      onTake: () => { footer.dataset.moving = behind.dataset.moving = ""; },
      onRelease: go,
      grip: ".welcome-footer-handle",
    });
    return () => {
      move.current = () => {};
      undrag();
      sized.disconnect();
      sheet.stop();
      delete footer.dataset.moving;
      delete behind.dataset.moving;
      setOpen(false);
    };
  }, [phone]);

  useEffect(() => {
    const query = window.matchMedia(SHEET);
    const update = () => setPhone(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const choices = document.getElementById("journeys");
    if (!choices) return;
    const watch = new IntersectionObserver(([entry]) => setPeek(entry.isIntersecting), { threshold: 0.6 });
    watch.observe(choices);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      move.current(1);
      handle.current?.focus();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  // A lowered sheet is off screen: keep its links out of reach until raised.
  return { open, peek, phone, handle, root, body, scrim, hidden: phone && !open, flip: () => move.current(), close: () => move.current(1) };
}

export default function WelcomeFooter({ owner, sitter }: { owner: string; sitter: string }) {
  const { t } = useTranslation();
  const sheet = useSheet();
  const appName = t("common.appName");
  return (
    <>
    {/* While the sheet is raised the page behind it is blurred and out of
        reach: a tap anywhere on it lowers the sheet first (the handle does
        too, and Escape). Mouse-only: the keyboard has the handle. */}
    {sheet.phone && (
      <div ref={sheet.scrim} className="welcome-footer-scrim" data-open={sheet.open || undefined} aria-hidden="true" onClick={sheet.close} />
    )}
    <footer ref={sheet.root} className="welcome-footer" data-open={sheet.open || undefined} data-peek={sheet.peek || undefined}>
      <div ref={sheet.body} className="welcome-footer-body" id="welcome-footer-content" {...(sheet.hidden ? { inert: "" } : {})}>
        <div className="welcome-footer-inner">
          <div className="welcome-wrap">
            <div className="welcome-footer-brand">
              <BrandMark nameClassName="text-inherit" />
              <p>{t("entry.titleLead")}<br />{t("entry.titleRest")}</p>
              <div className="welcome-social">
                <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" aria-label={`Instagram ${appName}`}>
                  <Instagram aria-hidden="true" size={20} />
                  <bdi>ethala.dz</bdi>
                </a>
                <a href={`mailto:${EMAIL}`} aria-label={t("entry.email")}>
                  <GmailMark aria-hidden="true" size={20} />
                  <bdi>{EMAIL}</bdi>
                </a>
              </div>
            </div>
            <div>
              <h2>{t("entry.discover")}</h2>
              <Info label={t("entry.services")} paragraphs={[t("help.q.what.a")]} />
              <Info label={t("entry.how")} paragraphs={[t("entry.howText")]} />
              <Info label={t("entry.about")} paragraphs={[t("entry.aboutText")]} />
            </div>
            <div>
              <h2>{t("entry.spaces")}</h2>
              <Link to={owner}>{t("entry.owners")}</Link>
              <Link to={sitter}>{t("entry.sitters")}</Link>
            </div>
            <div>
              <h2>{t("entry.support")}</h2>
              <Info label={t("entry.contact")} paragraphs={[t("entry.contactText")]} />
              <Info label={t("entry.faq")} paragraphs={["what", "verification", "booking", "sitters"].map(
                key => t(`help.q.${key}.q`) + "\n" + t(`help.q.${key}.a`)
              )} />
              <Info label={t("entry.privacy")} paragraphs={[t("policies.intro"), ...["storage", "transmit", "location", "documents", "photos", "remove"].map(key => t(`policies.points.${key}`))]} />
              <Info label={t("entry.terms")} paragraphs={[t("entry.termsText")]} />
            </div>
            <p className="welcome-footer-legal">© {new Date().getFullYear()} {appName}</p>
          </div>
        </div>
      </div>
      <div className="welcome-footer-bar">
        <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" aria-label={`Instagram ${appName}`}>
          <Instagram aria-hidden="true" size={22} />
        </a>
        <button
          ref={sheet.handle}
          type="button"
          className="welcome-footer-handle"
          aria-expanded={sheet.open}
          aria-controls="welcome-footer-content"
          aria-label={t(sheet.open ? "entry.footerClose" : "entry.footerOpen")}
          onClick={sheet.flip}
        >
          <span aria-hidden="true" />
        </button>
        <a href={`mailto:${EMAIL}`} aria-label={t("entry.email")}>
          <GmailMark aria-hidden="true" size={22} />
        </a>
      </div>
    </footer>
    </>
  );
}
