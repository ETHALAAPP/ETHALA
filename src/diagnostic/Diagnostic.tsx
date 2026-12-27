import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import "@/i18n";
import { forgetDiagnostic } from "@/lib/diagnostic";
import { motionReduced } from "@/lib/motion";
import { performanceTier } from "@/lib/performance";
import { record, restFrames } from "./recorder";
import { bySurface, rhythmOf, summarise, type Gesture } from "./summary";

let root: Root | null = null, host: HTMLElement | null = null;

/** Beside the app, not in it: nothing of the app is drawn again for it. */
export function mount(): void {
  if (root) return;
  host = document.body.appendChild(document.createElement("div"));
  host.dataset.diagnostic = "";
  root = createRoot(host);
  root.render(<Diagnostic />);
}
function unmount(): void {
  forgetDiagnostic();
  root?.unmount();
  host?.remove();
  root = host = null;
}

const build = () => /assets\/(index-[\w-]+)\.js/.exec(Array.from(document.scripts, (s) => s.src).join(" "))?.[1] ?? "development";

function reportOf(gestures: readonly Gesture[], rhythm: number) {
  return {
    tool: "ethala-diagnostic", version: 1, build: build(), taken: new Date().toISOString(),
    about: "Frames are the page's own (requestAnimationFrame). What the browser's compositor plays by itself after a release can be smoother than they say. Times in ms.",
    device: {
      browser: navigator.userAgent, screen: [screen.width, screen.height], window: [innerWidth, innerHeight], pixelRatio: devicePixelRatio,
      installed: matchMedia("(display-mode: standalone)").matches, reducedMotion: motionReduced(), effects: performanceTier(),
    },
    rhythm: { ms: rhythm, perSecond: Math.round(1000 / rhythm) },
    surfaces: bySurface(gestures, rhythm),
    gestures: gestures.map((g) => ({ ...g, summary: summarise([...g.under, ...g.after], rhythm) })),
  };
}

function Diagnostic() {
  const { t } = useTranslation();
  const [gestures, setGestures] = useState<readonly Gesture[]>([]);
  const [rhythm, setRhythm] = useState(0);
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState<"copied" | "saved" | "failed" | null>(null);
  const recorder = useRef<ReturnType<typeof record>>();

  useEffect(() => {
    /* Told once the movement is over: nothing is drawn here while it lasts. */
    recorder.current = record((all) => setGestures([...all]));
    /* The app has started and is still, then its frames are counted. */
    const later = window.setTimeout(() => void restFrames().then((frames) => setRhythm(rhythmOf(frames))), 1500);
    return () => { window.clearTimeout(later); recorder.current?.stop(); };
  }, []);

  const pace = rhythm || 16.7;
  const surfaces = useMemo(() => Object.entries(bySurface(gestures, pace)), [gestures, pace]);
  const all = useMemo(() => summarise(gestures.flatMap((g) => [...g.under, ...g.after]), pace), [gestures, pace]);
  const text = () => JSON.stringify(reportOf(gestures, pace), null, 1);
  const file = () => new File([text()], `ethala-diagnostic-${Date.now()}.json`, { type: "application/json" });

  const share = async () => {
    try {
      const files = [file()];
      if (navigator.canShare?.({ files })) await navigator.share({ files, title: "ETHALA" });
      else save();
    } catch (error) {
      if ((error as Error).name !== "AbortError") setSaid("failed");
    }
  };
  const copy = () => navigator.clipboard.writeText(text()).then(() => setSaid("copied"), () => setSaid("failed"));
  const save = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file());
    link.download = `ethala-diagnostic.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
    setSaid("saved");
  };

  if (!open) return (
    <button type="button" onClick={() => { setOpen(true); setSaid(null); }} aria-label={t("diagnostic.open")}
      className="fixed start-2 top-[calc(var(--header-height,3.5rem)+.25rem)] z-[90] inline-flex min-h-9 items-center gap-1.5 rounded-full bg-card px-3 text-caption font-semibold tabular-nums text-foreground shadow-pill">
      <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
      <span dir="ltr">{all.frames ? `${all.perSecond}/s · ${all.p95} ms` : rhythm ? `${Math.round(1000 / rhythm)}/s` : "…"}</span>
    </button>
  );
  return (
    <section aria-label={t("diagnostic.title")} className="fixed inset-x-2 bottom-2 z-[90] max-h-[80dvh] space-y-4 overflow-y-auto rounded-3xl bg-card p-5 text-sm text-foreground shadow-raised sm:inset-x-auto sm:end-4 sm:w-[26rem]">
      <div>
        <h2 className="text-title font-semibold">{t("diagnostic.title")}</h2>
        <p className="mt-1 leading-relaxed text-muted-foreground">{t("diagnostic.body")}</p>
      </div>
      <p>{rhythm ? t("diagnostic.rhythm", { rate: Math.round(1000 / rhythm) }) : t("diagnostic.waiting")}</p>
      {surfaces.length > 0 && (
        <table className="w-full text-start text-caption tabular-nums">
          <thead className="text-muted-foreground">
            <tr>{(["surface", "count", "rate", "p95", "missed", "answer"] as const).map((column) => <th key={column} scope="col" className="py-1 pe-2 text-start align-bottom font-medium">{t(`diagnostic.columns.${column}`)}</th>)}</tr>
          </thead>
          <tbody>
            {surfaces.map(([name, s]) => (
              <tr key={name} className="border-t border-border">
                <th scope="row" className="py-1.5 pe-2 text-start font-medium">{t(`diagnostic.surfaces.${name.replace(" ", "_")}`)}</th>
                <td>{s.gestures}</td><td>{s.underTheFinger.perSecond}</td><td>{s.underTheFinger.p95}</td><td dir="ltr" className="rtl:text-end">{s.underTheFinger.missedShare} %</td><td>{s.moveAnswered.p50}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="leading-relaxed text-muted-foreground">{t("diagnostic.limits")}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" disabled={!gestures.length} onClick={share}>{t("diagnostic.share")}</Button>
        <Button type="button" variant="surface" disabled={!gestures.length} onClick={copy}>{t("diagnostic.copy")}</Button>
        <Button type="button" variant="surface" disabled={!gestures.length} onClick={() => recorder.current?.clear()}>{t("diagnostic.clear")}</Button>
        <Button type="button" variant="surface" onClick={() => setOpen(false)}>{t("diagnostic.resume")}</Button>
      </div>
      <p role="status" className="empty:hidden">{said && t(`diagnostic.said.${said}`)}</p>
      <Button type="button" variant="ghost" className="w-full" onClick={unmount}>{t("diagnostic.stop")}</Button>
    </section>
  );
}
