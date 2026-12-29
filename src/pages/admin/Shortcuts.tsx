import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-mobile";
import { bindings, keyFor, shortcut, type Command } from "./keyboard";
type Commands = Partial<Record<Command, () => void>>;
const Context = createContext<{
  commands: Commands;
  open: () => void;
  visible: boolean;
  enabled: boolean;
  change: (value: boolean) => void;
}>(null);
export function useCommands(handlers: Commands) {
  const { commands } = useContext(Context);
  useEffect(() => {
    Object.assign(commands, handlers);
    return () => {
      for (const key of Object.keys(handlers)) if (commands[key] === handlers[key]) delete commands[key];
    };
  }, [commands, handlers]);
}
function Toggle() {
  const { enabled, change } = useContext(Context);
  const { t } = useTranslation();
  return (
    <label className="flex min-h-11 items-center justify-between gap-4">
      {t("keys.enabled")}
      <Switch checked={enabled} onCheckedChange={change} />
    </label>
  );
}
export function ShortcutEntry({ menu = false }: { menu?: boolean }) {
  const { visible, open } = useContext(Context);
  const { t } = useTranslation();
  if (!visible) return null;
  return menu ? (
    <DropdownMenuItem onSelect={open}>{t("keys.title")}</DropdownMenuItem>
  ) : (
    <div className="my-4 border-y border-border py-3">
      <Button variant="outline" onClick={open}>
        {t("keys.title")}
      </Button>
      <Toggle />
    </div>
  );
}
export function Shortcuts({ id, children }: { id: string; children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const [commands] = useState<Commands>({});
  const [show, setShow] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const touch = useMediaQuery("(pointer: coarse) and (hover: none)");
  const rtl = i18n.dir() === "rtl";
  const pref = "ethala.shortcuts." + id;
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem(pref) !== "off";
    } catch {
      return true;
    }
  });
  const change = (on: boolean) => {
    setEnabled(on);
    try {
      localStorage.setItem(pref, on ? "on" : "off");
    } catch {
      /* in-memory only */
    }
  };
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const typing = !!target?.closest(
        "input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox],[role=combobox]",
      );
      if (!typing && event.isTrusted) setKeyboard(true);
      if (!enabled || event.defaultPrevented) return;
      const command = shortcut({
        key: event.key,
        altKey: event.altKey,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        repeat: event.repeat,
        isComposing: event.isComposing,
        typing,
        rtl,
        dialog: !!document.querySelector("[role=alertdialog],[role=dialog],[role=menu]"),
      });
      if (!command) return;
      const search = document.querySelector<HTMLInputElement>("#admin-main input[type=search]");
      const run = command === "help" ? () => setShow(true) : command === "search" && search ? () => search.focus() : commands[command];
      if (run) {
        event.preventDefault();
        run();
      }
    };
    document.addEventListener("keydown", handle);
    return () => document.removeEventListener("keydown", handle);
  }, [commands, enabled, rtl]);
  return (
    <Context.Provider value={{ commands, visible: !touch || keyboard, open: () => setShow(true), enabled, change }}>
      {children}
      <Dialog open={show} onOpenChange={setShow}>
        <DialogContent aria-describedby={undefined} className="max-h-[85dvh] overflow-y-auto text-start">
          <DialogTitle>{t("keys.title")}</DialogTitle>
          {Array.from(new Set(bindings.map(([scope]) => scope))).map((scope) => (
            <section key={scope}>
              <h3 className="mb-2 font-semibold">{t(`keys.${scope}`)}</h3>
              {bindings
                .filter(([group]) => group === scope)
                .map(([, name, key]) => {
                  const code = keyFor(key, rtl);
                  return (
                    <div key={name} className="flex items-center justify-between gap-3 py-1 text-sm">
                      <span>{t(["satisfactory", "toClarify", "dangerous"].includes(name) ? `admin.answer.${name}` : `keys.${name}`)}</span>
                      <kbd dir="ltr" className="rounded-md bg-secondary px-2 py-1">
                        {code === "ArrowLeft" ? "←" : code === "ArrowRight" ? "→" : code === "Escape" ? t("keys.esc") : code.toUpperCase()}
                      </kbd>
                    </div>
                  );
                })}
            </section>
          ))}
          <Toggle />
        </DialogContent>
      </Dialog>
    </Context.Provider>
  );
}
