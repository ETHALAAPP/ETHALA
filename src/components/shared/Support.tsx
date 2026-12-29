import { CARE_ICON } from "@/components/icons/domain-icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { EMAIL, HANDLE, INSTAGRAM, TOPICS, type ShortTopic } from "@/data/support";
import { OFFICE_PATH } from "@/data/office";
import { hasSession } from "@/data/navigation";
import { useDemo } from "@/state/demo/context";
import { ANIMAL_CATALOGUE, servicesFor } from "@/data/animal-catalogue";
import { CARE_TYPES, CARE_UNIT_KEY } from "@/data/types";
import BrandMark from "./BrandMark";
import AnimalPicture from "../illustrations/AnimalPicture";
import { Button } from "../ui/button";
import { cn } from "@/lib/utils";
const link = "inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4";
const heading = "text-title font-semibold";
const card = "block rounded-2xl bg-card p-5 shadow-card hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring";
export function ContactHub() {
  const { state } = useDemo();
  const { t } = useTranslation();
  const signedIn = hasSession(state);
  return (
    <div className="space-y-4">
      <p>{t("support.contactIntro")}</p>
      <Link to={signedIn ? OFFICE_PATH : "/auth?next=" + encodeURIComponent(OFFICE_PATH)} className={card}>
        <strong className="text-primary">{t("support.messenger")}</strong>
        <p>{t("support.chat")}</p>
        {!signedIn && <p>{t("support.login")}</p>}
        <p className="mt-2 text-sm text-muted-foreground">{t("support.local")}</p>
      </Link>
      <a className={card} href={"mailto:" + EMAIL}>
        <strong className="text-primary">{t("support.email")}</strong>
        <p>{t("support.mailText", { email: EMAIL })}</p>
      </a>
      <a className={card} href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
        <strong className="text-primary">{t("support.instagram")}</strong>
        <p>{t("support.socialText", { handle: HANDLE })}</p>
      </a>
      <p className="text-sm text-muted-foreground">{t("support.protect")}</p>
    </div>
  );
}
export function AboutEthala() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <BrandMark />
      <p className={heading}>{t("support.tag")}</p>
      {["who", "mission", "vision"].map((k) => (
        <section key={k}>
          <h2 className="font-semibold">{t(`support.${k}`)}</h2>
          <p>{t(`support.${k}Text`)}</p>
        </section>
      ))}
      <section>
        <h2 className={heading}>{t("support.values")}</h2>
        <dl className="divide-y divide-border">
          {["welfare", "trust", "transparency", "responsibility", "community"].map((k) => (
            <div key={k} className="py-3">
              <dt className="font-medium">{t(`support.${k}`)}</dt>
              <dd className="text-muted-foreground">{t(`support.${k}Text`)}</dd>
            </div>
          ))}
        </dl>
      </section>
      <p>{t("support.conclusion")}</p>
      <Link className={link} to={TOPICS.contact}>
        {t("support.contact")}
      </Link>
    </div>
  );
}
export function ServicesOverview() {
  const { t } = useTranslation();
  return (
    <div className="space-y-5">
      <h2 className={heading}>{t("support.servicesTitle")}</h2>
      <p>{t("support.servicesIntro")}</p>
      {CARE_TYPES.map((s) => {
        const Icon = CARE_ICON[s];
        return (
          <section key={s} className="rounded-2xl bg-card p-5 shadow-card">
            <h3 className="flex items-center gap-2 font-semibold">
              <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
              {t(`support.${s}`)}
            </h3>
            <p>{t(`support.${s}Text`)}</p>
            <p className="mt-2 font-medium text-primary">{t(CARE_UNIT_KEY[s])}</p>
          </section>
        );
      })}
      <h2 className={heading}>{t("support.animals")}</h2>
      <p>{t("support.animalsText")}</p>
      <ul className="divide-y divide-border">
        {ANIMAL_CATALOGUE.map(({ id }) => (
          <li key={id} className="flex items-center gap-3 py-3">
            <AnimalPicture species={id} sizes="48px" className="size-12 shrink-0 rounded-xl" />
            <div>
              {t(`species.${id}`)}
              <p className="text-sm text-muted-foreground">
                {servicesFor(id)
                  .map((s) => t(`support.${s}`))
                  .join(" · ")}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
export function HowItWorks() {
  const { t } = useTranslation();
  const [role, setRole] = useState("owner");
  const [route, setRoute] = useState("direct");
  return (
    <div className="space-y-5">
      <h2 className={heading}>{t("support.howTitle")}</h2>
      <div className="flex flex-wrap gap-2">
        {["owner", "sitter"].map((k) => (
          <Button key={k} variant={role === k ? "default" : "outline"} aria-pressed={role === k} onClick={() => setRole(k)}>
            {t(`support.${k}`)}
          </Button>
        ))}
      </div>
      <h3 className={heading}>{t(`support.${role}Title`)}</h3>
      <ol className="list-decimal space-y-4 ps-6 marker:font-semibold marker:text-primary">
        {Array.from({ length: role === "owner" ? 6 : 7 }, (_, i) => (
          <li key={i} className="ps-1">
            <strong>{t(`support.${role}Steps.${i + 1}.title`)}</strong>
            <p>{t(`support.${role}Steps.${i + 1}.body`)}</p>
            {i === 2 && role === "owner" && (
              <div className="mt-2 rounded-2xl bg-secondary p-3 text-sm">
                {["direct", "post"].map((k) => (
                  <Button
                    key={k}
                    variant="ghost"
                    className={cn("h-auto min-h-11 whitespace-normal", k === route && "bg-card")}
                    aria-pressed={route === k}
                    onClick={() => setRoute(k)}
                  >
                    {t(`support.${k}`)}
                  </Button>
                ))}
                <p className="mt-2">{t(route === "direct" ? "support.methodDirect" : "support.methodPost")}</p>
              </div>
            )}
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted-foreground">{t("support.demo")}</p>
    </div>
  );
}
export function SupportContent({ topic }: { topic: ShortTopic }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-5 leading-relaxed [overflow-wrap:anywhere]">
      {topic === "about" ? (
        <AboutEthala />
      ) : topic === "services" ? (
        <ServicesOverview />
      ) : topic === "how" ? (
        <HowItWorks />
      ) : topic === "contact" ? (
        <ContactHub />
      ) : (
        <p>{t(`support.${topic}Text`)}</p>
      )}
    </div>
  );
}
