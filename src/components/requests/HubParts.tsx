import { useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";

import { ProgressiveImage } from "@/components/shared/ProgressiveImage";
import { PREVIEW } from "@/assets/previews";
import { ChevronForward, Magnifyingglass, SquareAndPencil, Xmark } from "@/components/icons/symbols";
import receivedArt from "@/assets/illustrations/requests/requests-received.webp";
import sentArt from "@/assets/illustrations/requests/requests-sent.webp";
import validatedArt from "@/assets/illustrations/requests/requests-validated.webp";
import Disclosure from "@/components/shared/Disclosure";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RequestsTab } from "@/data/navigation";
import { cn } from "@/lib/utils";
import type { Draft } from "./use-drafts";
import "./requests-hub.css";

/* ---------------------------------------------------------------------------
   The pieces of the Demandes screens shared by both spaces: a folding
   section, the search, the illustrated empty state and the drafts.
   ------------------------------------------------------------------------ */

/* Which sections were folded or unfolded, per screen and tab, for this visit:
   opening a request and coming back finds them as they were. */
const folds = new Map<string, boolean>();

export function HubSection({
  id,
  title,
  count,
  defaultOpen = true,
  children,
}: {
  id: string;
  title: string;
  count: number;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const { pathname, search } = useLocation();
  const tab = new URLSearchParams(search).get("tab") ?? "";
  const memory = `${pathname}#${tab}#${id}`;
  const [open, setOpen] = useState(() => folds.get(memory) ?? defaultOpen);
  const heading = useId();
  const panel = `${heading}-panel`;
  const toggle = () => {
    folds.set(memory, !open);
    setOpen(!open);
  };
  return (
    <section aria-labelledby={heading} className="hub-section">
      <h2 id={heading} className="text-title font-semibold text-foreground">
        <button type="button" aria-expanded={open} aria-controls={panel} onClick={toggle} className="hub-section-head">
          <span className="min-w-0 break-words">{title}</span>
          <span className="hub-section-count">{count}</span>
          <ChevronDown
            aria-hidden="true"
            className={cn("ms-auto size-5 shrink-0 text-muted-foreground transition-transform duration-300 ease-move motion-reduce:transition-none", open && "rotate-180")}
          />
        </button>
      </h2>
      <Disclosure id={panel} open={open}>
        <div className="pt-3">{children}</div>
      </Disclosure>
    </section>
  );
}

/** The cards of one section, in the adaptive grid. */
export function CardGrid({ children }: { children: ReactNode }) {
  return (
    <ul role="list" className="relation-grid">
      {children}
    </ul>
  );
}

export function HubSearch({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div role="search" className="hub-search">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Magnifyingglass className="hub-search-icon size-5" aria-hidden="true" />
      <Input
        id={id}
        type="search"
        value={value}
        placeholder={label}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onChange("");
          }
        }}
      />
      {value && (
        <Button type="button" variant="ghost" size="icon" className="hub-search-clear" onClick={() => onChange("")}>
          <Xmark aria-hidden="true" />
          <span className="sr-only">{t("requestsHub.search.clear")}</span>
        </Button>
      )}
    </div>
  );
}

export function NoResults({ query }: { query: string }) {
  const { t } = useTranslation();
  return (
    <p role="status" className="py-10 text-center text-base text-muted-foreground">
      {t("requestsHub.search.none", { query })}
    </p>
  );
}

const ART: Record<RequestsTab, string> = { received: receivedArt, sent: sentArt, validated: validatedArt };

/**
 * A tab with nothing in it: its illustration directly on the ground — no
 * card — what is missing, why, and at most one action that really exists.
 * Desktop sets the picture beside the words; a phone centres them.
 */
export function RequestsEmpty({ tab, title, body, action }: { tab: RequestsTab; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="hub-empty" data-empty-tab={tab}>
      <ProgressiveImage preview={PREVIEW[tab]} src={ART[tab]} alt="" draggable={false} decoding="async" className="hub-empty-art" />
      <div className="hub-empty-copy">
        <h2 className="text-h2 font-semibold text-foreground">{title}</h2>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">{body}</p>
        {action && <div className="hub-empty-action mt-6">{action}</div>}
      </div>
    </div>
  );
}

/** One unfinished request: who or what it is for, that nothing was sent, the
    step to resume, its real progress, and the way back into it. */
export function ResumeCard({ draft }: { draft: Draft }) {
  const { t } = useTranslation();
  const { to, title, body, discardLabel, onDiscard, progress } = draft;
  const percent = Math.round((progress.done / progress.total) * 100);
  return (
    <li className="relation-cell">
      <div className="resume-card flex-1">
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
            <SquareAndPencil className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="break-words font-semibold text-foreground">{title}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{t("drafts.badge")}</p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="destructiveGhost" size="icon" className="-me-2 -mt-1 shrink-0">
                <Xmark className="size-5" aria-hidden="true" />
                <span className="sr-only">{discardLabel}</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("drafts.discardTitle")}</AlertDialogTitle>
                <AlertDialogDescription>{t("drafts.discardBody")}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                <AlertDialogAction destructive onClick={onDiscard}>
                  {t("drafts.discardConfirm")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <div>
          <p className="flex flex-wrap justify-between gap-x-3 text-sm">
            <span className="text-foreground">{body}</span>
            <span className="tabular-nums text-muted-foreground">
              {t("requestsHub.drafts.progress", { done: progress.done, total: progress.total })}
            </span>
          </p>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.done}
            aria-label={t("requestsHub.drafts.progress", { done: progress.done, total: progress.total })}
            className="resume-progress mt-2"
          >
            <span style={{ width: `${Math.max(percent, 4)}%` }} />
          </div>
        </div>
        <Button asChild className="self-start">
          <Link to={to} state={to.startsWith("/sitters/") ? { fromRequestDraft: true } : undefined}>
            {t("requestsHub.drafts.resume")}
            <ChevronForward aria-hidden="true" className="rtl:-scale-x-100" />
          </Link>
        </Button>
      </div>
    </li>
  );
}

/** One draft: its Resume Card. Several: a folding collection. None: nothing. */
export function DraftCollection({ drafts }: { drafts: Draft[] }) {
  const { t } = useTranslation();
  if (drafts.length === 0) return null;
  const cards = drafts.map((draft) => <ResumeCard key={draft.key} draft={draft} />);
  if (drafts.length === 1) {
    return (
      <section aria-label={t("drafts.title")} className="hub-section">
        <CardGrid>{cards}</CardGrid>
      </section>
    );
  }
  return (
    <HubSection id="drafts" title={t("drafts.title")} count={drafts.length}>
      <CardGrid>{cards}</CardGrid>
    </HubSection>
  );
}
