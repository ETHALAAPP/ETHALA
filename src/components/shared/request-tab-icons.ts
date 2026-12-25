import { CircleCheck, Inbox, Send } from "lucide-react";

import type { RequestsTab } from "@/data/navigation";

/** Demandes' three views as icons, for a phone's secondary bar (the label
    stays each tab's accessible name). Same icons on both sides. */
export const REQUEST_TAB_ICON: Record<RequestsTab, typeof Inbox> = {
  received: Inbox,
  sent: Send,
  validated: CircleCheck,
};
