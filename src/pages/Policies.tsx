import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import ReadingPage from "@/components/shared/ReadingPage";
import SearchField from "@/components/shared/SearchField";
import Expandable from "@/components/shared/Expandable";
import { foldText } from "@/data/conversations";
import { EMAIL, HANDLE, INSTAGRAM, TOPICS, topicAt, type Topic } from "@/data/support";
import { LICENSES, type Attribution } from "@/data/app-info";
const link = "inline-flex min-h-11 items-center text-primary font-medium underline underline-offset-4";
const references: Record<"terms" | "privacy", Record<number, Topic>> = {
  terms: { 14: "privacy", 16: "legal", 17: "contact" },
  privacy: { 1: "contact", 14: "contact" },
};
function Articles({ kind }: { kind: "terms" | "privacy" }) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const [opened, setOpened] = useState<number[]>([]);
  const toggle = (n: number, open: boolean) => setOpened((ids) => (open ? [...ids, n] : ids.filter((i) => i !== n)));
  const rows = Array.from({ length: kind === "terms" ? 18 : 15 }, (_, i) => {
    const n = i + 1,
      key = `support.${kind}Body.${n}`;
    const title = n + ". " + t(`${key}.title`);
    const body = t(`${key}.body`, { email: EMAIL });
    const extra =
      kind === "privacy" && n === 5 ? ["sharePublic", "shareRequest", "shareCare", "shareAdmin"].map((k) => t(`support.${k}`)) : [];
    return { n, title, body, extra, ref: references[kind][n] };
  }).filter(({ title, body, extra }) => foldText([title, body, ...extra].join(" ")).includes(foldText(q.trim())));
  return (
    <div className="mt-5 space-y-3">
      <SearchField
        value={q}
        label={t("support.searchDoc")}
        onChange={(value) => {
          const next = new URLSearchParams(params);
          if (value) next.set("q", value);
          else next.delete("q");
          setParams(next, { replace: true, preventScrollReset: true });
        }}
      />
      {!rows.length ? (
        <p role="status">{t("support.empty")}</p>
      ) : (
        <>
          <select
            className="min-h-12 w-full rounded-xl border border-border bg-card px-3"
            value=""
            aria-label={t("support.jump")}
            onChange={(e) => {
              const n = Number(e.target.value);
              toggle(n, true);
              const section = document.getElementById(kind + n);
              section?.querySelector("button")?.focus({ preventScroll: true });
              section?.scrollIntoView({ block: "start" });
            }}
          >
            <option value="" disabled>
              {t("support.jump")}
            </option>
            {rows.map((r) => (
              <option key={r.n} value={r.n}>
                {r.title}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-x-6">
            <button className={link} onClick={() => setOpened(rows.map((r) => r.n))}>
              {t("support.expand")}
            </button>
            <button className={link} onClick={() => setOpened([])}>
              {t("support.collapse")}
            </button>
          </div>
          {rows.map(({ n, title, body, ref, extra }) => (
            <section key={n} id={kind + n} className="scroll-mt-24">
              <Expandable label={title} surface expanded={opened.includes(n)} onExpanded={(open) => toggle(n, open)}>
                <div className="px-3 pb-3 leading-relaxed">
                  <p className="whitespace-pre-line">{body}</p>
                  {!!extra.length && (
                    <ul className="mt-3 list-disc space-y-2 ps-5">
                      {extra.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  )}
                  {ref && (
                    <Link className={link} to={TOPICS[ref]}>
                      {t(`support.${ref}`)}
                    </Link>
                  )}
                </div>
              </Expandable>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
export function TermsOfUse() {
  const { t } = useTranslation();
  return (
    <ReadingPage title={t("support.terms")} intro={t("support.termsIntro")}>
      <p className="mt-4 font-semibold">{t("support.draft")}</p>
      <Articles kind="terms" />
    </ReadingPage>
  );
}
export function PrivacyPolicy() {
  const { t } = useTranslation();
  return (
    <ReadingPage title={t("support.privacy")} intro={t("support.privacyIntro")}>
      <aside className="mt-4 rounded-2xl bg-secondary p-4">{t("support.privacyLocal")}</aside>
      <p className="mt-4 font-medium">{t("support.planned")}</p>
      <Articles kind="privacy" />
    </ReadingPage>
  );
}
function Licence({ item }: { item: Attribution }) {
  const { t } = useTranslation();
  const [body, setBody] = useState<string | null>();
  const label = (
    <bdi>
      {item.name} · {item.licence}
    </bdi>
  );
  const load = () =>
    item
      .notice?.()
      .then((file) => setBody(file.default))
      .catch(() => setBody(null));
  return item.href ? (
    <a href={item.href} className={link}>
      {label}
    </a>
  ) : (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open && !body) void load();
      }}
    >
      <summary className="cursor-pointer py-3">{label}</summary>
      {body === null ? (
        <button className={link} onClick={load}>
          {t("support.retry")}
        </button>
      ) : (
        <pre dir="ltr" className="whitespace-pre-wrap break-words text-start text-sm" aria-busy={!body}>
          {body}
        </pre>
      )}
    </details>
  );
}
export function LegalInformation() {
  const { t } = useTranslation();
  return (
    <ReadingPage title={t("support.legal")}>
      <div className="mt-6 space-y-6 leading-relaxed">
        <section>
          <h2 className="text-title font-semibold">{t("support.platform")}</h2>
          <p>ETHALA · {t("support.country")}</p>
          <p>{t("support.activity")}</p>
        </section>
        <section>
          <h2 className="text-title font-semibold">{t("support.details")}</h2>
          <div className="flex flex-wrap gap-x-5">
            <a className={link} href={"mailto:" + EMAIL}>
              <bdi>{EMAIL}</bdi>
            </a>
            <a className={link} href={INSTAGRAM}>
              <bdi>{HANDLE}</bdi>
            </a>
          </div>
        </section>
        <section>
          <h2 className="text-title font-semibold">{t("support.rights")}</h2>
          <p>{t("support.rightsText")}</p>
        </section>
        <Expandable surface label={t("support.licences")}>
          <div className="space-y-5 px-3">
            <p>{t("support.licenceText")}</p>
            {["software", "type", "geo", "icons", "graphics"].map((group) => (
              <section key={group}>
                <h3 className="font-semibold">{t(`support.${group}`)}</h3>
                {LICENSES.filter((item) => item.group === group).map((item) => (
                  <Licence key={item.name} item={item} />
                ))}
                {group === "geo" && (
                  <p>
                    {t("support.map")} {t("support.tiles")}
                  </p>
                )}
                {group === "graphics" && <p>{t("support.art")}</p>}
              </section>
            ))}
          </div>
        </Expandable>
        <div className="flex flex-wrap gap-x-5">
          <Link className={link} to={TOPICS.terms}>
            {t("support.terms")}
          </Link>
          <Link className={link} to={TOPICS.privacy}>
            {t("support.privacy")}
          </Link>
        </div>
      </div>
    </ReadingPage>
  );
}
export default function Policies() {
  const { pathname, hash, search, state } = useLocation();
  const topic = topicAt(pathname);
  if (!topic)
    return (
      <Navigate
        replace
        state={state}
        to={(hash === "#privacy" ? TOPICS.privacy : hash === "#terms" ? TOPICS.terms : TOPICS.legal) + search}
      />
    );
  return topic === "terms" ? <TermsOfUse /> : topic === "privacy" ? <PrivacyPolicy /> : <LegalInformation />;
}
