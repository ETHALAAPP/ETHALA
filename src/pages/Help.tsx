import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import ReadingPage from "@/components/shared/ReadingPage";
import SearchField from "@/components/shared/SearchField";
import Expandable from "@/components/shared/Expandable";
import { SupportContent } from "@/components/shared/Support";
import { EMAIL, TOPICS, topicAt, type Topic } from "@/data/support";
import { foldText } from "@/data/conversations";

const groups = {
  discover: ["what", "services", "pets", "area", "dual"],
  owners: ["find", "choose", "animal", "post", "reach"],
  sitters: ["join", "evaluation", "documents", "correction", "activate", "rates", "hide"],
  care: ["send", "respond", "cancel", "prepare", "finish", "prices"],
  health: ["vaccines", "booklet", "needs", "access", "emergency"],
  trust: ["review", "declared", "publish", "report", "block", "privacy"],
  account: ["switch", "edit", "messages", "contact", "problem"],
};
const related: Record<string, Topic> = {
  what: "about",
  services: "services",
  pets: "services",
  dual: "how",
  join: "how",
  privacy: "privacy",
  access: "privacy",
  contact: "contact",
  problem: "contact",
};
function FAQ() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const needle = foldText(q.trim());
  const categories = Object.entries(groups)
    .map(([id, items]) => ({
      id,
      entries: items
        .map((key) => ({ key, title: t(`support.questions.${key}.title`), body: t(`support.questions.${key}.body`, { email: EMAIL }) }))
        .filter((item) => foldText(item.title + " " + item.body).includes(needle)),
    }))
    .filter((c) => c.entries.length);
  return (
    <ReadingPage title={t("support.center")} intro={t("support.intro")}>
      <h2 id="faq" className="mt-6 text-title font-semibold">
        {t("support.headline")}
      </h2>
      <SearchField
        className="my-4"
        label={t("support.search")}
        value={q}
        onChange={(v) => {
          const next = new URLSearchParams(params);
          if (v) next.set("q", v);
          else next.delete("q");
          setParams(next, { replace: true, preventScrollReset: true });
        }}
      />
      {!categories.length && <p role="status">{t("support.none")}</p>}
      {categories.map(({ id, entries }) => (
        <section key={id} className="mt-7 space-y-2">
          <h2 className="mb-3 text-title font-semibold">{t(`support.category.${id}`)}</h2>
          {entries.map(({ key, title, body }) => (
            <Expandable key={key} surface label={title}>
              <p className="px-3 pb-2 leading-relaxed">{body}</p>
              {related[key] && (
                <Link to={TOPICS[related[key]]} className="tap-44 px-3 font-medium text-primary underline">
                  {t(`support.${related[key]}`)}
                </Link>
              )}
            </Expandable>
          ))}
        </section>
      ))}
      <section className="mt-8 rounded-2xl bg-secondary p-5">
        <h2 className="text-title font-semibold">{t("support.still")}</h2>
        <p>{t("support.team")}</p>
        <Link className="tap-44 font-semibold text-primary underline" to={TOPICS.contact}>
          {t("support.contact")}
        </Link>
      </section>
    </ReadingPage>
  );
}
export default function Help() {
  const { t } = useTranslation();
  const { pathname, hash, search, state } = useLocation();
  if (pathname.replace(/\/$/, "") === "/settings/help") return <Navigate replace state={state} to={TOPICS.faq+search+hash} />;
  const topic = topicAt(pathname);
  if (topic === "faq" && ["#contact", "#about", "#how"].includes(hash))
    return <Navigate replace state={state} to={TOPICS[hash.slice(1) as Topic] + search} />;
  if (topic === "contact" || topic === "about" || topic === "how" || topic === "services")
    return (
      <ReadingPage title={t(`support.${topic === "contact" ? "contactTitle" : topic}`)}>
        <div className="mt-6">
          <SupportContent topic={topic} />
        </div>
      </ReadingPage>
    );
  return <FAQ />;
}
