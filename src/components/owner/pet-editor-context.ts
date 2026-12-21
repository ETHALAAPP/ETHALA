import { createContext } from "react";

export const PetEditor = createContext<{
  active: string | null;
  values: Record<string, string | undefined>;
  toggle: (field: string) => void;
} | null>(null);
