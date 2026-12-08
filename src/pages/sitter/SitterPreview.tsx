import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";

import FlowScreen from "@/components/shared/FlowScreen";
import SitterProfileView from "@/components/sitter/SitterProfileView";
import { DemoNotice } from "@/components/shared/trust";
import { Button } from "@/components/ui/button";
import { sitterVisibility } from "@/data/navigation";
import { useReturnToDashboard } from "@/hooks/use-return-to-dashboard";
import { useDemo } from "@/state/demo/context";

/**
 * "Voici ce que les propriétaires verront."
 *
 * Literally: this renders `SitterProfileView`, the same component the owner's
 * `/sitters/:id` renders. The audit requires "exactement le même profil", and
 * the only way to guarantee that is to have one implementation — a preview
 * built separately would drift within a release and start showing the sitter
 * something owners never see.
 *
 * No criteria here: there is no visitor and no search, so the compatibility
 * section is absent rather than filled with a generic claim.
 */
export default function SitterPreview() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const returnToDashboard = useReturnToDashboard();

  const profile = state.sitter?.profile;
  if (!state.sitter || !profile) return <Navigate to="/sitter/start" replace />;
  /* ETHALA 1.2: the preview no longer publishes. It is what the reviewer and,
     after approval, owners will see — reachable at every stage of the
     application; activation is on the application screen, and only once the
     application is approved. */
  const listed = sitterVisibility(state) === "listed";

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {t("sitterFlow.preview.title")}
        </title>
      </Helmet>
      <FlowScreen
        wide
        backTo="/sitter/profile"
        title={t("sitterFlow.preview.title")}
        intro={t("admission.preview.intro")}
        action={
          listed ? (
            <Button asChild size="lg">
              <Link to="/sitter/requests">{t("sitterFlow.published.requests")}</Link>
            </Button>
          ) : (
            <Button type="button" size="lg" onClick={returnToDashboard}>
              {t("admission.preview.back")}
            </Button>
          )
        }
      >
        <DemoNotice
          compact
          className="mb-8"
          title={t("sitterFlow.preview.provenanceTitle")}
          body={t("sitterFlow.preview.provenanceBody")}
        />
        {!listed && <p className="mb-8 text-sm text-muted-foreground">{t("admission.preview.notPublic")}</p>}

        {/* `headingLevel="h2"`: the screen's own h1 belongs to FlowScreen. */}
        <SitterProfileView
          sitter={profile}
          hasCriteria={false}
          reasons={[]}
          mismatches={[]}
          petName={null}
          headingLevel="h2"
        />
      </FlowScreen>
    </>
  );
}
