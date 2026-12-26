import { lazy, type ComponentType, type LazyExoticComponent } from "react";

/* The screens a finger moves between. `App.tsx` routes to these very
   components, so a page is the same whether a link or a finger opened it. */
export const Index = lazy(() => import("@/pages/Index"));
export const OwnerRequests = lazy(() => import("@/pages/owner/OwnerRequests"));
export const SitterFeed = lazy(() => import("@/pages/sitter/SitterFeed"));
export const SitterRequests = lazy(() => import("@/pages/sitter/SitterRequests"));
export const Messages = lazy(() => import("@/pages/Messages"));
export const Notifications = lazy(() => import("@/pages/Notifications"));
export const Account = lazy(() => import("@/pages/Account"));

export const DECK_PAGES: Record<string, LazyExoticComponent<ComponentType>> = {
  "/": Index,
  "/owner/requests": OwnerRequests,
  "/sitter/feed": SitterFeed,
  "/sitter/requests": SitterRequests,
  "/messages": Messages,
  "/notifications": Notifications,
  "/account": Account,
};
