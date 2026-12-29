import { useTranslation } from "react-i18next";
import { getDemoAdmin } from "@/data/admins";
import type { SitterApplication } from "@/data/admission";
import { useAdminSession } from "@/data/admin-session";
import { useDemo } from "@/state/demo/context";
import { useSave } from "@/hooks/use-save";
import { useAppLocale } from "@/hooks/use-locale";
import { formatFullDate, toISODate } from "@/utils/dates";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { useDeskState } from "./desk";

export function Assignee({ app }: { app: SitterApplication }) {
  const { t } = useTranslation();
  const admin = useAdminSession();
  const event = app.status === "inReview" && [...app.history].reverse().find((e) => e.action === "startReview");
  if (!event || event.actor.kind !== "admin") return null;
  const by = getDemoAdmin(event.actor.id);
  if (!by) return null;
  return (
    <span className="block text-sm text-muted-foreground">
      {t("desk.by", { name: by.name })}
      {admin?.id !== by.id && <span className="block font-medium text-foreground">{t("desk.concurrent")}</span>}
    </span>
  );
}
export function Waiting({ at }: { at: string }) {
  const { t } = useTranslation();
  const lang = useAppLocale();
  const day = toISODate(new Date(at));
  const days = Math.max(0, (Date.parse(toISODate(new Date())) - Date.parse(day)) / 86400000);
  const exact = formatFullDate(day, lang);
  return (
    <time dateTime={at} title={exact} className="block text-sm">
      {days === 0 ? t("desk.today") : days === 1 ? t("desk.yesterday") : t("desk.waiting", { n: days })}
      <span className="block text-xs text-muted-foreground">{exact}</span>
    </time>
  );
}
export function InternalNote({ id }: { id: string }) {
  const { t } = useTranslation();
  const admin = useAdminSession();
  const { state } = useDemo();
  const saved = state.caseNotes[id] ?? "";
  const [draft, edit] = useDeskState("case-note:" + id, saved);
  const save = useSave({ scope: "case-note:" + id, watch: (s) => s.caseNotes[id] ?? "" });
  const store = () => {
    if (admin && save.save({ type: "caseNote", applicationId: id, adminId: admin.id, text: draft })) edit(draft.trim());
  };
  return (
    <section className="rounded-2xl bg-card p-4 shadow-card">
      <label className="block font-medium">
        {t("desk.internal")}
        <Textarea className="mt-2" rows={3} maxLength={2000} dir="auto" value={draft} onChange={(e) => edit(e.target.value)} />
      </label>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">{t("desk.private")}</span>
        <Button type="button" variant="outline" disabled={saved === draft.trim()} onClick={store}>
          {t("desk.save")}
        </Button>
      </div>
      <SaveFeedback save={save} onRetry={store} />
    </section>
  );
}
