import { Languages } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Bell, Lock, Mappin, PersonCropRectangle, QuestionmarkCircle, Scroll, Shield } from "@/components/icons/symbols";

export type SettingsSectionId =
  | "security"
  | "privacy"
  | "account"
  | "notifications"
  | "preferences"
  | "location"
  | "help"
  | "legal";

export type SettingsGroupId = "account" | "app" | "support";

/** Paramètres in three categories (ETHALA 1.6 settings reorganisation): fewer
    choices at a time (Hick's law), each section named for what it holds. */
export const SETTINGS_GROUPS: readonly { id: SettingsGroupId; sections: readonly { id: SettingsSectionId; icon: LucideIcon }[] }[] = [
  {
    id: "account",
    sections: [
      { id: "security", icon: Shield },
      { id: "privacy", icon: Lock },
      { id: "account", icon: PersonCropRectangle },
    ],
  },
  {
    id: "app",
    sections: [
      { id: "notifications", icon: Bell },
      { id: "preferences", icon: Languages },
      { id: "location", icon: Mappin },
    ],
  },
  {
    id: "support",
    sections: [
      { id: "help", icon: QuestionmarkCircle },
      { id: "legal", icon: Scroll },
    ],
  },
];

/** Every section, in the order the rail draws them — the order a section
    change reads as « further down » or « further up ». */
export const SETTINGS_SECTIONS: readonly { id: SettingsSectionId; icon: LucideIcon }[] = SETTINGS_GROUPS.flatMap((g) => g.sections);

/** Help and legal information are readable without an account; the rest is
    about an account. */
const OPEN_SECTIONS: ReadonlySet<SettingsSectionId> = new Set(["help", "legal"]);

export function isSettingsSection(id: string | undefined): id is SettingsSectionId {
  return SETTINGS_SECTIONS.some((s) => s.id === id);
}

export function sectionReadable(id: SettingsSectionId, session: boolean): boolean {
  return session || OPEN_SECTIONS.has(id);
}

export function sectionIndex(id: SettingsSectionId): number {
  return SETTINGS_SECTIONS.findIndex((s) => s.id === id);
}

/** ETHALA 1.5 (D06): the section `/settings` shows in place beside the rail on
    a wide screen — the first one this device may read. No redirect, so Back
    never lands on an address that bounces forward again. */
export function firstReadableSection(session: boolean): SettingsSectionId {
  return SETTINGS_SECTIONS.find((s) => sectionReadable(s.id, session))?.id ?? "help";
}
