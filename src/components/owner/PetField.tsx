import { useContext, useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { Pencil, ChevronUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import Disclosure from "@/components/shared/Disclosure";
import { Button } from "@/components/ui/button";

import { PetEditor } from "./pet-editor-context";

/** In a standalone form leave the original field and its layout untouched. */
export function PetField({ field, label, children }: { field: string; label: string; children: ReactNode }) {
  const editor = useContext(PetEditor);
  const { t } = useTranslation();
  const id = useId();
  const row = useRef<HTMLDivElement>(null);
  const open = editor?.active === field;
  useLayoutEffect(() => {
    if (!open || !row.current) return;
    const el = row.current;
    const panel = el.closest<HTMLElement>("[data-animal-profile]");
    if (!panel) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");
    const offset = el.getBoundingClientRect().top - panel.getBoundingClientRect().top;
    if (offset < 0 || offset > panel.clientHeight - 280) {
      panel.scrollBy({ top: offset - 16, behavior: reduced ? "instant" : "smooth" });
    }
  }, [open]);
  if (!editor) return children;
  const value = editor.values[field];
  const Icon = open ? ChevronUp : Pencil;
  return (
    <div ref={row} className="border-b border-border/70 last:border-0">
      <div className="flex min-h-14 items-center gap-3 py-1">
        <div className="grid min-w-0 flex-1 gap-1 text-sm sm:grid-cols-2 sm:gap-4">
          <span className="text-muted-foreground">{label}</span>
          <bdi className={open ? "line-clamp-1 font-medium" : value ? "whitespace-pre-line font-medium" : "text-muted-foreground"}>
            {value || t("home.animals.missingField")}
          </bdi>
        </div>
        <Button type="button" size="icon" variant="ghost" className="shrink-0 text-primary"
          data-edit-pet={field} aria-expanded={open} aria-controls={id}
          aria-label={t("home.animals.editField", { field: label })} onClick={() => editor.toggle(field)}>
          <Icon aria-hidden="true" />
        </Button>
      </div>
      <Disclosure id={id} open={open} className="space-y-5 px-1 pb-5 pt-2">
        {children}
      </Disclosure>
    </div>
  );
}
