import { Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";

import { ChipGroup } from "@/components/shared/Chip";
import { setTheme, useTheme, useThemeChoice, type ThemeChoice } from "@/lib/theme";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
   LIGHT AND DARK, the three ways to choose (src/lib/theme.ts):

     ThemeToggle   the top bar and the welcome page — one symbol, one tap
     ThemeSwitch   Compte, on a phone or a computer — a row with its switch
     ThemeChoices  Paramètres — light, dark, or whatever the device says
   ------------------------------------------------------------------------ */

/** The symbol says what is on now; the name says what the control is. */
export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useTranslation();
  const dark = useTheme() === "dark";
  const Symbol = dark ? Moon : Sun;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={t("theme.dark")}
      title={t("theme.dark")}
      onClick={(event) => setTheme(dark ? "light" : "dark", event.currentTarget)}
      data-theme-toggle=""
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground transition-[transform,background-color] duration-150 ease-out hover:bg-secondary active:scale-[0.94]",
        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px]",
        className,
      )}
    >
      <Symbol key={dark ? "moon" : "sun"} className="theme-symbol size-5" aria-hidden="true" />
    </button>
  );
}

/** A row of a list: the whole row is the switch. */
export function ThemeSwitch({ className, iconClassName }: { className?: string; iconClassName?: string }) {
  const { t } = useTranslation();
  const dark = useTheme() === "dark";
  const Symbol = dark ? Moon : Sun;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={t("theme.dark")}
      onClick={(event) => setTheme(dark ? "light" : "dark", event.currentTarget)}
      data-theme-toggle=""
      className={cn(className, "w-full text-start")}
    >
      <span aria-hidden="true" className={iconClassName}>
        <Symbol key={dark ? "moon" : "sun"} className="theme-symbol size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-foreground">{t("theme.dark")}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{t(dark ? "theme.onLine" : "theme.offLine")}</span>
      </span>
      <span aria-hidden="true" className={cn("inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200", dark ? "bg-primary" : "bg-track")}>
        <span className={cn("block size-6 rounded-full bg-thumb shadow-pill transition-transform duration-200 ease-move", dark && "translate-x-5 rtl:-translate-x-5")} />
      </span>
    </button>
  );
}

const CHOICES: ThemeChoice[] = ["light", "dark", "auto"];

export function ThemeChoices({ labelledBy }: { labelledBy: string }) {
  const { t } = useTranslation();
  const choice = useThemeChoice();
  return (
    <ChipGroup
      labelledBy={labelledBy}
      value={choice}
      onChange={(next: ThemeChoice) => setTheme(next, document.activeElement)}
      options={CHOICES.map((value) => ({ value, label: t(`theme.choice.${value}`) }))}
    />
  );
}
