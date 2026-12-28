import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { hasSession } from "@/data/navigation";
import type { SitterProfile } from "@/data/types";
import { useAction } from "@/hooks/use-action";
import { useDemoSelector } from "@/state/demo/context";

/** The heart of one pet-sitter: whether it is on, the tap, and what to say
    when the device refuses to keep it. Null where there is no heart to draw:
    nobody signed in, or one's own profile. */
export function useFavorite(sitter: Pick<SitterProfile, "id" | "publicName">) {
  const on = useDemoSelector((state) =>
    !hasSession(state) || state.sitter?.profile.id === sitter.id ? null : state.favoriteSitters.includes(sitter.id));
  const { run, retry, save } = useAction();
  if (on === null) return null;
  return {
    on,
    name: sitter.publicName,
    toggle: () => Boolean(run({ type: "setFavoriteSitter", id: sitter.id, on: !on })),
    feedback: <SaveFeedback className="mt-3" save={save} onRetry={retry} />,
  };
}
