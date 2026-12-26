import { createContext } from "react";

/** A step shown inside a panel (`SidePanel`) instead of on a screen of its
    own: `FlowScreen` then draws its panel form. `back` is a control inside
    the panel, for a panel that holds more than this step; the panel's own
    close control is always there. */
export const PanelFlow = createContext<{
  back?: () => void;
  label?: string;
  search?: string;
  results?: (criteria: URLSearchParams) => void;
  published?: (id: string) => void;
} | null>(null);
