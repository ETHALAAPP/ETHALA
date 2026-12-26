import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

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
import { ChevronForward, SquareAndPencil, Xmark } from "@/components/icons/symbols";
import { Button } from "@/components/ui/button";
import type { Draft } from "./use-drafts";

/* ---------------------------------------------------------------------------
   « Brouillon » (Nidz 1.7 §20.3) — unfinished care requests, shown ONLY when
   one exists. ETHALA 1.5 (D07): under Envoyées only, at the top; an empty
   Reçues names the first one and links there.

   Two kinds, both kept on this device across a refresh, a closed app and a
   detour:

     the care journey   an animal being described, or an animal, a place
                        and a service not yet sent or published — resumed at
                        the step it reached;
     a direct request   to one sitter, not sent yet (the 1.3 bookmark).

   Neither wears a status colour: nothing has been sent. Discarding asks
   first and forgets only the draft — never a saved animal.
   ------------------------------------------------------------------------ */

export default function DraftCards({ drafts, className }: { drafts: Draft[]; className?: string }) {
  const { t } = useTranslation();
  if (drafts.length === 0) return null;
  return (
    <section aria-labelledby="drafts-title" className={className}>
      <h2 id="drafts-title" className="sr-only">
        {t("drafts.title")}
      </h2>
      <ul role="list" className="grid gap-3">
        {drafts.map(({ key, ...draft }) => (
          <DraftRow key={key} {...draft} />
        ))}
      </ul>
    </section>
  );
}

function DraftRow({ to, title, body, discardLabel, onDiscard }: Omit<Draft, "key">) {
  const { t } = useTranslation();
  return (
    /* Dashed and neutral (ETHALA 1.5, OWN-013): an unfinished thing, not a
       request with a status. */
    <li className="flex items-center gap-1 rounded-[1.375rem] border-[1.5px] border-dashed border-[hsl(var(--input))] p-1.5">
      <Link
        to={to}
        state={to.startsWith("/sitters/") ? { fromRequestDraft: true } : undefined}
        className="flex min-w-0 flex-1 items-center gap-3.5 rounded-lg p-2.5 transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {/* Neutral, never a status colour: nothing has been sent. */}
        <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
          <SquareAndPencil className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-foreground">{title}</span>
          <span className="mt-0.5 block text-sm text-muted-foreground">
            {t("drafts.badge")} · {body}
          </span>
        </span>
        <ChevronForward className="size-5 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
      </Link>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button type="button" variant="destructiveGhost" size="icon" className="shrink-0">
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
            <AlertDialogAction destructive onClick={onDiscard}>{t("drafts.discardConfirm")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}
