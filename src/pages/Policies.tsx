import { useTranslation } from "react-i18next";

import ReadingPage from "@/components/shared/ReadingPage";

const POINTS = ["transmit", "location", "remove"] as const;

export default function Policies() {
  const { t } = useTranslation();

  return (
    <ReadingPage title={t("policies.title")} intro={t("policies.intro")}>
      <div className="reading-list mt-8 space-y-7">
        {POINTS.map((key) => (
          <section key={key}>
            <h2 className="text-name font-semibold text-foreground">{t(`policies.headings.${key}`)}</h2>
            <p className="mt-1.5 max-w-[64ch] text-base leading-relaxed text-muted-foreground">{t(`policies.points.${key}`)}</p>
          </section>
        ))}
      </div>
    </ReadingPage>
  );
}
