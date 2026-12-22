import { PawOutline } from "@/components/icons/ethala-icons";
import { AnimalCarePanel } from "./AnimalCarePanel";
import AnimalCreation from "./AnimalCreation";
import { PetEditScreen } from "@/pages/owner/PetEdit";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { bookingOrigin } from "@/data/booking-animal";
import { requestPath } from "@/data/request-draft";
import { CalendarDays, Dna, Megaphone, Plus, Search, X } from "lucide-react";
import { useSitterLoop } from "@/components/explore/use-sitter-loop";
import { AnimalPortrait } from "@/components/illustrations/animals";
import { ageText, categoryText } from "@/components/request/pet-facts";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { answeredCount, kindLabel, needsAnswered, type Pet } from "@/data/pets";
import { useCardHover } from "@/hooks/use-card-hover";
import { useAppLocale } from "@/hooks/use-locale";
import { useIsWide } from "@/hooks/use-mobile";
import { useDemo } from "@/state/demo/context";
import "@/components/explore/explore-row.css";
import "./animal-stack.css";

function careStart(pet: Pet, intent: "search" | "publish") {
  const panel = needsAnswered(pet) ? "location" : "needs";
  return "/?" + new URLSearchParams({ pet: pet.id, intent, animal: pet.id, panel });
}

function Portrait({ pet, className }: { pet: Pet; className: string }) {
  return pet.photoUrl ? (
    <img src={pet.photoUrl} alt="" className={className} />
  ) : (
    <AnimalPortrait species={pet.species} className={className} sizes="168px" />
  );
}

function useAnimalInfo(pet: Pet) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const { answered, total } = answeredCount(pet);
  return {
    subtitle: [categoryText(pet, t), kindLabel(pet, locale)].filter(Boolean).join(" · "),
    description: pet.notes.trim() || (pet.needsStatus === "nothing" ? t("needFlow.needs.nothing") : t("home.animals.noDescription")),
    progress: t("pets.answered", { answered, total }),
    fraction: answered / total,
  };
}

function AnimalCard({ pet, expanded, toggle }: { pet: Pet; expanded: boolean; toggle: () => void }) {
  const { t } = useTranslation();
  const { subtitle, description, progress, fraction } = useAnimalInfo(pet);
  const [hot, setHot] = useState(false);
  const hover = useCardHover(() => setHot(false));

  return (
    <li data-row-id={pet.id} className="sitter-result card-tilt cursor-pointer"
      data-hot={hot ? "" : undefined}
      onPointerEnter={event => event.pointerType === "mouse" && setHot(true)}
      onFocus={() => setHot(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setHot(false); }}
      {...hover}
      onClick={event => { if (!(event.target as Element).closest("a,button")) toggle(); }}>
      <article className="sitter-sheet animal-card card-face" data-selected={expanded || undefined}>
        <span className="card-shine" aria-hidden="true"><span><i /></span></span>
        <div className="sitter-identity">
          <Portrait pet={pet} className="sitter-portrait" />
          <div className="min-w-0">
            <h2 className="text-[1.375rem] font-bold leading-tight tracking-tight">
              <button type="button" aria-expanded={expanded} onClick={toggle}
                className="-my-2 min-h-11 max-w-full rounded-md text-start focus-visible:outline-ring">
                <bdi className="line-clamp-2">{pet.name}</bdi>
              </button>
            </h2>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <PawOutline className="size-4 shrink-0" aria-hidden="true" /><bdi className="line-clamp-3">{subtitle}</bdi>
            </p>
          </div>
        </div>
        <div className="sitter-details min-w-0">
          <p dir="auto" className="line-clamp-3 text-[15px] leading-[1.5] text-black">{description}</p>
          <div className="sitter-actions">
            <span className="flex items-center gap-1.5 text-sm">
              <svg viewBox="0 0 20 20" className="size-4 shrink-0 -rotate-90 text-primary" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                <circle cx="10" cy="10" r="8" opacity=".16" />
                <circle cx="10" cy="10" r="8" pathLength="1" strokeDasharray={`${fraction} 1`} />
              </svg>
              {progress}
            </span>
            <Button type="button" onClick={toggle} aria-expanded={expanded} className="grid text-sm">
              <span className="col-start-1 row-start-1" style={{ visibility: expanded ? "hidden" : "visible" }}>{t("home.animals.viewProfile")}</span>
              <span className="col-start-1 row-start-1" style={{ visibility: expanded ? "visible" : "hidden" }}>{t("home.animals.closeProfile")}</span>
              <span className="sr-only"> — {pet.name}</span>
            </Button>
          </div>
        </div>
        <div className="sitter-prices">
          <span className="sitter-rate bg-white"><Dna className="size-5 shrink-0 text-primary" aria-hidden="true" />
            {pet.sex === "unknown" ? t("home.animals.unknownSex") : t(`pets.sex.${pet.sex}`)}
          </span>
          <span className="sitter-rate"><CalendarDays className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <bdi className="line-clamp-3">{ageText(pet, t) ?? t("age.unknownShort")}</bdi>
          </span>
        </div>
        <div className="animal-care border-t border-border pt-3">
          <Button asChild className="px-2 text-sm">
            <Link preventScrollReset to={careStart(pet, "search")}><Search aria-hidden="true" />{t("home.animals.find")}</Link>
          </Button>
          <Button asChild variant="surface" className="px-2 text-sm">
            <Link preventScrollReset to={careStart(pet, "publish")}><Megaphone aria-hidden="true" />{t("home.animals.publish")}</Link>
          </Button>
        </div>
      </article>
    </li>
  );
}

function AnimalProfile({ pet, onRemoved }: { pet: Pet; onRemoved: () => void }) {
  const { subtitle, progress, fraction } = useAnimalInfo(pet);
  return (
    <div className="animate-fade-in space-y-4 [overflow-wrap:anywhere]">
      <div className="flex items-center gap-5 pe-9">
        <Portrait pet={pet} className="aspect-square w-1/3 max-w-28 shrink-0 rounded-[16%] object-cover" />
        <div className="min-w-0">
          <h2 className="text-2xl font-bold"><bdi>{pet.name}</bdi></h2>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          <p className="mt-4 text-sm font-medium text-primary">{progress}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
            <div className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out" style={{ width: (100 * fraction) + "%" }} />
          </div>
        </div>
      </div>
      <PetEditScreen id={pet.id} onProfileRemoved={onRemoved} />
    </div>
  );
}

/**
 * A removed animal is gone from the store before the columns can animate, so
 * the screen would empty in one frame. Copy what is on screen into a ghost
 * layer just before React redraws, and let that copy leave on its own.
 */
function freeze(source: HTMLElement | null, ghost: HTMLElement | null, done?: () => void) {
  if (!source || !ghost) return done?.();
  const scroll = source.scrollTop;
  const copies = Array.from(source.children)
    .filter(child => child !== ghost && child.tagName !== "BUTTON")
    .map(child => child.cloneNode(true));
  ghost.style.padding = getComputedStyle(source).padding;
  ghost.style.top = "";
  ghost.replaceChildren(...copies);
  ghost.inert = true;
  ghost.dataset.leaving = "";
  // After React's redraw the container may have scrolled back to the top.
  requestAnimationFrame(() => { ghost.style.top = source.scrollTop - scroll + "px"; });
  const end = (event: AnimationEvent) => {
    if (event.target !== ghost) return;
    ghost.removeEventListener("animationend", end);
    ghost.replaceChildren();
    delete ghost.dataset.leaving;
    done?.();
  };
  ghost.addEventListener("animationend", end);
}

export default function AnimalStack({ pets, children }: { pets: Pet[]; children?: React.ReactNode }) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const { state } = useDemo();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const origin = bookingOrigin(location);
  const navigate = useNavigate();
  const selected = pets.find(pet => pet.id === params.get("animal"));
  const creating = params.get("panel") === "add";
  const open = creating || !!selected;
  const profileOpen = !params.has("panel");
  // Keep the outgoing content mounted while the split runs backwards.
  const [last, setLast] = useState<URLSearchParams | null>(null);
  const query = open ? params : last;
  const detail = selected ?? pets.find(pet => pet.id === query?.get("animal"));
  const panel = useRef<HTMLElement>(null);
  const master = useRef<HTMLDivElement>(null);
  const view = query?.get("panel");
  const intent = query?.get("intent");
  useLayoutEffect(() => {
    if (master.current) master.current.inert = creating;
    if (panel.current) panel.current.inert = !open;
    if (open) setLast(params);
    else if (state.preferences.reduceMotion || matchMedia("(prefers-reduced-motion: reduce)").matches) setLast(null);
  }, [params, open, creating, state.preferences.reduceMotion]);
  useLayoutEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [detail?.id, view, intent]);
  const wasEmpty = useRef(!pets.length);
  const bar = useRef<HTMLDivElement>(null);
  const ids = useMemo(() => new Set(pets.map(pet => pet.id)), [pets]);
  const { list, align } = useSitterLoop(ids, bar, true, state.preferences.reduceMotion, selected?.id);
  useLayoutEffect(() => {
    if (wasEmpty.current && pets.length && list.current) list.current.dataset.entering = "";
    wasEmpty.current = !pets.length;
    if (!selected) return;
    const row = Array.from(list.current?.children ?? []).find(el => (el as HTMLElement).dataset.rowId === selected.id);
    if (row instanceof HTMLElement && !row.hasAttribute("data-current")) align(row);
  }, [selected, list, align, pets.length]);

  // The stage fills the window below it, like the card loop's own list.
  const emptyStage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = emptyStage.current;
    if (!node) return;
    const fit = () => {
      const space = innerHeight - node.getBoundingClientRect().top - scrollY - 12;
      const card = node.firstElementChild?.firstElementChild as HTMLElement | null;
      node.style.height = Math.ceil(Math.max((card?.offsetHeight ?? 0) * .8 + 16, space)) + "px";
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [pets.length]);

  function select(id?: string) {
    setParams(id ? { animal: id } : {}, { replace: true, preventScrollReset: true });
  }
  const close = () => {
    if (origin) {
      if (location.state?.legacyRequest) return navigate(requestPath(origin.sitterId, origin.search), { replace: true });
      return navigate(-1);
    }
    select();
    const target = creating || !pets.length ? "a[href*='panel=add']" : "[data-current] h2 button";
    requestAnimationFrame(() => master.current?.querySelector<HTMLElement>(target)?.focus({ preventScroll: true }));
  };

  const workspace = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const masterGhost = useRef<HTMLDivElement>(null);
  const panelGhost = useRef<HTMLDivElement>(null);
  /* Both columns leave together: the card fades back as the profile folds
     away, then what remains (the other animals, or the invitation to add
     one) settles in. */
  const removed = () => {
    const lastOne = pets.length <= 1;
    const reduce = state.preferences.reduceMotion || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce && workspace.current) {
      const root = workspace.current;
      root.dataset.swap = "";
      freeze(master.current, masterGhost.current, () => { delete root.dataset.swap; });
      freeze(wide ? panel.current : sheet.current, panelGhost.current);
    }
    select();
    requestAnimationFrame(() => master.current
      ?.querySelector<HTMLElement>(lastOne ? "a[href*='panel=add']" : "[data-current] h2 button")
      ?.focus({ preventScroll: true }));
  };

  const askToExit = useRef<(() => void) | null>(null);
  const requestClose = () => creating && askToExit.current ? askToExit.current() : close();
  const content = view === "add" ? <AnimalCreation closing={!creating} close={close} created={origin ? close : select}
    origin={origin} exitRef={askToExit} />
    : detail && query && view ? <AnimalCarePanel key={detail.id + intent} pet={detail} query={query} profile={() => select(detail.id)} />
    : detail ? <AnimalProfile key={detail.id} pet={detail} onRemoved={removed} /> : null;
  const title = view === "add" ? t("home.animals.add") : detail?.name;
  const closeLabel = view ? t("common.cancel") : t("home.animals.closeProfile");
  return (
    <div ref={workspace} className="animal-workspace lg:grid lg:grid-cols-12 lg:gap-x-8" data-open={open ? "" : undefined}
      data-creating={creating ? "" : undefined}
      onKeyDown={event => { if (wide && open && !event.defaultPrevented && event.key === "Escape") requestClose(); }}>
      <div ref={master} className="animal-master relative lg:col-span-5">
        {!pets.length ? <>
          {/* The empty state sits exactly where an animal card would: same
              toolbar row above, same stage height, same centre and scale. */}
          <div className="animal-toolbar" aria-hidden="true"><span className="block min-h-11" /></div>
          <div ref={emptyStage} className="sitter-list">
            <div className="sitter-result" style={{ transform: "translate3d(0, -50%, 0) scale(.8)" }}>
              <div className="sitter-sheet animal-card animal-empty">{children}</div>
            </div>
          </div>
        </> : <>
          <div ref={bar} className="animal-toolbar">
            <Button asChild variant="surface" className="px-4 text-sm">
              <Link to="/?panel=add" preventScrollReset><Plus aria-hidden="true" />{t("home.animals.add")}</Link>
            </Button>
          </div>
          <ul role="list" tabIndex={0} ref={list} aria-label={t("home.views.animals")} className="sitter-list">
            {pets.map(pet => <AnimalCard key={pet.id} pet={pet} expanded={profileOpen && pet === selected}
              toggle={() => select(profileOpen && pet === selected ? undefined : pet.id)} />)}
          </ul>
          <span className="sr-only" aria-live="polite" aria-atomic="true" />
        </>}
        <div ref={masterGhost} className="animal-ghost" aria-hidden="true" />
      </div>
      {wide ? (
        <aside ref={panel} data-animal-profile="" aria-label={title} aria-hidden={!open}
          onTransitionEnd={event => { if (!open && event.target === event.currentTarget) setLast(null); }}
          className="animal-detail relative col-span-7 mt-2 overflow-y-auto overscroll-contain rounded-3xl bg-card px-8 pt-8">
          <Button type="button" variant="ghost" size="icon" aria-label={closeLabel}
            className="absolute end-4 top-4 z-30" onClick={requestClose}><X aria-hidden="true" /></Button>
          {content}
          <div ref={panelGhost} className="animal-ghost" aria-hidden="true" />
        </aside>
      ) : (
        <Sheet open={open} onOpenChange={open => { if (!open) requestClose(); }}>
          <SheetContent ref={sheet} side="bottom" data-animal-profile="" aria-describedby={undefined}
            data-flow={view ? "" : undefined} closeLabel={closeLabel} className="max-h-[90dvh] overflow-y-auto bg-card pb-0"
            onCloseAutoFocus={event => { event.preventDefault(); list.current?.focus({ preventScroll: true }); }}>
            <SheetTitle className="sr-only">{title}</SheetTitle>
            {content}
            <div ref={panelGhost} className="animal-ghost" aria-hidden="true" />
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
