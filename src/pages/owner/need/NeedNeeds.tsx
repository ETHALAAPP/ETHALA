import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate } from "react-router-dom";

import FlowScreen from "@/components/shared/FlowScreen";
import NeedTagsField from "@/components/health/NeedTagsField";
import { NEED_TAGS, type NeedTag } from "@/data/pets";
import { listOf } from "@/hooks/draft-validators";
import InfoTip from "@/components/shared/InfoTip";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useDemo } from "@/state/demo/context";
import { useDraftField } from "@/hooks/use-form-draft";
import { useSave } from "@/hooks/use-save";

import { stepPath, useNeedFlow } from "./animal-draft";

const NOTES_MAX = 1000;

/**
 * « Besoins et contraintes importantes » (Nidz 1.7 §10).
 *
 * The needs a sitter can accept or decline, ticked, then one open field with
 * examples that stay placeholders — and two ways on:
 *
 *   Continuer         keeps what was written (empty is « not answered »);
 *   Rien à signaler   the explicit answer « nothing to report », which a
 *                     sitter reads as such — different from a skipped
 *                     question, which they read as « non renseigné ».
 *
 * Arrived at with `?pet=<id>` from an animal card whose needs were never
 * answered: it updates that animal and continues to where and when. (A new
 * animal is asked the same in its own panel, `AnimalCreation`.)
 *
 * Who sees it: the sitters a request or a published request is shown to,
 * before they accept. Never a public profile — the line under the field says
 * so, and asks for no address or phone number.
 */
export default function NeedNeeds() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const flow = useNeedFlow();
  const { state } = useDemo();
  const pet = state.pets.find((p) => p.id === flow.petId);
  const scope = pet ? `pet-needs-${pet.id}` : null;
  const save = useSave({ scope });
  const [notes, setNotes] = useDraftField(scope, "notes", () => pet?.notes ?? "");
  const [tags, setTags] = useDraftField<NeedTag[]>(scope, "tags", () => pet?.needTags ?? [], { validate: listOf(NEED_TAGS) });

  if (!pet) return <Navigate to={stepPath("pet", "")} replace />;

  const finish = (answer: "declared" | "nothing") => {
    const saved = save.save([
      {
        type: "savePet",
        pet: {
          ...pet,
          notes: answer === "nothing" ? "" : notes.trim(),
          needTags: answer === "nothing" ? [] : tags,
          needsStatus: answer === "nothing" ? "nothing" : tags.length || notes.trim() ? null : pet.needsStatus,
        },
      },
      {
        type: "setNeed",
        patch: { species: pet.species, kindId: pet.kindId, petId: pet.id, step: "location", intent: flow.intent },
      },
    ]);
    if (saved) navigate(stepPath("location", flow.search));
  };

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {t("needFlow.needs.title")}
        </title>
      </Helmet>
      <FlowScreen
        backTo="/"
        title={t("needFlow.needs.title")}
        intro={t("needFlow.needs.questionFor", { name: pet.name })}
        introId="needs-question"
        titleAdornment={<InfoTip topic={t("needFlow.needs.title")}>{t("needFlow.needs.info")}</InfoTip>}
        action={
          <Button type="button" size="lg" onClick={() => finish("declared")}>
            {t("common.continue")}
          </Button>
        }
        secondaryAction={
          <Button type="button" size="lg" variant="surface" onClick={() => finish("nothing")}>
            {t("needFlow.needs.nothing")}
          </Button>
        }
      >
        <div className="mb-4">
          <NeedTagsField value={tags} onChange={setTags} />
        </div>
        <Textarea
          aria-labelledby="needs-question"
          aria-describedby="needs-privacy"
          rows={6}
          maxLength={NOTES_MAX}
          value={notes}
          placeholder={t("needFlow.needs.placeholder")}
          onChange={(e) => setNotes(e.target.value)}
        />
        <p id="needs-privacy" className="mt-2 px-1 text-sm text-muted-foreground">
          {t("needFlow.needs.privacy")}
        </p>
        <SaveFeedback save={save} onRetry={() => finish("declared")} />
      </FlowScreen>
    </>
  );
}
