import { useEffect, useRef, useState, type ComponentProps } from "react";
import { isPhotoRef } from "@/data/media-reference";
import { getMedia } from "@/utils/media";
import { arriving } from "@/lib/seen-images";

export default function StoredPhoto({
  source,
  small,
  lazy,
  ...props
}: ComponentProps<"img"> & {
  source: string;
  small?: boolean;
  lazy?: boolean;
}) {
  const image = useRef<HTMLImageElement>(null);
  const [loaded, set] = useState<{ source: string; url: string }>();
  const stored = isPhotoRef(source);
  useEffect(() => {
    const node = image.current;
    if (!node || !stored) return;
    let live = true;
    let url: string | undefined;
    const read = async () => {
      const blob = (small && (await getMedia(source + "-thumb"))) || (await getMedia(source));
      if (!live || !blob?.type.startsWith("image/")) return;
      url = URL.createObjectURL(blob);
      set({ source, url });
    };
    const observer =
      lazy && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              if (entries.some((e) => e.isIntersecting)) {
                observer?.disconnect();
                void read();
              }
            },
            { rootMargin: "200px" },
          )
        : null;
    if (observer) observer.observe(node);
    else void read();
    return () => {
      live = false;
      observer?.disconnect();
      if (url) URL.revokeObjectURL(url);
    };
  }, [source, stored, small, lazy]);
  const src = stored ? (loaded?.source === source ? loaded.url : undefined) : source;
  return <img ref={image} {...props} {...(src ? arriving(src, lazy) : {})} src={src} />;
}
