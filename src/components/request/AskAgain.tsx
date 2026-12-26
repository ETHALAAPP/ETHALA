import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { offeredServices } from "@/data/offer";
import { repeatPath } from "@/data/request-draft";
import { findSitter, isPubliclyListed } from "@/data/repository";
import type { CareType } from "@/data/types";
import { useDemo } from "@/state/demo/context";
import { isolate } from "@/utils/format";

/**
 * « Redemander à … » once a care is done: a new request to the same person,
 * on their profile, with the same animal and the same service. Only the
 * dates are left to choose.
 *
 * It becomes the request in preparation at that moment, as any request does
 * when it is started, so a reload or a detour finds it again. Nothing is
 * offered for a person who can no longer be asked.
 */
export default function AskAgain({ sitterId, petId, careType }: { sitterId: string; petId: string; careType: CareType }) {
  const { t } = useTranslation();
  const { state, dispatch } = useDemo();
  const { sitter } = findSitter(state, sitterId);
  if (!sitter || !isPubliclyListed(state, sitter) || state.blockedSitters.includes(sitter.id)) return null;
  const to = repeatPath(sitter.id, {
    care: offeredServices(sitter).includes(careType) ? careType : null,
    petId: state.pets.some((p) => p.id === petId) ? petId : null,
  });
  return (
    <Button asChild className="mx-auto w-full max-w-sm">
      <Link
        data-ask-again=""
        to={to}
        state={{ fromRequestDraft: true, repeat: true }}
        onClick={() => dispatch({ type: "touchRequestDraft", sitterId: sitter.id, search: to.split("?")[1] })}
      >
        {t("request.again", { name: isolate(sitter.publicName) })}
      </Link>
    </Button>
  );
}
