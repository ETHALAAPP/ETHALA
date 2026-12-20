import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { hasSession } from "@/data/navigation";
import type { CareRequest, CareType, SitterProfile } from "@/data/types";
import { useDemo } from "@/state/demo/context";
import { clearDraft, useDraftField } from "./use-form-draft";
import { useRequestWhen } from "./use-request-when";
import { useRequestPets } from "./use-request-pets";
import { requestPreview, useRequestDelivery } from "./use-request-delivery";

export type BookingStep = 0 | 1 | 2;
export type ProfileBooking = ReturnType<typeof useProfileBooking>;

export function useProfileBooking(sitter: SitterProfile, search: string, own: boolean) {
  const { state, dispatch } = useDemo();
  const account = hasSession(state) && state.account?.accountComplete ? state.account : null;
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(search);
  const entry = params.get("booking");
  params.delete("booking");
  const when = useRequestWhen(sitter, params.toString(), !!location.state?.fromRate);
  const [petId, choosePet] = useDraftField<string | null>(when.draftScope, "pet", () => params.get("pet"));
  const pets = useRequestPets(sitter, { ...when.criteria, care: when.careType }, petId, true);
  const [open, setOpen] = useState(!own && (entry === "when" || entry === "pet"));
  const [started, setStarted] = useState(open);
  const [step, setStep] = useState<BookingStep>(entry === "pet" && when.ready && account ? 1 : 0);
  const [direction, setDirection] = useState<"advance" | "retreat">("advance");
  const [editing, setEditing] = useState<string | null>(null);
  const [locked, setLocked] = useState<BookingStep | null>(null);
  const [receipt, setReceipt] = useState<{ request: CareRequest; duplicate: boolean } | null>(null);
  const { save, submit } = useRequestDelivery();
  const submitted = useRef(false);
  const panel = useRef<HTMLElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  const preview = account && when.ready && when.careType && when.period && pets.selected
    ? requestPreview(sitter, account, when.criteria, when.careType, when.period, pets.selected.pet)
    : null;
  const accessible: BookingStep = !when.ready || !account ? 0 : preview && !editing ? 2 : 1;
  const current = Math.min(step, accessible) as BookingStep;
  const blockedReason = !when.ready ? "booking.needsDates" : !account ? "booking.login" : "booking.needsPet";
  const draft = new URLSearchParams(when.search);
  if (account && pets.resolvedPetId) draft.set("pet", pets.resolvedPetId);
  else draft.delete("pet");
  const bookmark = draft.toString();

  // A bookmark is written only after an explicit start, never on a profile view.
  useEffect(() => {
    if (open && !receipt && !own) dispatch({ type: "touchRequestDraft", sitterId: sitter.id, search: bookmark });
  }, [open, receipt, own, sitter.id, bookmark, dispatch]);

  function focusPanel() {
    const node = panel.current;
    if (!node) return;
    node.querySelector<HTMLElement>("[data-panel-heading]")?.focus({ preventScroll: true });
    node.querySelector("[data-panel-scroll]")?.scrollTo(0, 0);
    if (matchMedia("(max-width: 1023px)").matches) node.scrollIntoView({ block: "start" });
  }

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(focusPanel);
    return () => cancelAnimationFrame(frame);
  }, [open, current, editing, receipt]);

  function start(element: HTMLElement, service?: CareType) {
    if (own) return;
    returnTo.current = element;
    if (service) when.choose(service);
    if (receipt) {
      setReceipt(null);
      submitted.current = false;
    }
    setEditing(null);
    setDirection(current > 0 ? "retreat" : "advance");
    setStep(0);
    setLocked(null);
    setStarted(true);
    setOpen(true);
    if (open && current === 0 && !editing && !receipt) focusPanel();
  }

  function minimize() {
    setOpen(false);
    requestAnimationFrame(() => {
      const target = returnTo.current?.getClientRects().length ? returnTo.current :
        Array.from(document.querySelectorAll<HTMLElement>("[data-start-booking]")).find(el => el.getClientRects().length);
      target?.focus({ preventScroll: true });
      if (matchMedia("(max-width: 1023px)").matches) {
        const anchor = target?.hasAttribute("data-service") ? target : document.querySelector("[data-profile-id]");
        anchor?.scrollIntoView({ block: "start" });
      }
    });
  }

  function go(next: BookingStep) {
    if (next > accessible) {
      setLocked(next);
      return;
    }
    setLocked(null);
    setEditing(null);
    setDirection(next < current ? "retreat" : "advance");
    setStep(next);
  }

  function editPet(id: string | null) {
    setDirection(id === null ? "retreat" : "advance");
    setEditing(id);
  }

  function advance() {
    if (!when.ready) return when.focusInvalid();
    if (!account) {
      // Authentication is the only external prerequisite. Resume on this profile.
      draft.set("booking", "pet");
      const next = location.pathname + "?" + draft.toString();
      navigate("/auth?next=" + encodeURIComponent(next));
      return;
    }
    go(current === 0 ? 1 : 2);
  }

  function send() {
    if (submitted.current || current !== 2 || !preview || !open || own) return;
    const saved = submit(preview);
    if (!saved) return;
    submitted.current = true;
    clearDraft(when.draftScope);
    setReceipt(saved);
  }

  return { when, open, started, current, direction, accessible, blockedReason, locked: locked !== null && locked > accessible,
    panel, start, minimize, go, advance, send, receipt, preview, save, pets, choosePet, editing, setEditing: editPet };
}
