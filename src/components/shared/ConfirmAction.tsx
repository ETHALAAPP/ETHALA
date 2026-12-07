import { useRef } from "react";
import { useTranslation } from "react-i18next";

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

/** A button that asks before doing something that cannot be taken back —
    withdrawing, cancelling, signing out, deleting. The consequence is the
    dialog's body, in words (Nidz 1.7 §14.3, §23.7). */
export default function ConfirmAction({
  trigger,
  title,
  body,
  confirm,
  onConfirm,
  variant = "surface",
  destructive = false,
  tone,
  className,
  focusAfter,
}: {
  trigger: React.ReactNode;
  title: string;
  body: string;
  confirm: string;
  onConfirm: () => void;
  variant?: "default" | "surface" | "ghost" | "outline";
  destructive?: boolean;
  /** « brand »: a terracotta confirmation for ending something that is not
      destroyed — cancelling a care, withdrawing a request (ETHALA 1.0 §5.3). */
  tone?: "brand";
  className?: string;
  /** Where focus goes once confirmed, when the trigger itself disappears
      with what it did (the owner's « Garde effectuée » makes the review
      appear). Null — the action did not happen — keeps the usual return. */
  focusAfter?: () => HTMLElement | null;
}) {
  const { t } = useTranslation();
  const confirmed = useRef(false);
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant={variant} className={className}>
          {trigger}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          const target = confirmed.current && focusAfter ? focusAfter() : null;
          confirmed.current = false;
          if (target) {
            event.preventDefault();
            target.focus();
          }
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              confirmed.current = true;
              onConfirm();
            }}
            className={
              destructive
                ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                : tone === "brand"
                  ? "bg-brand text-brand-foreground hover:bg-brand-hover"
                  : undefined
            }
          >
            {confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
