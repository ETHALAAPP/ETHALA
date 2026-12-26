import { FeedbackReveal } from "@/components/shared/Disclosure";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { HoldButton } from "@/components/shared/HoldButton";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { SaveController } from "@/hooks/use-save";

/* ---------------------------------------------------------------------------
   ONE CONFIRMATION FOR EVERY ADMIN DECISION (ETHALA 1.5, ADM-R07 / R08).

   The dialog repeats the consequence in words before anything is written.
   A reason, when the decision needs one, is asked for here with its minimum
   stated up front and counted as it is typed. The commit is guarded: a
   second activation while the first is being written does nothing, so a
   double click records one decision. A refused write keeps the dialog open
   with the retry (`SaveFeedback`); a written one closes it.
   ------------------------------------------------------------------------ */

export type ReasonField = { label: string; min: number };

export default function AdminConfirm({
  open,
  onOpenChange,
  title,
  subject,
  children,
  reason,
  asked = !!reason,
  confirm,
  tone = "default",
  onConfirm,
  save,
  onRetry,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Who or what the decision is about, under the title — kept out of the
      title so no language has to bend a name into its grammar. */
  subject?: string;
  /** The consequence, and anything the decision carries (sections, reason). */
  children: React.ReactNode;
  /** When set, the dialog asks for the reason itself. */
  reason?: ReasonField;
  /** The decision was already explained, here or on the screen before. */
  asked?: boolean;
  confirm: string;
  /** « ending »: red, for a refusal or a suspension. */
  tone?: "default" | "ending";
  /** Returns whether the decision was written. */
  onConfirm: (reason: string) => boolean;
  save?: SaveController;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [error, setError] = useState(false);
  const busy = useRef(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const length = text.trim().length;

  /* Opened from outside (`open` turns true): the guard is open again. */
  useEffect(() => {
    if (open) busy.current = false;
  }, [open]);

  const close = (next: boolean) => {
    if (next) busy.current = false;
    if (!next) {
      setText("");
      setError(false);
    }
    onOpenChange(next);
  };

  const commit = () => {
    if (busy.current) return;
    if (reason && length < reason.min) {
      setError(true);
      field.current?.focus();
      return;
    }
    busy.current = true;
    /* Written: the guard stays shut until the dialog opens again, so a click
       landing during the closing animation records nothing. */
    if (onConfirm(text.trim())) close(false);
    else busy.current = false;
  };

  return (
    <AlertDialog open={open} onOpenChange={close}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {subject && (
            <p className="text-ui font-medium text-foreground">
              <bdi>{subject}</bdi>
            </p>
          )}
          <AlertDialogDescription asChild>
            <div className="space-y-3 text-base leading-relaxed text-foreground">{children}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        {reason && (
          <div className="space-y-1.5">
            <label htmlFor={`${id}-reason`} className="block text-sm font-medium text-foreground">
              {reason.label}
            </label>
            <p id={`${id}-min`} className="flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
              <span>{t("admin.decision.reasonMin", { min: reason.min })}</span>
              <span aria-hidden="true" className="tabular-nums">
                {t("admin.decision.reasonCount", { n: Math.min(length, 999), min: reason.min })}
              </span>
            </p>
            <Textarea
              variant="soft"
              placeholder={t("common.writeHere")}
              id={`${id}-reason`}
              ref={field}
              rows={3}
              dir="auto"
              value={text}
              aria-invalid={error || undefined}
              aria-describedby={error ? `${id}-min ${id}-error` : `${id}-min`}
              onChange={(e) => {
                setText(e.target.value);
                setError(false);
              }}
            />
            <FeedbackReveal>
              {error && (
                <p id={`${id}-error`} role="alert" className="text-sm font-medium text-destructive">
                  {t("admin.decision.reasonRequired")}
                </p>
              )}
            </FeedbackReveal>
          </div>
        )}
        {save && onRetry && <SaveFeedback save={save} onRetry={onRetry} />}
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
          {/* Held when nothing else was asked; a typed reason is already the
              second thought, so then a press is enough. */}
          {tone === "ending" && !asked ? (
            <HoldButton onClick={commit}>{confirm}</HoldButton>
          ) : (
            <Button type="button" size="lg" variant={tone === "ending" ? "destructive" : "default"} onClick={commit}>
              {confirm}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
