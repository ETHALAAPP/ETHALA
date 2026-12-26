import { CheckmarkCircle, Paperplane, TrayAndArrowDown } from "@/components/icons/symbols";
import type { EthalaSymbol } from "@/components/icons/symbol";
import type { RequestsTab } from "@/data/navigation";

/** Demandes' three views (Q53–Q55), same icons on both sides. Each has a
    solid variant: the current view's icon fills. */
export const REQUEST_TAB_ICON: Record<RequestsTab, EthalaSymbol> = {
  received: TrayAndArrowDown,
  sent: Paperplane,
  validated: CheckmarkCircle,
};
