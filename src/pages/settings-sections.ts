import { Bell, FileText, LifeBuoy, MapPin, ShieldCheck, SlidersHorizontal, UserCog } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type SettingsSectionId = "security" | "notifications" | "preferences" | "location" | "help" | "legal" | "account";

/** The categories of Paramètres, in order (Nidz 1.7 §23). */
export const SETTINGS_SECTIONS: readonly { id: SettingsSectionId; icon: LucideIcon }[] = [
  { id: "security", icon: ShieldCheck },
  { id: "notifications", icon: Bell },
  { id: "preferences", icon: SlidersHorizontal },
  { id: "location", icon: MapPin },
  { id: "help", icon: LifeBuoy },
  { id: "legal", icon: FileText },
  { id: "account", icon: UserCog },
];

/** Help and legal information are readable without an account; the rest is
    about an account. */
const OPEN_SECTIONS: ReadonlySet<SettingsSectionId> = new Set(["help", "legal"]);

export function isSettingsSection(id: string | undefined): id is SettingsSectionId {
  return SETTINGS_SECTIONS.some((s) => s.id === id);
}

export function sectionReadable(id: SettingsSectionId, session: boolean): boolean {
  return session || OPEN_SECTIONS.has(id);
}

/** ETHALA 1.5 (D06): the section `/settings` shows in place beside the rail on
    a wide screen — the first one this device may read. No redirect, so Back
    never lands on an address that bounces forward again. */
export function firstReadableSection(session: boolean): SettingsSectionId {
  return SETTINGS_SECTIONS.find((s) => sectionReadable(s.id, session))?.id ?? "help";
}
