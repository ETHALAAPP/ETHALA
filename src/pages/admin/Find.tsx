import { useState, useContext } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import SearchField from "@/components/shared/SearchField";
import PersonPortrait from "@/components/shared/PersonPortrait";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useDemo } from "@/state/demo/context";
import { foldText } from "@/data/conversations";
import { directory } from "@/data/directory";
import { wilayaName } from "@/data/algeria";
import { useAppLocale } from "@/hooks/use-locale";
import { useCommands } from "./shortcut-context";
import { Panel } from "./desk";
import { rowsOf } from "./admin-rows";

export default function Find() {
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();
  useCommands({ global: () => setOpen(true) });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent aria-describedby={undefined} className="max-h-[85dvh] overflow-y-auto text-start">
        <DialogTitle>{t("keys.global")}</DialogTitle>
        {open && <Results close={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
function Results({ close }: { close: () => void }) {
  const [term, search] = useState("");
  const { state } = useDemo();
  const { t } = useTranslation();
  const lang = useAppLocale();
  const panel = useContext(Panel);
  const query = foldText(term.trim());
  const matches = (...strings: string[]) => query && foldText(strings.join(" ")).includes(query);
  const people = [...directory(state).values()].filter((r) => matches(r.name, r.id, wilayaName(r.wilaya, lang)));
  const apps = rowsOf(state).filter((r) => matches(r.name, r.profile?.publicName, r.app.id, wilayaName(r.wilaya, lang)));
  const item = "flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-start hover:bg-secondary";
  return (
    <>
      <SearchField value={term} onChange={search} label={t("desk.find")} />
      {query && !apps.length && !people.length && <p role="status">{t("support.empty")}</p>}
      {apps.length > 0 && <h3 className="font-semibold">{t("admin.nav.applications")}</h3>}
      {apps.map((r) => (
        <Link key={r.app.id} to={"/admin/applications/" + r.app.id} state={{ list: "" }} onClick={close} className={item}>
          <PersonPortrait lazy className="size-9 shrink-0" name={r.name} photoUrl={r.profile?.photoUrl} />
          <bdi>{r.name}</bdi>
          <span className="ms-auto text-sm">{wilayaName(r.wilaya, lang)}</span>
        </Link>
      ))}
      {people.length > 0 && <h3 className="font-semibold">{t("admin.nav.users")}</h3>}
      {people.map((r) => (
        <button
          className={item}
          key={r.id}
          onClick={() => {
            close();
            requestAnimationFrame(() => panel({ id: r.id, write: false, context: { kind: "account", id: r.id } }));
          }}
        >
          <PersonPortrait lazy className="size-9 shrink-0" name={r.name} />
          <bdi>{r.name}</bdi>
          <span className="ms-auto text-sm">{wilayaName(r.wilaya, lang)}</span>
        </button>
      ))}
    </>
  );
}
