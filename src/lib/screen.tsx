import { lazy, useState, type ComponentType } from "react";

export type Screen = ComponentType & { load: () => Promise<unknown> };

/**
 * A screen in a file of its own (rule 13). `lazy` always passes by the
 * placeholder, even for a file already here; this draws the screen at once
 * when it is, so a page fetched ahead of time opens in the same frame.
 */
export function screen(load: () => Promise<{ default: ComponentType }>): Screen {
  let here: ComponentType | undefined;
  const fetchIt = () => load().then((file) => {
    here = file.default;
    return file;
  });
  const Later = lazy(fetchIt);
  function Page() {
    /* Chosen once: a screen on the page is never mounted a second time. */
    const [Chosen] = useState<ComponentType>(() => here ?? Later);
    return <Chosen />;
  }
  return Object.assign(Page, { load: fetchIt });
}
