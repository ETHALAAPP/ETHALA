import { createContext, useContext, useEffect } from "react";
import type { Command } from "./keyboard";

export type Commands = Partial<Record<Command, () => void>>;
export const ShortcutContext = createContext<{
  commands: Commands;
  open: () => void;
  visible: boolean;
  enabled: boolean;
  change: (value: boolean) => void;
}>(null);
export function useCommands(handlers: Commands) {
  const { commands } = useContext(ShortcutContext);
  useEffect(() => {
    Object.assign(commands, handlers);
    return () => {
      for (const key of Object.keys(handlers)) if (commands[key] === handlers[key]) delete commands[key];
    };
  }, [commands, handlers]);
}
