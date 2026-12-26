import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import "./hold-button.css";

/** How long a press must last. Long enough never to be an accident, short
    enough not to be a wait: the dialog above it has already been read. */
export const HOLD_MS = 900;

/** A press that no hand made: a screen reader or voice control activating
    the button. It cannot be held, so it confirms at once — the dialog it
    stands in has already asked. (The conditions browsers give it away by.) */
const isVirtual = (e: globalThis.PointerEvent) =>
  (e.width === 0 && e.height === 0 && e.pointerType !== "touch") || (e.width === 1 && e.height === 1 && e.pressure === 0 && e.pointerType === "mouse");

/**
 * HOLD TO CONFIRM (rule 06) — the button that cannot be pressed by accident.
 *
 * The red fills from the start of the line while the button is held, by the
 * finger, the mouse, Space or Enter; letting go before the end takes it back,
 * from wherever it was. Its `onClick` fires once, when it is full, so it goes
 * wherever a button goes. A short press does nothing but say so.
 */
export const HoldButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(function HoldButton(
  { className, children, onClick, disabled, ...props },
  outer,
) {
  const { t } = useTranslation();
  const hint = useId();
  const button = useRef<HTMLButtonElement>(null);
  useImperativeHandle(outer, () => button.current!);
  const [holding, setHolding] = useState(false);
  const [nudge, setNudge] = useState(0);
  const timer = useRef(0);
  /* Set for the one click that counts. */
  const pass = useRef(false);

  const begin = () => {
    if (timer.current || disabled) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      navigator.vibrate?.(12);
      pass.current = true;
      button.current?.click();
      pass.current = false;
      setHolding(false);
    }, HOLD_MS);
  };
  const release = (say = true) => {
    if (!timer.current) return;
    window.clearTimeout(timer.current);
    timer.current = 0;
    setHolding(false);
    if (say) setNudge((n) => n + 1);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const press = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    if (isVirtual(e.nativeEvent)) { pass.current = true; return; }
    begin();
  };
  const key = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!e.repeat) begin();
  };
  const click = (e: MouseEvent<HTMLButtonElement>) => {
    /* `detail` is 0 when no pointer pressed: an assistive technology. */
    const counts = pass.current || (e.detail === 0 && e.isTrusted);
    pass.current = false;
    if (counts) onClick?.(e);
    else e.preventDefault();
  };

  return (
    <button
      ref={button}
      type="button"
      {...props}
      disabled={disabled}
      aria-describedby={hint}
      data-holding={holding || undefined}
      style={{ "--hold": `${HOLD_MS}ms` } as React.CSSProperties}
      className={cn("hold-button", className)}
      onClick={click}
      onPointerDown={press}
      onPointerUp={() => release()}
      onPointerLeave={() => release()}
      onPointerCancel={() => release(false)}
      onKeyDown={key}
      onKeyUp={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); release(); } }}
      onBlur={() => release(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="hold-label">
        <span>{children}</span>
        <span id={hint} aria-hidden="true" key={nudge} data-nudge={nudge > 0 || undefined} className="hold-hint">{t("common.holdToConfirm")}</span>
      </span>
      {/* The same words in white, uncovered by the fill: the colours change
          exactly where the red is. */}
      <span aria-hidden="true" className="hold-fill hold-label">
        <span>{children}</span>
        <span className="hold-hint">{t("common.holdToConfirm")}</span>
      </span>
    </button>
  );
});
