import StackLayers from "@/components/explore/StackLayers";
import { ProgressiveImage } from "@/components/shared/ProgressiveImage";
import { PREVIEW } from "@/assets/previews";
import { BirthdayCake, Magnifyingglass, Megaphone, Pawprint } from "@/components/icons/symbols";
import { AnimalCarePanel } from "./AnimalCarePanel";
import AnimalCreation from "./AnimalCreation";
import PetSheet from "./PetSheet";
import { memo, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { bookingOrigin, carePath, isAnimalVisit } from "@/data/booking-animal";
import { Dna, Plus } from "lucide-react";
import CardStack, { type CardStackHandle } from "@/components/explore/CardStack";
import { BEHIND, opticalTop, roomBelow } from "@/components/explore/use-sitter-loop";
import AnimalPicture from "@/components/illustrations/AnimalPicture";
import { ageText, categoryText } from "@/components/request/pet-facts";
import { Button } from "@/components/ui/button";
import SidePanel from "@/components/shared/SidePanel";
import { answeredCount, kindLabel, needsAnswered, type Pet } from "@/data/pets";
import { useCardHover } from "@/hooks/use-card-hover";
import { useEvent } from "@/hooks/use-event";
import { useAppLocale } from "@/hooks/use-locale";
import { useIsWide } from "@/hooks/use-mobile";
import { useSpatialGlide, type Pieces } from "@/hooks/use-spatial-glide";
import { cn } from "@/lib/utils";
import "@/components/explore/explore-row.css";
import "./animal-stack.css";
import petBed from "@/assets/illustrations/home/pet-bed.webp";
import petBowls from "@/assets/illustrations/home/pet-bowls.webp";
import { motionReduced } from "@/lib/motion";

const careStart = (pet: Pet, intent: "search" | "publish") =>
  carePath(pet.id, intent, needsAnswered(pet) ? "location" : "needs");

function useAnimalInfo(pet: Pet) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const { answered, total } = answeredCount(pet);
  return {
    subtitle: [categoryText(pet, t), kindLabel(pet, locale)].filter(Boolean).join(" · "),
    description: pet.notes.trim() || (pet.needsStatus === "nothing" ? t("needFlow.needs.nothing") : t("home.animals.noDescription")),
    fraction: answered / total,
  };
}

/** What changes a card's height: the words about the animal. */
const petWords = (pet: Pet) => pet.notes.trim().length + pet.name.length;

/** How many answers are given and, while some are missing, the way to give
    them: the sheet opens on the first one, then on the next. */
function Progress({ pet, className, children }: { pet: Pet; className?: string; children?: React.ReactNode }) {
  const { t } = useTranslation();
  const { answered, total } = answeredCount(pet);
  const words = t("pets.answered", { answered, total });
  if (answered === total) return <span className={className}>{children}{words}</span>;
  return (
    <Link replace preventScrollReset to={{ pathname: "/", search: new URLSearchParams({ animal: pet.id, fill: "1" }).toString() }}
      data-fill-sheet="" className={cn("-my-3 rounded-md !px-0 py-3 underline decoration-foreground/30 decoration-1 underline-offset-4 transition-colors duration-150 hover:decoration-current focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring", className)}>
      {children}{words}
      <span className="sr-only"> — {t("pets.fill.start", { name: pet.name })}</span>
    </Link>
  );
}

const AnimalCard = memo(function AnimalCard({ pet, expanded, onToggle }: { pet: Pet; expanded: boolean; onToggle: (id: string) => void }) {
  const { t } = useTranslation();
  const { subtitle, description, fraction } = useAnimalInfo(pet);
  const [hot, setHot] = useState(false);
  const hover = useCardHover(() => setHot(false));
  const toggle = () => onToggle(pet.id);

  return (
    <li {...BEHIND} data-row-id={pet.id} className="sitter-result card-tilt cursor-pointer"
      data-hot={hot ? "" : undefined}
      onPointerEnter={event => event.pointerType === "mouse" && setHot(true)}
      onFocus={() => setHot(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setHot(false); }}
      {...hover}
      onClick={event => { if (!(event.target as Element).closest("a,button")) toggle(); }}>
      <article className="sitter-sheet animal-card card-face" data-selected={expanded || undefined}>
        <span className="card-shine" aria-hidden="true"><span><i /></span></span>
        <div className="sitter-identity">
          <AnimalPicture species={pet.species} photoUrl={pet.photoUrl} className="sitter-portrait" sizes="168px" />
          <div className="min-w-0">
            <h2 className="text-title font-semibold">
              <button type="button" aria-expanded={expanded} onClick={toggle}
                className="-my-2 min-h-11 min-w-11 max-w-full rounded-md text-start focus-visible:outline-ring">
                <bdi className="line-clamp-2">{pet.name}</bdi>
              </button>
            </h2>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <Pawprint className="size-4 shrink-0" aria-hidden="true" /><bdi className="line-clamp-3">{subtitle}</bdi>
            </p>
          </div>
        </div>
        <div className="sitter-details min-w-0">
          <p dir="auto" className="line-clamp-3 text-[15px] leading-[1.5] text-foreground">{description}</p>
          <div className="sitter-actions">
            <Progress pet={pet} className="flex items-center gap-1.5 text-sm">
              <svg viewBox="0 0 20 20" className="size-4 shrink-0 -rotate-90 text-primary" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                <circle cx="10" cy="10" r="8" opacity=".16" />
                <circle cx="10" cy="10" r="8" pathLength="1" strokeDasharray={`${fraction} 1`} />
              </svg>
            </Progress>
            {/* One main action on a card: finding care. */}
            <Button type="button" variant="surface" onClick={toggle} aria-expanded={expanded} className="grid text-sm">
              <span className="col-start-1 row-start-1" style={{ visibility: expanded ? "hidden" : "visible" }}>{t("home.animals.viewProfile")}</span>
              <span className="col-start-1 row-start-1" style={{ visibility: expanded ? "visible" : "hidden" }}>{t("home.animals.closeProfile")}</span>
              <span className="sr-only"> — {pet.name}</span>
            </Button>
          </div>
        </div>
        <div className="sitter-prices">
          <span className="sitter-rate"><Dna className="size-5 shrink-0 text-primary" aria-hidden="true" />
            {pet.sex === "unknown" ? t("home.animals.unknownSex") : t(`pets.sex.${pet.sex}`)}
          </span>
          <span className="sitter-rate"><BirthdayCake className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <bdi className="line-clamp-3">{ageText(pet, t) ?? t("age.unknownShort")}</bdi>
          </span>
        </div>
        <div className="animal-care border-t border-border pt-3">
          <Button asChild className="px-2 text-sm">
            <Link preventScrollReset to={careStart(pet, "search")}><Magnifyingglass aria-hidden="true" />{t("home.animals.find")}</Link>
          </Button>
          <Button asChild variant="surface" className="px-2 text-sm">
            <Link preventScrollReset to={careStart(pet, "publish")}><Megaphone aria-hidden="true" />{t("home.animals.publish")}</Link>
          </Button>
        </div>
      </article>
      <StackLayers />
    </li>
  );
});

function AnimalProfile({ pet, onRemoved, back, filling, onFilled, swapped }: {
  pet: Pet; onRemoved: () => void; back?: () => void;
  /** It takes another's place in the open panel; otherwise it arrives with
      the panel, already there. */
  swapped: boolean;
  /** Giving the missing answers one after the other. */
  filling: boolean; onFilled: () => void;
}) {
  const { subtitle, fraction } = useAnimalInfo(pet);
  const [fades] = useState(swapped);
  return (
    <div className={cn("space-y-4 [overflow-wrap:anywhere]", fades && "animate-fade-in")}>
      <div className="flex items-center gap-5 pe-9">
        <AnimalPicture species={pet.species} photoUrl={pet.photoUrl} className="size-portrait-head max-w-[40%] shrink-0 rounded-[16%] object-cover" sizes="168px" />
        <div className="min-w-0">
          <h2 className="text-h1 font-semibold"><bdi>{pet.name}</bdi></h2>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          <p className="mt-4 text-sm font-medium text-primary"><Progress pet={pet} /></p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
            <div className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out" style={{ width: (100 * fraction) + "%" }} />
          </div>
        </div>
      </div>
      <PetSheet id={pet.id} onProfileRemoved={onRemoved} back={back} filling={filling} onFilled={onFilled} />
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

/** What the panel's opening lays out again in the stack's column. */
const PIECES: Pieces = { ".empty-state-art": "scale", ".empty-state-copy": "words", ".animal-add": "over" };

export default function AnimalStack({ pets, children }: { pets: Pet[]; children?: React.ReactNode }) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const origin = bookingOrigin(location);
  const visit = isAnimalVisit(location);
  const navigate = useNavigate();
  const selected = pets.find(pet => pet.id === params.get("animal"));
  const creating = params.get("panel") === "add";
  const open = creating || !!selected;
  const wasOpen = useRef(false);
  useLayoutEffect(() => { wasOpen.current = open; });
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
    else if (motionReduced()) setLast(null);
  }, [params, open, creating]);
  useLayoutEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [detail?.id, view, intent]);
  const wasEmpty = useRef(!pets.length);
  const bar = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const stack = useRef<CardStackHandle>(null);
  const front = useRef(selected?.id);
  useLayoutEffect(() => {
    if (wasEmpty.current && pets.length && list.current) list.current.dataset.entering = "";
    wasEmpty.current = !pets.length;
    const current = list.current?.querySelector<HTMLElement>("[data-current]");
    if (selected && current?.dataset.rowId !== selected.id) stack.current?.align(selected.id);
  }, [selected, pets.length]);

  // The stage fills the window below it, like the card loop's own list.
  const emptyStage = useRef<HTMLDivElement>(null);
  const emptyBar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = emptyStage.current;
    if (!node) return;
    const fit = () => {
      const card = node.firstElementChild?.firstElementChild as HTMLElement | null;
      const height = card?.offsetHeight ?? 0;
      const stage = Math.ceil(Math.max(height + 8, roomBelow(node)));
      node.style.height = stage + "px";
      node.style.setProperty("--loop-center", `${height / 2 + opticalTop(node, emptyBar.current, stage, height)}px`);
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [pets.length, open]);
  /* After the stage has its size: the pieces go to where they really stand. */
  useSpatialGlide(master, open, PIECES);

  /* Where the front card stands, for what sits beside the stack (the « + »,
     the bed and the bowls): the loop's own centre, copied onto the column
     whenever the loop sets it — nothing here moves a card. */
  useLayoutEffect(() => {
    const node = list.current;
    const column = master.current;
    if (!node || !column || !pets.length) return;
    const copy = () => {
      const center = parseFloat(node.style.getPropertyValue("--loop-center"));
      const card = (node.querySelector<HTMLElement>("[data-current]") ?? node.firstElementChild) as HTMLElement | null;
      if (!Number.isFinite(center)) return;
      column.style.setProperty("--stack-center", `${node.offsetTop + center}px`);
      column.style.setProperty("--card-half", `${(card?.offsetHeight ?? 0) / 2}px`);
    };
    copy();
    const watch = new MutationObserver(copy);
    watch.observe(node, { attributes: true, attributeFilter: ["style"] });
    addEventListener("resize", copy);
    return () => {
      watch.disconnect();
      removeEventListener("resize", copy);
    };
  }, [pets.length]);

  function select(id?: string) {
    setParams(id ? { animal: id } : {}, { replace: true, preventScrollReset: true, state: id && visit ? location.state : undefined });
  }
  const close = () => {
    if (visit && (window.history.state as { idx?: number } | null)?.idx) return navigate(-1);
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
    if (origin) return close();
    const lastOne = pets.length <= 1;
    if (!motionReduced() && workspace.current) {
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

  const askToExit = useRef<(() => unknown) | null>(null);
  const toggle = useEvent((id: string) => (profileOpen && id === selected?.id ? close() : select(id)));
  const requestClose = () => creating && askToExit.current ? askToExit.current() : close();
  const content = view === "add" ? <AnimalCreation closing={!creating} close={close} created={origin ? close : select}
    origin={origin} exitRef={askToExit} />
    : detail && query && view ? <AnimalCarePanel key={detail.id + intent} pet={detail} query={query} profile={() => select(detail.id)} />
    : detail ? <AnimalProfile key={detail.id} pet={detail} onRemoved={removed} back={visit ? close : undefined} swapped={wasOpen.current}
      filling={query?.has("fill") ?? false} onFilled={() => select(detail.id)} /> : null;
  const title = view === "add" ? t("home.animals.add") : detail?.name;
  const closeLabel = view ? t("common.cancel") : t(visit ? "home.animals.backToRequest" : "home.animals.closeProfile");
  return (
    <div ref={workspace} className="split-view animal-workspace lg:grid lg:grid-cols-12 lg:gap-x-8" data-open={open ? "" : undefined}
      data-creating={creating ? "" : undefined}
      onKeyDown={event => { if (wide && open && !event.defaultPrevented && event.key === "Escape") requestClose(); }}>
      <div ref={master} className="animal-master stack-column relative lg:col-span-5">
        {!pets.length ? <>
          {/* The empty state sits exactly where an animal card would: same
              toolbar row above, same stage height, same centre. */}
          <div ref={emptyBar} className="animal-toolbar" aria-hidden="true"><span className="block min-h-11" /></div>
          <div ref={emptyStage} className="sitter-list">
            <div className="sitter-result" style={{ transform: "translate3d(0, -50%, 0)" }}>
              <div className="animal-empty">{children}</div>
            </div>
          </div>
        </> : <>
          {/* The toolbar row keeps its height, so the stack stays where it
              was; the « + » stands beside the stack (desktop) or beside the
              view switch at the top (phone, tablet). */}
          <div ref={bar} className="animal-toolbar"><span className="block min-h-11" /></div>
          <Button asChild variant="surface" size="icon" className="animal-add" data-view-action="">
            <Link to="/?panel=add" preventScrollReset aria-label={t("home.animals.add")}><Plus aria-hidden="true" /></Link>
          </Button>
          {/* Decoration only: a bed and two bowls framing the stack — beside
              it on a desktop, resting on the front card elsewhere — never
              pressable. */}
          <ProgressiveImage preview={PREVIEW.bed} src={petBed} alt="" width={700} height={336} draggable={false} decoding="async" className="animal-decor" data-side="start" />
          <ProgressiveImage preview={PREVIEW.bowls} src={petBowls} alt="" width={700} height={561} draggable={false} decoding="async" className="animal-decor" data-side="end" />
          <CardStack items={pets} weigh={petWords} bar={bar} front={front} list={list} handle={stack} aria-label={t("home.views.animals")}
            renderCard={pet => <AnimalCard key={pet.id} pet={pet} expanded={profileOpen && pet === selected} onToggle={toggle} />} />
        </>}
        <div ref={masterGhost} className="animal-ghost" aria-hidden="true" />
      </div>
      <SidePanel data-animal-profile="" wide={wide} open={open} unfolds title={title} closeLabel={closeLabel} onClose={requestClose}
        tall={Boolean(view)} panelRef={panel} sheetRef={sheet} onFolded={() => setLast(null)}
        onCloseFocus={() => list.current?.focus({ preventScroll: true })}>
        {content}
        <div ref={panelGhost} className="animal-ghost" aria-hidden="true" />
      </SidePanel>
    </div>
  );
}
