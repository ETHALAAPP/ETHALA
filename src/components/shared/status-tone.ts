/**
 * ONE MAP FOR EVERY STATUS (ETHALA 2.0) — a request, a proposal, a sitter's
 * application, in the app and in the team's space.
 *
 *   agreed     green   it was accepted, or it took place
 *   attention  amber   it waits for the person looking at it
 *   quiet      grey    it waits for someone else, or it is over
 *
 * Never red: refused, withdrawn and cancelled are ordinary outcomes. The icon
 * and the word always say it too, never the colour alone.
 */
export const STATUS_TONE = {
  agreed: "bg-success-soft text-success",
  attention: "bg-warning-soft text-warning",
  quiet: "bg-secondary text-muted-foreground",
} as const;

export type StatusTone = keyof typeof STATUS_TONE;
