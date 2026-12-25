import { useCallback, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react";

import ConfirmAction from "@/components/shared/ConfirmAction";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { useAction } from "@/hooks/use-action";
import type { HistorySide } from "@/data/history";
import type { HubRef } from "@/data/requests-hub";
import { toISODate, today } from "@/utils/dates";
import { CardGrid, HubSection } from "./HubParts";

/* ---------------------------------------------------------------------------
   DEMANDES — the History, with its deletion (one item, or the whole History
   of the tab). Each asks first; the record itself stays for the other side
   and for what must be kept (`src/data/history.ts`).
   ------------------------------------------------------------------------ */

export type HistoryDelete = ReturnType<typeof useHistoryDelete>;

/** One write for one or many closed items of this side. */
export function useHistoryDelete(side: HistorySide) {
  const action = useAction();
  const { run } = action;
  const remove = useCallback(
    (refs: HubRef[]) => run({ type: "deleteHistory", side, refs, todayISO: toISODate(today()) }),
    [run, side],
  );
  return { remove, save: action.save, retry: action.retry };
}

/* The trigger disappears with what it deleted: focus goes to what remains of
   the History, else to the tab the person is on. */
const focusAfterDelete = () =>
  document.querySelector<HTMLElement>("[data-history-clear] button") ??
  document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');

/** The bin on one card of the History. */
export function RemoveFromHistory({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const { t } = useTranslation();
  return (
    <ConfirmAction
      variant="ghost"
      destructive
      className="relation-remove"
      trigger={
        <>
          <Trash2 className="size-[1.125rem]" aria-hidden="true" />
          <span className="sr-only">{label}</span>
        </>
      }
      title={t("requestsHub.history.removeTitle")}
      body={t("requestsHub.history.removeBody")}
      confirm={t("requestsHub.history.removeConfirm")}
      onConfirm={onConfirm}
      focusAfter={focusAfterDelete}
    />
  );
}

/**
 * The folded History of a tab: drawn only while it holds something, under
 * the list or under the empty state. « Tout supprimer » is inside the panel,
 * away from the head that folds it.
 */
export function HistorySection({
  id,
  title,
  nodes,
  refs,
  history,
  onRemove = history.remove,
}: {
  id: string;
  title: string;
  nodes: ReactNode[];
  /** What « Tout supprimer » deletes: every item the section lists. */
  refs: HubRef[];
  history: HistoryDelete;
  /** The deletion, when the screen has more to do with it (close the item). */
  onRemove?: (refs: HubRef[]) => void;
}) {
  const { t } = useTranslation();
  if (nodes.length === 0) return null;
  return (
    <HubSection id={id} title={title} count={nodes.length} defaultOpen={false}>
      <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
        <span data-history-clear className="contents">
          <ConfirmAction
            variant="ghost"
            destructive
            className="min-h-10 gap-2 px-3"
            trigger={
              <>
                <Trash2 className="size-4" aria-hidden="true" />
                {t("requestsHub.history.clear")}
              </>
            }
            title={t("requestsHub.history.clearTitle")}
            body={t("requestsHub.history.clearBody")}
            confirm={t("requestsHub.history.clearConfirm")}
            onConfirm={() => onRemove(refs)}
            focusAfter={focusAfterDelete}
          />
        </span>
      </div>
      <SaveFeedback className="mb-3" save={history.save} onRetry={history.retry} />
      <CardGrid>{nodes}</CardGrid>
    </HubSection>
  );
}
