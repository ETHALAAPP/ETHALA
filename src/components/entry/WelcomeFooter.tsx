import { Instagram } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import BrandMark from "@/components/shared/BrandMark";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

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

export default function WelcomeFooter({ owner, sitter }: { owner: string; sitter: string }) {
  const { t } = useTranslation();
  return (
    <footer className="welcome-footer">
      <div className="welcome-wrap">
        <div>
          <BrandMark nameClassName="text-inherit" />
          <p>{t("entry.titleLead")}<br />{t("entry.titleRest")}</p>
          <div className="welcome-social">
            <a href="https://www.instagram.com/ethala.dz/" target="_blank" rel="noopener noreferrer"
              aria-label="Instagram ETHALA">
              <bdi>ethala.dz</bdi>
              <Instagram aria-hidden="true" size={20} />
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
      </div>
    </footer>
  );
}
