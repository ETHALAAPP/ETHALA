import { screen, type Screen } from "@/lib/screen";

/* The screens a finger moves between. `App.tsx` routes to these very
   components, so a page is the same whether a link or a finger opened it. */
export const Index = screen(() => import("@/pages/Index"));
export const OwnerRequests = screen(() => import("@/pages/owner/OwnerRequests"));
export const SitterFeed = screen(() => import("@/pages/sitter/SitterFeed"));
export const SitterRequests = screen(() => import("@/pages/sitter/SitterRequests"));
export const Messages = screen(() => import("@/pages/Messages"));
export const Notifications = screen(() => import("@/pages/Notifications"));
export const Account = screen(() => import("@/pages/Account"));

export const DECK_PAGES: Record<string, Screen> = {
  "/": Index,
  "/owner/requests": OwnerRequests,
  "/sitter/feed": SitterFeed,
  "/sitter/requests": SitterRequests,
  "/messages": Messages,
  "/notifications": Notifications,
  "/account": Account,
};
