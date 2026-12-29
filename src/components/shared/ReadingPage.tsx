import { hasSession, WELCOME_PATH } from "@/data/navigation";
import { useDemo } from "@/state/demo/context";
import type { ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";

import BackButton from "@/components/shared/BackButton";

/**
 * One layout for what is read rather than done (Aide, Données et
 * confidentialité): the title, one line, then short headings. A long answer
 * is folded under its question (`Expandable`).
 */
export default function ReadingPage({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  const { t } = useTranslation();
  const { state } = useDemo();
  return (
    <div className="container pb-6 pt-2 md:pb-10 md:pt-6">
      <Helmet>
        <title>
          {t("common.appName")} — {title}
        </title>
        <meta name="description" content={intro} />
      </Helmet>
      <div className="reading-page mx-auto max-w-[720px]">
        <BackButton fallback={hasSession(state) ? "/account" : WELCOME_PATH} />
        <h1 className="text-h1 font-semibold text-foreground">{title}</h1>
        {intro && <p className="mt-1.5 max-w-[64ch] text-ui text-muted-foreground">{intro}</p>}
        {children}
      </div>
    </div>
  );
}
