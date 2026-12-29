export const bindings = [
  ["common", "search", "/"],
  ["common", "help", "?"],
  ["common", "close", "Escape"],
  ["file", "next", "j"],
  ["file", "previous", "k"],
  ["assessment", "back", "ArrowLeft"],
  ["assessment", "forward", "ArrowRight"],
  ["assessment", "satisfactory", "1"],
  ["assessment", "toClarify", "2"],
  ["assessment", "dangerous", "3"],
] as const;
export type Command = (typeof bindings)[number][1];
export function keyFor(key: string, rtl: boolean) {
  return rtl && key.startsWith("Arrow") ? (key === "ArrowLeft" ? "ArrowRight" : "ArrowLeft") : key;
}
type KeyInput = Partial<Pick<KeyboardEvent, "ctrlKey" | "metaKey" | "altKey" | "repeat" | "isComposing">> & {
  key: string;
  typing?: boolean;
  dialog?: boolean;
  rtl?: boolean;
};
export function shortcut(input: KeyInput): Command | undefined {
  if (input.typing || input.dialog || input.repeat || input.isComposing || input.ctrlKey || input.metaKey || input.altKey) return;
  return bindings.find(([, , key]) => keyFor(key, !!input.rtl).toLowerCase() === input.key.toLowerCase())?.[1];
}
