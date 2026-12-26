import { Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";

import { animalPath, carePath } from "@/data/booking-animal";
import { postPath } from "@/data/navigation";
import { bookingPath } from "@/data/request-draft";
import { useDemo } from "@/state/demo/context";

/* Pages that no longer exist, and the screen each address leads to now. */

/** Old profile links kept working. Query and hash are carried across, so a
    deep link into a section survives the move. */
export function FormerSitter() {
  const { id } = useParams();
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: `/sitters/${id}`, search, hash }} replace />;
}

/** The care journey opens beside the animal's card; its pages lead there. */
export function FormerNeed() {
  const step = useLocation().pathname.split("/").pop();
  const [params] = useSearchParams();
  const { state } = useDemo();
  const post = params.get("post");
  if (post) return <Navigate to={`${postPath("owner", post)}/edit`} replace />;
  const pet = state.pets.find((p) => p.id === (params.get("pet") ?? state.need.petId));
  /* Only the publishing journey ever had a « publish » step. */
  const intent = step === "publish" || params.get("intent") === "publish" ? "publish" : state.need.intent;
  if (!pet || !(step === "needs" || step === "location" || step === "care" || step === "publish")) return <Navigate to="/" replace />;
  return <Navigate to={carePath(pet.id, intent, step)} replace />;
}

/** An animal is added and edited in Mes animaux only. */
export function FormerPet() {
  const { id } = useParams();
  return <Navigate to={id ? animalPath(id) : "/?panel=add"} replace />;
}

/** A proposal is written beside the request it answers. */
export function FormerProposal() {
  const { id = "" } = useParams();
  return <Navigate to={postPath("sitter", id)} replace />;
}

/** A request is prepared on the sitter's profile; its former pages lead to the
    same step there, and the confirmation to the request itself. */
export function FormerRequest() {
  const { sitterId = "", step } = useParams();
  const [params] = useSearchParams();
  if (step === "sent") {
    const id = params.get("id");
    return <Navigate to={id ? `/owner/requests/${encodeURIComponent(id)}` : "/owner/requests"} replace />;
  }
  if (step === "when") params.set("booking", "when");
  return <Navigate to={bookingPath(sitterId, params.toString())} replace />;
}
