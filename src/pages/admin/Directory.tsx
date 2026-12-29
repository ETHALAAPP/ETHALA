import PersonPortrait from "@/components/shared/PersonPortrait";
import { formatDate, toISODate } from "@/utils/dates";
import { serviceLabel } from "@/data/rates";
import { useRef, useLayoutEffect, useContext, useMemo, useState } from "react";
import { careIndex } from "@/data/repository";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import SearchField from "@/components/shared/SearchField";
import OfficeThread from "@/components/messages/OfficeThread";
import { vaccinationSummary } from "@/components/health/vaccination-text";
import { categoryText, petFacts, needsText } from "@/components/request/pet-facts";
import { directory, reviewIndex, type AccountRow } from "@/data/directory";
import { localId, unread } from "@/data/office";
import { wilayaName } from "@/data/algeria";
import { foldText } from "@/data/conversations";
import { useDemo } from "@/state/demo/context";
import { useAdminSession } from "@/data/admin-session";
import { useAppLocale } from "@/hooks/use-locale";
import { useIsWide } from "@/hooks/use-mobile";
import { rowsOf } from "./admin-rows";
import { SitterRow } from "./AdminPages";
import { Pager } from "./ListControls";
import { KnownAccounts, Panel, useDeskState, type PanelState } from "./desk";
import Contact from "./Contact";

function useRows() {
  const { state } = useDemo();
  return useMemo(() => directory(state), [state]);
}

export function InspectorHost({ children }: { children: React.ReactNode }) {
  const [panel, show] = useState<PanelState | null>(null);
  const previous = useRef<PanelState | null>(null);
  const origin = useRef<HTMLElement | null>(null);
  const open = (next: PanelState) => {
    if (!panel) origin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    previous.current = next.write ? panel : null;
    show(next);
  };
  const { pathname } = useLocation();
  useLayoutEffect(() => show(null), [pathname]);
  const rows = useRows();
  const row = panel && rows.get(panel.id);
  const accounts = useMemo(() => new Set(rows.keys()), [rows]);
  const admin = useAdminSession();
  const { t, i18n } = useTranslation();
  return (
    <KnownAccounts.Provider value={accounts}>
      <Panel.Provider value={open}>
        {children}
        <Sheet
          open={!!row}
          onOpenChange={(v) => {
            if (!v) show(null);
          }}
        >
          {row && panel && admin && (
            <SheetContent
              side={i18n.dir() === "rtl" ? "left" : "right"}
              aria-describedby={undefined}
              closeLabel={t("ops.close")}
              onCloseAutoFocus={(event) => {
                if (origin.current?.isConnected) {
                  event.preventDefault();
                  origin.current.focus({ preventScroll: true });
                }
              }}
              className="flex w-full flex-col overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] sm:max-w-xl"
            >
              <SheetTitle className="pe-12">
                <bdi>{row.name}</bdi>
              </SheetTitle>
              {panel.write ? (
                <OfficeThread
                  key={panel.id}
                  accountId={panel.id}
                  adminId={admin.id}
                  name={row.name}
                  reference={panel.context}
                  back={() => show(previous.current)}
                />
              ) : (
                <Inspector key={panel.id} row={row} panel={panel} />
              )}
            </SheetContent>
          )}
        </Sheet>
      </Panel.Provider>
    </KnownAccounts.Provider>
  );
}

function Inspector({ row, panel }: { row: AccountRow; panel: PanelState }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const [section, choose] = useDeskState("inspect:" + row.id, "identity");
  const own = row.id === localId(state.account);
  const sections = ["identity", "animals", "sitter", "care", "reviews", "reports", "mail"];
  const profile = section === "sitter" && rowsOf(state).find((r) => r.app.id === row.appId);
  const reviews = section === "reviews" ? reviewIndex(state).filter((r) => r.authorId === row.id || r.sitterAccountId === row.id) : [];
  const reports =
    section === "reports" ? Object.values(state.reviewModeration).flatMap((m) => m.reports.filter((r) => r.reporterId === row.id)) : [];
  const care = section === "care" ? careIndex(state).filter((r) => r.ownerId === row.id || r.sitterId === row.sitterId) : [];
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <bdi>{row.id}</bdi>
        <Contact id={row.id} context={panel.context} />
      </div>
      <div className="flex flex-wrap gap-1">
        {sections.map((k) => (
          <Button key={k} variant={k === section ? "default" : "ghost"} size="sm" aria-pressed={section === k} onClick={() => choose(k)}>
            {t(`ops.${k}`)}
          </Button>
        ))}
      </div>
      <div className="space-y-4 text-sm [overflow-wrap:anywhere]">
        {section === "identity" && (
          <>
            <p>
              {row.name} · {wilayaName(row.wilaya, lng) ?? "—"}
            </p>
            <p>
              {row.owner && t("ops.owner")} {row.sitterId && t("ops.sitter")}
            </p>
          </>
        )}
        {section === "animals" &&
          (own && state.pets.length ? state.pets.map((pet) => <Animal key={pet.id} petId={pet.id} />) : t("ops.none"))}
        {section === "sitter" &&
          (profile ? (
            <>
              <Link className="font-semibold text-primary underline" to={"/admin/applications/" + profile.app.id}>
                {t("admin.applications.open")}
              </Link>
              {profile.app.status === "approved" ? (
                <ul>
                  <SitterRow row={profile} lng={lng} />
                </ul>
              ) : (
                <p>{t(`admission.status.${profile.app.status}`)}</p>
              )}
              <Contact id={row.id} context={{ kind: "profile", id: profile.app.sitterId }} />
            </>
          ) : row.status ? (
            t(`admission.status.${row.status}`)
          ) : (
            t("ops.none")
          ))}
        {section === "care" &&
          (care.length
            ? care.map((r) => (
                <p key={r.id}>
                  <bdi>{r.id}</bdi> · {t(serviceLabel(r.careType))} · <bdi>{r.animalName}</bdi>
                </p>
              ))
            : t("ops.none"))}
        {section === "reviews" &&
          (reviews.length
            ? reviews.map((r) => (
                <p key={r.id}>
                  <bdi>{r.id}</bdi> · {r.rating}/5 · <bdi>{r.body}</bdi>
                </p>
              ))
            : t("ops.none"))}
        {section === "reports" &&
          (reports.length
            ? reports.map((r) => (
                <p key={r.id}>
                  <bdi>{r.id}</bdi> · {r.at} · <bdi>{r.reason}</bdi>
                </p>
              ))
            : t("ops.none"))}
        {section === "mail" && (
          <>
            <p dir="auto">{state.office[row.id]?.messages.at(-1)?.text ?? t("ops.none")}</p>
            <Contact id={row.id} context={panel.context} />
          </>
        )}
      </div>
    </>
  );
}

function Animal({ petId }: { petId: string }) {
  const { state } = useDemo();
  const { t } = useTranslation();
  const lng = useAppLocale();
  const names = useRows();
  const pet = state.pets.find((p) => p.id === petId);
  const owner = localId(state.account);
  if (!pet || !owner) return null;
  return (
    <section className="space-y-2 rounded-xl bg-secondary p-4 text-sm">
      <h3 className="font-semibold">
        <bdi>{pet.name}</bdi> · {categoryText(pet, t)}
      </h3>
      <p>
        {t("ops.owner")} · <bdi>{names.get(owner)?.name ?? t("ops.unknown")}</bdi> · <bdi>{pet.id}</bdi>
      </p>
      <Contact id={owner} inspect context={{ kind: "animal", id: pet.id }} />
      {petFacts(pet, t, lng).map((f) => (
        <p key={f.key}>
          {f.label} · <bdi>{f.value}</bdi>
        </p>
      ))}
      <p>{needsText(pet, t)}</p>
      <p>{vaccinationSummary(pet, t)}</p>
      <p className="text-muted-foreground">{t("ops.privateCare")}</p>
    </section>
  );
}

export default function Directory() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const rows = useRows();
  const { state } = useDemo();
  const [filter, change] = useDeskState("directory", { view: "users", q: "", wilaya: "", sort: 1, desc: false, page: 0, selected: "" });
  const set = (patch: Partial<typeof filter>) => change({ ...filter, page: 0, selected: "", ...patch });
  const animals = filter.view === "animals";
  const local = localId(state.account);
  const list = [...rows.values()].filter((r) => !filter.wilaya || r.wilaya === filter.wilaya);
  const table = animals
    ? state.pets.flatMap((p) =>
        local && list.some((r) => r.id === local) ? [[p.id, p.name, categoryText(p, t), rows.get(local)?.name ?? t("ops.unknown")]] : [],
      )
    : list
        .filter((r) => filter.view === "users" || (filter.view === "owners" ? r.owner : r.sitterId))
        .map((r) => [
          r.id,
          r.name,
          [r.owner && t("ops.owner"), r.sitterId && t("ops.sitter")].filter(Boolean).join(" · "),
          wilayaName(r.wilaya, lng) ?? "—",
          r.status
            ? [
                t(`admission.status.${r.status}`),
                t(r.activated ? "ops.active" : "ops.inactive"),
                t(r.visible ? "ops.visible" : "ops.hidden"),
              ].join(" · ")
            : "—",
        ]);
  const matches = table
    .filter((r) => foldText(r.slice(0, 2).join(" ")).includes(foldText(filter.q)))
    .sort((a, b) => (filter.desc ? -1 : 1) * a[filter.sort].localeCompare(b[filter.sort], lng));
  const page = Math.max(0, Math.min(filter.page, Math.ceil(matches.length / 50) - 1));
  const columns = animals ? ["id", "name", "species", "owner"] : ["id", "name", "roles", "wilaya", "status"];
  return (
    <>
      <h1 className="text-h1 font-semibold">{t("admin.nav.users")}</h1>
      <div className="mt-5 flex flex-wrap gap-2">
        {["users", "owners", "sitters", "animals"].map((k) => (
          <Button
            key={k}
            variant={filter.view === k ? "default" : "outline"}
            aria-pressed={filter.view === k}
            onClick={() => set({ view: k, sort: 1, desc: false })}
          >
            {t(`ops.${k}`)}
          </Button>
        ))}
      </div>
      <div className="my-4 grid gap-2 sm:grid-cols-2">
        <SearchField label={t("ops.search")} value={filter.q} onChange={(q) => set({ q })} />
        <select
          aria-label={t("ops.wilaya")}
          className="min-h-11 rounded-xl bg-card px-3"
          value={filter.wilaya}
          onChange={(e) => set({ wilaya: e.target.value })}
        >
          <option value="">{t("admin.applications.allWilayas")}</option>
          {[...new Set([...rows.values()].map((r) => r.wilaya))].map(
            (id) =>
              id && (
                <option key={id} value={id}>
                  {wilayaName(id, lng)}
                </option>
              ),
          )}
        </select>
      </div>
      <div className="overflow-auto rounded-2xl bg-card shadow-card">
        <table className="w-full text-start text-sm max-md:block">
          <thead className="max-md:block">
            <tr className="max-md:flex max-md:flex-wrap">
              {columns.map(
                (key, i) =>
                  i > 0 && (
                    <th
                      key={key}
                      className="px-3 text-start"
                      aria-sort={filter.sort === i ? (filter.desc ? "descending" : "ascending") : undefined}
                    >
                      <button className="min-h-11" onClick={() => set({ sort: i, desc: i === filter.sort && !filter.desc })}>
                        {t(`ops.${key}`)} {filter.sort === i && (filter.desc ? "↓" : "↑")}
                      </button>
                    </th>
                  ),
              )}
            </tr>
          </thead>
          <tbody className="max-md:block">
            {matches.slice(page * 50, page * 50 + 50).map((r) => (
              <tr
                key={r[0]}
                data-selected={filter.selected === r[0] || undefined}
                className="data-[selected=true]:bg-primary-soft border-t border-border hover:bg-secondary max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 max-md:px-3 max-md:py-2"
              >
                {r.map(
                  (cell, i) =>
                    i > 0 && (
                      <td key={i} className="max-w-56 px-3 py-2 [overflow-wrap:anywhere] max-md:max-w-full max-md:p-0 max-md:last:w-full">
                        {i === 1 ? (
                          <span className="flex items-center gap-2">
                            {!animals && (
                              <PersonPortrait
                                name={cell}
                                lazy
                                photoUrl={r[0] === local ? state.account?.photoUrl : undefined}
                                className="size-9 shrink-0"
                              />
                            )}
                            <SelectAccount
                              name={cell}
                              id={r[0]}
                              animal={animals}
                              choose={() => {
                                const selected = animals && filter.selected === r[0] ? "" : r[0];
                                set({ selected, page });
                                if (animals && selected) requestAnimationFrame(() => document.getElementById("selected-animal")?.focus());
                              }}
                            />
                          </span>
                        ) : (
                          <bdi>{cell}</bdi>
                        )}
                      </td>
                    ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!matches.length && <p className="p-4">{t("ops.none")}</p>}
      </div>
      {animals && filter.selected && (
        <div id="selected-animal" tabIndex={-1} className="mt-4">
          <Animal petId={filter.selected} />
        </div>
      )}
      <Pager size={50} total={matches.length} page={page} change={(page) => set({ page })} />
    </>
  );
}

function SelectAccount({ id, name, animal, choose }: { id: string; name: string; animal: boolean; choose: () => void }) {
  const show = useContext(Panel);
  return (
    <button
      className="min-h-11 text-start font-semibold text-primary underline"
      onClick={() => {
        choose();
        if (!animal) show({ id, context: { kind: "account", id }, write: false });
      }}
    >
      <bdi>{name}</bdi>
    </button>
  );
}

export function AdminMessages() {
  const lng = useAppLocale();
  const { t } = useTranslation();
  const rows = useRows();
  const { state } = useDemo();
  const admin = useAdminSession();
  const [page, go] = useDeskState("mail:page", 0);
  const [selected, select] = useDeskState("mail:selected", "");
  const [q, search] = useDeskState("mail:q", "");
  const [only, filter] = useDeskState("mail:unread", false);
  const wide = useIsWide();
  const row = rows.get(selected);
  if (!admin) return null;
  const list = [...rows.values()]
    .filter((r) => {
      const thread = state.office[r.id];
      return (
        (!only || unread(thread, admin.id)) &&
        (foldText(r.id + " " + r.name).includes(foldText(q)) || thread?.messages.some((m) => foldText(m.text).includes(foldText(q))))
      );
    })
    .sort((a, b) =>
      (state.office[b.id]?.messages.at(-1)?.createdAt ?? "").localeCompare(state.office[a.id]?.messages.at(-1)?.createdAt ?? ""),
    );
  const start = Math.max(0, Math.min(page, Math.ceil(list.length / 50) - 1));
  return (
    <>
      <h1 className="mb-3 text-h1 font-semibold">{t("admin.nav.messages")}</h1>
      <div className="grid h-[calc(100dvh-14rem)] min-h-80 grid-cols-1 gap-4 lg:h-[calc(100dvh-9rem)] lg:grid-cols-[19rem_minmax(0,1fr)]">
        {(wide || !row) && (
          <div className="min-h-0 overflow-y-auto">
            <SearchField
              value={q}
              onChange={(v) => {
                search(v);
                go(0);
              }}
              label={t("ops.search")}
            />
            <Button
              variant={only ? "default" : "ghost"}
              className="my-2"
              aria-pressed={only}
              onClick={() => {
                go(0);
                filter(!only);
              }}
            >
              {t("ops.unread")}
            </Button>
            {list.slice(start * 50, start * 50 + 50).map((r) => {
              const thread = state.office[r.id],
                last = thread?.messages.at(-1),
                n = unread(thread, admin.id);
              return (
                <button
                  key={r.id}
                  className="block min-h-14 w-full rounded-xl p-3 text-start text-sm aria-pressed:bg-card hover:bg-secondary"
                  onClick={() => select(r.id)}
                  aria-pressed={r.id === selected}
                >
                  <span className="flex items-center gap-2">
                    <PersonPortrait name={r.name} lazy className="size-9 shrink-0" />
                    <strong className="truncate">
                      <bdi>{r.name}</bdi> {n || ""}
                    </strong>
                    {last && (
                      <time dateTime={last.createdAt} className="ms-auto shrink-0 text-xs">
                        {formatDate(toISODate(new Date(last.createdAt)), lng)}
                      </time>
                    )}
                  </span>
                  <bdi className="block truncate text-muted-foreground">
                    {last?.text || last?.attachments?.[0]?.name || t("desk.noMessage")}
                  </bdi>
                </button>
              );
            })}
            <Pager size={50} page={start} total={list.length} change={go} />
            {!list.length && <p>{t("ops.none")}</p>}
          </div>
        )}
        {row ? (
          <OfficeThread key={row.id} accountId={row.id} name={row.name} adminId={admin.id} back={() => select("")} />
        ) : (
          <p className="hidden place-self-center text-muted-foreground lg:block">{t("ops.pick")}</p>
        )}
      </div>
    </>
  );
}
