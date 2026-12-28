import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { OFFICE_PATH } from "@/data/office";
import { hasSession } from "@/data/navigation";
import { useDemo } from "@/state/demo/context";
import Expandable from "./Expandable";

export const EMAIL = "ethala.app@gmail.com";
export const INSTAGRAM = "https://www.instagram.com/ethala.dz/";
export const TOPICS = ["faq", "contact", "about", "how", "terms", "privacy", "legal", "version"] as const;
export type Topic = (typeof TOPICS)[number];
const questions = ["what", "owner", "sitter", "booking", "messaging", "reviews", "privacy", "technical"];
const privacy = ["storage", "transmit", "location", "documents", "photos", "remove"];

export function SupportContent({ topic }: { topic: Topic }) {
  const { t } = useTranslation();
  const { state } = useDemo();
  if (topic === "version") return null;
  if (topic === "faq")
    return (
      <div className="space-y-2">
        {questions.map((key) => (
          <Expandable key={key} surface label={t(`help.q.${key}.q`)}>
            <p className="max-w-[64ch] px-3 pb-2 leading-relaxed text-muted-foreground">{t(`help.q.${key}.a`)}</p>
          </Expandable>
        ))}
      </div>
    );
  if (topic === "contact")
    return (
      <div className="flex flex-col items-start gap-2 leading-relaxed">
        <Link
          className="tap-44 font-semibold text-primary underline"
          to={hasSession(state) ? OFFICE_PATH : "/auth?next=" + encodeURIComponent(OFFICE_PATH)}
        >
          {t("ops.office")}
          {!hasSession(state) && " · " + t("support.login")}
        </Link>
        <p>{t("ops.local")}</p>
        <a className="tap-44 text-primary underline" href={"mailto:" + EMAIL}>
          <bdi>{EMAIL}</bdi>
        </a>
        <a className="tap-44 text-primary underline" href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
          <bdi>Instagram · @ethala.dz</bdi>
        </a>
      </div>
    );
  if (topic === "privacy")
    return (
      <div className="max-w-[65ch] space-y-3 leading-relaxed">
        {privacy.map((k) => (
          <p key={k}>{t(`policies.points.${k}`)}</p>
        ))}
      </div>
    );
  return <p className="max-w-[65ch] leading-relaxed">{t(topic === "legal" ? "support.legalText" : "entry." + topic + "Text")}</p>;
}

export function SupportList({ legal = false }: { legal?: boolean }) {
  const { t } = useTranslation();
  const { hash } = useLocation();
  useEffect(() => {
    const topic = TOPICS.find(key => "#" + key === hash);
    if (!topic) return;
    const frame = requestAnimationFrame(() => document.getElementById(topic)?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [hash]);
  return (
    <div className="mt-6 space-y-7">
      {TOPICS.filter((k) => ["terms", "privacy", "legal", "version"].includes(k) === legal).map((topic) => (
        <section key={topic} id={topic} className="scroll-mt-24">
          <h2 className="mb-2 text-title font-semibold">{t(`support.${topic}`)}</h2>
          <SupportContent topic={topic} />
        </section>
      ))}
    </div>
  );
}
