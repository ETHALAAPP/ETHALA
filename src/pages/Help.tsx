import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import ReadingPage from "@/components/shared/ReadingPage";
import { SupportList } from "@/components/shared/Support";

export default function Help() {
  const { t } = useTranslation();
  return <ReadingPage title={t("support.center")} intro={t("help.intro")}>
    <SupportList/>
    <Link to="/policies" className="tap-44 mt-5 font-semibold text-primary underline">{t("support.legal")}</Link>
  </ReadingPage>;
}
