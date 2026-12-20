/** Empty required values stay neutral until supplied. Only a complete,
 * error-free value can enable the action. Pass a localized issue for a
 * supplied value that fails its domain rules. */
export function fieldFeedback(complete: boolean, issue?: string) {
  if (issue) return { state: "invalid", error: issue } as const;
  return { state: complete ? "valid" : "incomplete", error: undefined } as const;
}

export type FieldFeedback = ReturnType<typeof fieldFeedback>;
