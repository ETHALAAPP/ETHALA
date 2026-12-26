import { forwardRef, useId, type ForwardRefExoticComponent, type ReactNode, type RefAttributes, type SVGProps } from "react";

import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
   ETHALA SYMBOLS — how a picture of the icon pack is shown
   (docs/ETHALA-2.0-ICONS.md). The shapes themselves are in `symbols.ts`,
   exactly as the pack gives them; this file only chooses among them:

     monochrome    one tint                                   (the default)
     hierarchical  one tint, what is secondary at 50 %        (housing)
     palette       a neutral structure, the signal coloured   (health record)
     gradient      the tint fading to 50 %                    (empty states)
     filled        the pack's Fill variant, crossfaded with the outline
     Medium        the pack's Medium weight, under `.symbol-medium`

   A symbol takes the props of a Lucide icon (`className`, `size`, `aria-*`),
   so it fits every icon slot of the app.
   ------------------------------------------------------------------------ */

export type SymbolMode = "monochrome" | "hierarchical" | "palette" | "gradient";

/** One file of the pack, and how far it moves to stay centred on the first. */
type Shape = { d: string; x?: number };
type Tone = { role: "secondary" | "signal" } & (
  | { rest: string; part: string }
  | { region: [number, number, number, number] | { circle: [number, number, number] } }
);

export type Drawing = {
  /** Left, top and side of the square it stands in. */
  frame: [number, number, number];
  regular: Shape;
  medium?: Shape;
  fill?: Shape;
  fillMedium?: Shape;
  /** Which part takes the second tone. */
  tone?: Tone;
  /** The turning indicator, spoke by spoke. */
  spokes?: string[];
};

export type SymbolProps = Omit<SVGProps<SVGSVGElement>, "ref" | "mode"> & {
  size?: string | number;
  absoluteStrokeWidth?: boolean;
  mode?: SymbolMode;
  /** Outline (false) or solid (true), crossfaded. Leave it out where the
      symbol has no selected state: nothing extra is drawn. */
  filled?: boolean;
};

export type EthalaSymbol = ForwardRefExoticComponent<SymbolProps & RefAttributes<SVGSVGElement>> & {
  /** Its name in the validated mapping. */
  reference: string;
  /** Has a solid variant, for `filled`. */
  solid: boolean;
};

/** An icon slot takes Lucide's icons and these; only these know `filled`,
    which on a Lucide icon would end up in the document as an attribute. */
export const solidWhen = (icon: object, filled: boolean): { filled?: boolean } =>
  "solid" in icon && icon.solid ? { filled } : {};

const at = ({ d, x }: Shape) => ({ d, transform: x ? `translate(${x})` : undefined });

/** A shape in its two weights; the style sheet shows one (`.symbol-medium`). */
function Weights({ regular, medium, children }: { regular: Shape; medium?: Shape; children?: ReactNode }) {
  return (
    <>
      <g className={medium && "symbol-regular"}>{children ?? <path {...at(regular)} />}</g>
      {medium && <path className="symbol-heavier" {...at(medium)} />}
    </>
  );
}

function Toned({ d, tone, id }: { d: string; tone: Tone; id: string }) {
  if ("part" in tone) {
    return (
      <>
        <path d={tone.rest} />
        <path d={tone.part} data-layer={tone.role} />
      </>
    );
  }
  /* A picture in one single piece: the same shape, seen through the region
     that takes the second tone, and through everything but it. */
  const all = "M-50-200H250V100H-50Z";
  const box = "circle" in tone.region ? null : tone.region;
  const hole = box
    ? `M${box[0]} ${box[1]}h${box[2]}v${box[3]}h${-box[2]}Z`
    : (([cx, cy, r]) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`)((tone.region as { circle: number[] }).circle);
  return (
    <>
      <clipPath id={`${id}r`}><path d={all + hole} clipRule="evenodd" /></clipPath>
      <clipPath id={`${id}p`}><path d={hole} /></clipPath>
      <path d={d} clipPath={`url(#${id}r)`} />
      <path d={d} clipPath={`url(#${id}p)`} data-layer={tone.role} />
    </>
  );
}

export function createSymbol(reference: string, drawing: Drawing): EthalaSymbol {
  const name = reference.replace(/\./g, "-");
  const { frame: [left, top, side], regular, medium, fill, fillMedium, tone, spokes } = drawing;
  const Symbol = forwardRef<SVGSVGElement, SymbolProps>(function Symbol(
    { className, size = 24, mode = "monochrome", filled, absoluteStrokeWidth: _absolute, strokeWidth: _width, ...props },
    ref,
  ) {
    const id = useId();
    const solid = filled === undefined ? undefined : fill;
    const gradient = mode === "gradient";
    /* The signal is only told apart in the coloured mode; everywhere else the
       picture is the file's one path. */
    const toned = tone && (tone.role === "signal" ? mode === "palette" : !gradient) ? tone : undefined;
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox={`${left} ${top} ${side} ${side}`}
        fill={gradient ? `url(#${id}g)` : "currentColor"}
        className={cn("symbol", `symbol-${name}`, className)}
        data-symbol={reference}
        data-mode={mode === "monochrome" ? undefined : mode}
        data-filled={solid ? filled : undefined}
        {...props}
      >
        {gradient && (
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".5" />
          </linearGradient>
        )}
        <g className={solid && "symbol-outline"}>
          <Weights regular={regular} medium={medium}>
            {spokes
              ? spokes.map((d, i) => <path key={i} d={d} opacity={0.25 + (0.75 * i) / (spokes.length - 1)} />)
              : toned && <Toned d={regular.d} tone={toned} id={id} />}
          </Weights>
        </g>
        {solid && (
          <g className="symbol-fill">
            <Weights regular={solid} medium={fillMedium} />
          </g>
        )}
      </svg>
    );
  });
  Symbol.displayName = `Symbol(${reference})`;
  return Object.assign(Symbol, { reference, solid: Boolean(fill) });
}
