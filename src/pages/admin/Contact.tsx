import { useContext } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { Reference } from "@/data/office";
import { KnownAccounts, Panel } from "./desk";

export default function Contact({ id, context, inspect = false }: { id?: string | null; context: Reference; inspect?: boolean }) {
  const { t } = useTranslation();
  const show = useContext(Panel);
  const accounts = useContext(KnownAccounts);
  if (!id || !accounts.has(id)) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {inspect && (
        <Button size="sm" variant="ghost" onClick={() => show({ id, context, write: false })}>
          {t("ops.inspect")}
        </Button>
      )}
      <Button size="sm" variant="outline" onClick={() => show({ id, context, write: true })}>
        {t("ops.message")}
      </Button>
    </span>
  );
}
