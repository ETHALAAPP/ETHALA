/** The two layers of a stacked card that change while the stack moves: the
    shadow that lifts it, under its face, and the veil of the ground's colour
    that sends it back, over it (`use-sitter-loop.ts`, `explore-row.css`).
    Elements, not `::before` / `::after`: a layer can only be given to the
    compositor on its own if it is one. */
export default function StackLayers() {
  return (
    <>
      <span className="stack-lift" aria-hidden="true" />
      <span className="stack-veil" aria-hidden="true" />
    </>
  );
}
