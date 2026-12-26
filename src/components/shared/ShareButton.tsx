import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { FluidText } from "@/components/shared/FluidText";
import { cn } from "@/lib/utils";

/**
 * « Partager » — the device's own sharing sheet; where there is none, the
 * link is copied and the button says so in its own place. The address given
 * is the one passed here, never the one in the bar: that one can carry what
 * the person was looking for.
 */
export default function ShareButton({ path, title, className }: { path: string; title: string; className?: string }) {
  const { t } = useTranslation();
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setResult(null), 2600);
    return () => window.clearTimeout(timer);
  }, [result]);

  const share = async () => {
    const url = new URL(path, window.location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        /* Closed by the person: nothing to say, nothing to copy. */
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  };

  return (
    <button
      type="button"
      data-share=""
      onClick={() => void share()}
      className={cn(
        "inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-primary transition-[background-color,transform] duration-150 ease-out hover:bg-secondary active:scale-[0.97]",
        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
        className,
      )}
    >
      <FluidText text={t(result ? `share.${result}` : "share.action")} />
      <span role="status" className="sr-only">{result ? t(`share.${result}`) : ""}</span>
    </button>
  );
}
