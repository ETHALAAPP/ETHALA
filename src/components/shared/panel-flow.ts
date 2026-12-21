import { createContext } from "react";

export const PanelFlow = createContext<{
  back: () => void;
  label?: string;
  search?: string;
  results?: (criteria: URLSearchParams) => void;
  published?: (id: string, fresh: boolean) => void;
} | null>(null);
