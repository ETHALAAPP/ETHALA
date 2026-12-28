import { useTranslation } from "react-i18next";
import ReadingPage from "@/components/shared/ReadingPage";
import { SupportList } from "@/components/shared/Support";

export default function Policies() {
  const { t } = useTranslation();
  return <ReadingPage title={t("support.legal")} intro={t("policies.intro")}><SupportList legal/></ReadingPage>;
}
