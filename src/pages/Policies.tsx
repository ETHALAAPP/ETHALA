import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";

import BackButton from "@/components/shared/BackButton";

const POINTS = ["transmit", "location", "remove"] as const;

export default function Policies() {
  const { t } = useTranslation();

  return (
    <div className="container pb-6 pt-2 md:pb-10 md:pt-3">
      <Helmet>
        <title>
          {t("common.appName")} — {t("policies.title")}
        </title>
        <meta name="description" content={t("policies.intro")} />
      </Helmet>

      <div className="reading-page mx-auto max-w-[720px]">
        <BackButton fallback="/account" />
        <h1 className="text-h1 font-semibold text-foreground md:text-h1-lg">{t("policies.title")}</h1>
        <p className="mt-4 max-w-[64ch] text-lead text-muted-foreground">{t("policies.intro")}</p>

        <ul role="list" className="reading-list mt-10 space-y-6">
          {POINTS.map((key) => (
            <li key={key} className="border-b border-border pb-6 last:border-0">
              <p className="max-w-[64ch] text-base leading-relaxed text-foreground">{t(`policies.points.${key}`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
