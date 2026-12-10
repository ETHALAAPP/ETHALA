import { useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";

import welcomePortrait640 from "@/assets/illustrations/welcome-portrait-640.webp";
import welcomePortrait1024 from "@/assets/illustrations/welcome-portrait-1024.webp";
import welcomeLandscape1280 from "@/assets/illustrations/welcome-landscape-1280.webp";
import welcomeLandscape2000 from "@/assets/illustrations/welcome-landscape-2000.webp";
import BrandMark from "@/components/shared/BrandMark";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { LOGIN_PATH, REGISTER_PATH, afterSignInPath, hasSession } from "@/data/navigation";
import { useDemo } from "@/state/demo/context";

/**
 * The first screen without a session (ETHALA 1.0 §3.1): edge to edge.
 *
 * The supplied transparent welcome scene is served in two derived canvases
 * (`welcome-portrait-*`, `welcome-landscape-*`). The page supplies the sky
 * and grass tones independently in CSS; the title, promise and actions
 * remain real accessible elements laid over the picture.
 *
 *   phone / portrait   brand top-start, language top-end, the text and the
 *                      two actions at the bottom over the grass, on a soft
 *                      dark scrim that guarantees contrast;
 *   wide / landscape   the scene on the end side, the text over the sky.
 *
 * Safe areas are respected on every edge. Someone already signed in never
 * sees this screen: `/welcome` sends them to their space.
 */
export default function Welcome() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    heading.current?.focus({ preventScroll: true });
  }, []);

  if (hasSession(state)) return <Navigate to={afterSignInPath(state)} replace />;

  return (
    <div className="welcome relative isolate flex min-h-dvh flex-col overflow-hidden bg-[#5E8A5B] bg-[linear-gradient(to_bottom,#F9F6E2_0%,#F7F4DB_28%,#A7B874_58%,#5E8A5B_100%)] text-white landscape-wide:bg-[linear-gradient(to_bottom,#FAF7E8_0%,#F7F4DB_48%,#B0C182_76%,#6D965F_100%)] landscape-wide:text-foreground">
      <Helmet>
        <title>
          {t("common.appName")} — {t("entry.title")}
        </title>
        <meta name="description" content={t("entry.subtitle")} />
      </Helmet>

      {/* The scene. Decorative: the promise beside it says what it shows. */}
      {/* On a wide screen the scene stands on the inline END, away from the
          words: in Arabic the column is on the right, so the scene is
          mirrored to the left (the picture holds no writing). The mirror is
          on the <picture>, so the settle animation on the image is untouched. */}
      <picture className="absolute inset-0 -z-20 block rtl:landscape-wide:-scale-x-100">
        <source
          media="(min-aspect-ratio: 5/4)"
          srcSet={`${welcomeLandscape1280} 1280w, ${welcomeLandscape2000} 2000w`}
          sizes="100vw"
        />
        <img
          src={welcomePortrait640}
          srcSet={`${welcomePortrait640} 640w, ${welcomePortrait1024} 1024w`}
          sizes="100vw"
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          {...{ fetchpriority: "high" }}
          className="welcome-art absolute inset-0 size-full select-none object-cover object-[50%_0%] md:object-[50%_38%] landscape-wide:object-[100%_50%]"
        />
      </picture>
      {/* Legibility: a dark green scrim under the text on a phone; on a wide
          screen a pale veil over the sky behind the column only — it fades
          out before the scene. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,transparent_50%,rgb(22_52_36/0.5)_64%,rgb(14_40_28/0.86)_100%)] [@media(max-height:700px)]:bg-[linear-gradient(to_bottom,transparent_14%,rgb(22_52_36/0.62)_38%,rgb(14_40_28/0.9)_100%)] md:bg-[linear-gradient(to_bottom,transparent_45%,rgb(22_52_36/0.55)_62%,rgb(14_40_28/0.88)_100%)] landscape-wide:bg-[linear-gradient(to_right,rgb(252_250_238/0.82)_0%,rgb(252_250_238/0.55)_34%,transparent_52%)] rtl:landscape-wide:bg-[linear-gradient(to_left,rgb(252_250_238/0.82)_0%,rgb(252_250_238/0.55)_34%,transparent_52%)]"
      />

      <header className="relative px-[max(1rem,env(safe-area-inset-left))] pt-[max(0.75rem,env(safe-area-inset-top))] md:px-10">
        <div className="flex h-14 items-center justify-between gap-4">
          <BrandMark />
          <LanguageSwitcher withCode />
        </div>
      </header>

      <main className="relative flex flex-1 flex-col justify-end px-[max(1.25rem,env(safe-area-inset-left))] pb-[max(1.5rem,env(safe-area-inset-bottom))] landscape-wide:justify-center md:px-10">
        <div className="w-full max-w-[30rem] landscape-wide:max-w-[34rem] landscape-wide:pb-[12vh]">
          <h1
            ref={heading}
            tabIndex={-1}
            className="welcome-rise max-w-[16ch] text-[clamp(2rem,9vw,3.5rem)] [@media(max-height:700px)]:text-[1.75rem] font-semibold leading-[1.04] tracking-[-0.035em] [text-shadow:0_1px_18px_rgb(10_30_20/0.35)] focus:outline-none landscape-wide:[text-shadow:none]"
          >
            {t("entry.title")}
          </h1>
          <p className="welcome-rise mt-4 max-w-[34ch] text-[1.0625rem] leading-relaxed text-white/90 [animation-delay:60ms] landscape-wide:text-muted-foreground">
            {t("entry.subtitle")}
          </p>

          <div className="welcome-rise mt-8 grid gap-3 [animation-delay:120ms] [@media(max-height:700px)]:mt-5 sm:max-w-sm">
            <Button
              asChild
              size="lg"
              className="w-full bg-white text-primary hover:bg-white/90 landscape-wide:bg-primary landscape-wide:text-primary-foreground landscape-wide:hover:bg-primary-hover"
            >
              <Link to={REGISTER_PATH}>{t("welcome.createAccount")}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="ghost"
              className="w-full border-white/70 bg-white/10 text-white shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.75)] hover:bg-white/20 hover:text-white landscape-wide:bg-card landscape-wide:text-foreground landscape-wide:shadow-pill landscape-wide:hover:bg-secondary landscape-wide:hover:text-foreground"
            >
              <Link to={LOGIN_PATH}>{t("welcome.signIn")}</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
