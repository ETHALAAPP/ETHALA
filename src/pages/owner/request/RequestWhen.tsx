import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation, useNavigationType, useNavigate, useParams, useSearchParams } from "react-router-dom";

import RequestSteps from "@/components/request/RequestSteps";
import FlowScreen from "@/components/shared/FlowScreen";
import RequestFields from "@/components/request/RequestFields";
import { DemoLine } from "@/components/shared/trust";
import { Button } from "@/components/ui/button";
import { profilePathForRequest, requestPath } from "@/data/request-draft";
import { isPubliclyListed } from "@/data/repository";
import type { SitterProfile } from "@/data/types";
import { DraftNotice } from "@/components/shared/SaveFeedback";
import { useRequestWhen } from "@/hooks/use-request-when";
import { useSitter } from "@/hooks/use-sitter";
import { useDemo } from "@/state/demo/context";

const FORM_ID = "request-when";

/** Older links and draft bookmarks still work with the same booking fields. */
export default function RequestWhen() {
  const { sitterId } = useParams();
  const { sitter } = useSitter(sitterId);
  const { state } = useDemo();
  const [params] = useSearchParams();
  if (!sitter || !isPubliclyListed(state, sitter)) return <Navigate to="/search" replace />;
  return <WhenScreen key={sitter.id + params.toString()} sitter={sitter} search={params.toString()} />;
}

function WhenScreen({ sitter, search }: { sitter: SitterProfile; search: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { dispatch } = useDemo();
  const location = useLocation();
  const navigation = useNavigationType();
  const when = useRequestWhen(sitter, search, navigation === "PUSH" && location.state?.fromRate);
  const { ready, sitterName, draftState } = when;
  const summary = requestPath(sitter.id, search);

  useEffect(() => {
    if (sitter) dispatch({ type: "touchRequestDraft", sitterId: sitter.id, search });
  }, [sitter, search, dispatch]);

  const submit = () => {
    if (!ready) return when.focusInvalid();
    draftState.discard();
    navigate(requestPath(sitter.id, when.search), { replace: true, state: { stepMotion: "advance" } });
  };

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {t("request.when.title")}
        </title>
      </Helmet>
      <FlowScreen
        expandBack
        backTo={profilePathForRequest(summary) ?? "/search"}
        title={t("request.when.title")}
        intro={t("request.when.intro", { sitter: sitterName })}
        headerExtra={<DraftNotice save={draftState} />}
        action={
          <Button type="submit" form={FORM_ID} size="lg" disabled={!ready}>
            {t("request.when.submit")}
          </Button>
        }
        footNote={<DemoLine>{t("need.care.availabilityNote")}</DemoLine>}
        aside={<RequestSteps sitter={sitter} stage="when" careType={null} dates={null} petName={null} whenTo="" />}
      >
        <form
          id={FORM_ID}
          noValidate
          className="space-y-8"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <RequestFields when={when} />
        </form>
      </FlowScreen>
    </>
  );
}
