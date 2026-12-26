import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import Expandable from "@/components/shared/Expandable";
import ReadingPage from "@/components/shared/ReadingPage";
import { INLINE_LINK } from "@/components/shared/link-styles";

const QUESTIONS = ["what", "coverage"] as const;
const ANSWER = "max-w-[64ch] px-3 pb-2 text-base leading-relaxed text-muted-foreground";

export default function Help() {
  const { t } = useTranslation();

  return (
    <ReadingPage title={t("help.title")} intro={t("help.intro")}>
      <div className="mt-6 space-y-2.5">
        {QUESTIONS.map((key) => (
          <Expandable key={key} surface label={t(`help.q.${key}.q`)}>
            <p className={ANSWER}>{t(`help.q.${key}.a`)}</p>
          </Expandable>
        ))}
        {/* The reset itself lives in Settings (§88): this points at it rather
            than putting a second destructive trigger here. */}
        <Expandable surface label={t("help.reset.title")}>
          <p className={ANSWER}>
            {t("help.reset.body")}{" "}
            <Link to="/settings#reset" className={INLINE_LINK}>
              {t("help.reset.inSettings")}
            </Link>
          </p>
        </Expandable>
      </div>
    </ReadingPage>
  );
}
