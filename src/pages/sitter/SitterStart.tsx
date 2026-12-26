import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { ProgressiveImage } from "@/components/shared/ProgressiveImage";
import { PREVIEW } from "@/assets/previews";
import sitterArt600 from "@/assets/illustrations/journeys/sitter-600.webp";
import sitterArt1200 from "@/assets/illustrations/journeys/sitter-1200.webp";
import FlowScreen from "@/components/shared/FlowScreen";
import { Rail, type RailStep } from "@/components/shared/Rail";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { useSave } from "@/hooks/use-save";
import { guidedNextPath } from "@/data/admission";
import { sitterResumePath } from "@/data/navigation";
import { toISODate, today } from "@/utils/dates";
import { useDemo } from "@/state/demo/context";

/**
 * The sitter's entry point.
 *
 * The audit's line is "Faites de votre passion pour les animaux une activité
 * rémunérée" — kept, because it describes an intention rather than promising
 * an income. Nothing here estimates earnings, counts owners waiting, or
 * suggests demand: none of those numbers exist, and inventing them is the
 * §38 "gamification before validation" failure in its most tempting form.
 */
/* ETHALA 1.5 (SIT-001): the entrance shows the real path, in the order the
   domain imposes (`admission.ts`): the application, the team's review, the
   public profile, and the activation only the sitter decides. Nothing is
   promised about income, demand or how long a review takes. */
const PATH = ["apply", "review", "profile", "activate"] as const;

export default function SitterStart() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useDemo();
  const save = useSave();
  /* A profile already started on this device is CONTINUED from here, never
     started again (NAV-01): the action says so and resumes where it stopped. */
  const resuming = Boolean(state.sitter);

  const start = () => {
    /* Idempotent in the reducer — re-entering must not wipe a profile that is
       already in progress. Built on the stored state, so a profile another
       tab started keeps its id. One write, confirmed before the flow opens:
       the next steps write into this profile, and must not open on one that
       was never kept (A-02). */
    const saved = save.save((base) => [
      { type: "enter" },
      { type: "startSitterProfile", id: base.sitter?.profile.id ?? "my-profile" },
    ]);
    if (saved?.sitter) {
      const { sitter } = saved;
      const path = sitter.application.status === "draft"
        ? guidedNextPath(sitter.application, sitter, sitter.profile, toISODate(today()))
        : null;
      navigate(path ?? sitterResumePath(saved), { state: { guided: true } });
    }
  };

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {t("sitterFlow.start.title")}
        </title>
        <meta name="description" content={t("sitterFlow.start.intro")} />
      </Helmet>
      <FlowScreen
        backTo="/"
        title={t("sitterFlow.start.title")}
        intro={t("sitterFlow.start.intro")}
        wide
        action={
          <Button type="button" magnetic size="lg" onClick={start}>
            {resuming ? t("workspace.continueSitter") : t("sitterFlow.start.cta")}
          </Button>
        }
      >
        <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_15rem] md:items-start md:gap-10">
          <ProgressiveImage
            preview={PREVIEW.sitter}
            src={sitterArt1200}
            srcSet={`${sitterArt600} 600w, ${sitterArt1200} 1200w`}
            sizes="(min-width: 768px) 15rem, min(22rem, 92vw)"
            width={1200}
            height={992}
            alt=""
            aria-hidden="true"
            decoding="async"
            draggable={false}
            className="mx-auto h-auto w-full max-w-[22rem] select-none md:order-2 md:max-w-none"
          />
          <section aria-labelledby="sitter-path" className="md:order-1">
            <h2 id="sitter-path" className="text-name font-semibold text-foreground">
              {t("sitterFlow.start.pathTitle")}
            </h2>
            <Rail
              className="mt-3 [--knot-ground:var(--background)]"
              steps={PATH.map(
                (key, i): RailStep => ({
                  key,
                  state: i === 0 ? "current" : "upcoming",
                  label: t(`sitterFlow.start.path.${key}.label`),
                  hint: t(`sitterFlow.start.path.${key}.hint`),
                }),
              )}
            />
          </section>
        </div>
        <SaveFeedback className="mt-8" save={save} onRetry={start} />
      </FlowScreen>
    </>
  );
}
