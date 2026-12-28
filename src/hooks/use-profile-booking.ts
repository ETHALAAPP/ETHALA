import { animalPath } from "@/data/booking-animal";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { hasSession } from "@/data/navigation";
import type { CareRequest, CareType, SitterProfile } from "@/data/types";
import { requestGaps } from "@/data/pets";
import { useDemo } from "@/state/demo/context";
import { clearDraft, saveDraftFields, useDraftField } from "./use-form-draft";
import { useRequestWhen } from "./use-request-when";
import { useRequestPets } from "./use-request-pets";
import { requestPreview, useRequestDelivery } from "./use-request-delivery";
import { useArrival } from "@/lib/arrival";
import { EASE_MOVE, MOTION, motionReduced } from "@/lib/motion";

export type BookingStep = 0 | 1 | 2;
export type ProfileBooking = ReturnType<typeof useProfileBooking>;

export function useProfileBooking(sitter: SitterProfile, search: string, own: boolean) {
  const { state, dispatch } = useDemo();
  const account = hasSession(state) && state.account?.accountComplete ? state.account : null;
  const navigate = useNavigate();
  const location = useLocation();
  const arrival = useArrival();
  const resume = useRef(location.state?.resumeBooking);
  const fromDraft = !!location.state?.fromRequestDraft && !location.state?.resumeBooking;
  // On reload the bookmark may be further along than the original history entry.
  const [initialSearch] = useState(() => {
    const saved = state.requestDraft;
    return fromDraft && saved?.sitterId === sitter.id && new URLSearchParams(saved.search).has("booking")
      ? saved.search : search;
  });
  const params = new URLSearchParams(initialSearch);
  const entry = resume.current ? "pet" : params.get("booking");
  params.delete("booking");
  const when = useRequestWhen(sitter, params.toString(), { fromRate: location.state?.fromRate, fromDraft });
  const [petId, choosePet] = useDraftField<string | null>(when.draftScope, "pet", () => params.get("pet"), {
    validate: fromDraft ? () => params.get("pet") : undefined,
  });
  const pets = useRequestPets(sitter, { ...when.criteria, care: when.careType }, petId, true);
  const [open, setOpen] = useState(!own && (entry === "when" || entry === "pet" || entry === "review"));
  const [started, setStarted] = useState(open);
  const [step, setStep] = useState<BookingStep>(() => {
    if (!when.ready || !account) return 0;
    if (entry === "review") return pets.selected ? 2 : 1;
    return entry === "pet" ? 1 : 0;
  });
  const [direction, setDirection] = useState<"advance" | "retreat">("advance");
  const [locked, setLocked] = useState<BookingStep | null>(null);
  const [receipt, setReceipt] = useState<{ request: CareRequest; duplicate: boolean } | null>(null);
  const { save, submit } = useRequestDelivery();
  const submitted = useRef(false);
  const panel = useRef<HTMLElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const leaving = useRef<Animation[]>([]);
  /* The last panel asked for: a second tap mid-fade turns back, never waits. */
  const wanted = useRef(open);

  // Fade only the rows. The card and the step rail keep their own geometry.
  function switchPanel(next: boolean) {
    wanted.current = next;
    const stack = panel.current?.querySelector<HTMLElement>("[data-panel-scroll]");
    if (!stack || !matchMedia("(min-width: 1024px)").matches ||
      motionReduced()) {
      setOpen(next);
      return;
    }
    if (leaving.current.length) return;
    const fadeDuration = 110;
    const rows = Array.from(stack.children);
    const animations = rows.map(row => row.animate(
      { opacity: 0, translate: next ? "0 5px" : "0 -5px" },
      { duration: fadeDuration, easing: "ease-in", fill: "forwards" },
    ));
    leaving.current = animations;
    // The document timeline can pause in a background preview.
    window.setTimeout(() => {
      if (!stack.isConnected || leaving.current !== animations) return;
      if (wanted.current === open) {
        leaving.current = [];
        animations.forEach(animation => animation.reverse());
        animations.forEach(animation => animation.finished.then(() => animation.cancel(), () => {}));
      } else setOpen(wanted.current);
    }, fadeDuration);
  }

  useLayoutEffect(() => {
    if (!leaving.current.length) return;
    leaving.current.forEach(animation => animation.cancel());
    leaving.current = [];
    const rows = panel.current?.querySelectorAll("[data-panel-scroll] > *");
    rows?.forEach(row => row.animate(
      [{ opacity: 0, translate: open ? "0 8px" : "0 -8px" }, { opacity: 1, translate: "0 0" }],
      { duration: MOTION.panel, easing: EASE_MOVE },
    ));
  }, [open]);

  /* The sitter's acceptance confirms the care: the animal's vaccination and
     care details are complete before the request can be reviewed and sent. */
  const incomplete = !!pets.selected && requestGaps(pets.selected.pet).length > 0;
  const preview = account && when.ready && when.careType && when.period && pets.selected && !incomplete
    ? requestPreview(sitter, account, when.criteria, when.careType, when.period, pets.selected.pet)
    : null;
  const accessible: BookingStep = !when.ready || !account ? 0 : preview ? 2 : 1;
  const current = Math.min(step, accessible) as BookingStep;
  const blockedReason = !when.ready ? "booking.needsDates" : !account ? "booking.login" : incomplete ? "booking.needsSheet" : "booking.needsPet";
  const draft = new URLSearchParams(when.draftSearch);
  if (account && pets.resolvedPetId) draft.set("pet", pets.resolvedPetId);
  else draft.delete("pet");
  const bookmark = draft.toString();
  draft.set("booking", ["when", "pet", "review"][current]);
  const savedSearch = draft.toString();
  const [draftFailed, setDraftFailed] = useState(false);

  /** To My animals, to add one or edit the one chosen; closing comes back here. */
  function toAnimals(path: string) {
    if (!account || !when.ready || current !== 1 || own) return;
    // Keep the raw range too: a walk temporarily hides the end of a stay.
    if (!saveDraftFields(when.draftScope, { careType: when.careType, dates: when.dates, pet: pets.resolvedPetId })) {
      setDraftFailed(true);
      return;
    }
    const resumeBooking = { top: window.scrollY, scroll: panel.current?.querySelector("[data-panel-scroll]")?.scrollTop ?? 0 };
    navigate(location.pathname + location.search + location.hash, {
      replace: true, state: { ...location.state, fromRate: false, resumeBooking },
    });
    navigate(path, { state: { bookingOrigin: { sitterId: sitter.id, search: bookmark } } });
  }

  // Apply the one-shot choice before paint, only when it fits this request.
  useLayoutEffect(() => {
    if (!resume.current || !pets.draft?.petHandoff || current !== 1) return;
    if (pets.handoff) choosePet(pets.handoff);
    dispatch({ type: "consumePetHandoff" });
  }, [current, pets.draft?.petHandoff, pets.handoff, choosePet, dispatch]);

  // A bookmark is written only after an explicit start, never on a profile view.
  useEffect(() => {
    if (!open || receipt || own) return;
    return arrival.when(() => dispatch({ type: "touchRequestDraft", sitterId: sitter.id, search: savedSearch }));
  }, [open, receipt, own, sitter.id, savedSearch, dispatch, arrival]);

  function focusPanel() {
    const node = panel.current;
    if (!node) return;
    node.querySelector<HTMLElement>("[data-panel-heading]")?.focus({ preventScroll: true });
    node.querySelector("[data-panel-scroll]")?.scrollTo(0, 0);
    if (matchMedia("(max-width: 1023px)").matches) node.scrollIntoView({ block: "start" });
  }

  useLayoutEffect(() => {
    if (!open) return;
    if (resume.current && current === 1) {
      const { top, scroll } = resume.current;
      resume.current = null;
      window.scrollTo({ top, behavior: "instant" });
      panel.current?.querySelector("[data-panel-scroll]")?.scrollTo(0, scroll);
      panel.current?.querySelector<HTMLElement>("[data-panel-heading]")?.focus({ preventScroll: true });
      return;
    }
    return arrival.when(() => {
      const frame = requestAnimationFrame(focusPanel);
      return () => cancelAnimationFrame(frame);
    });
  }, [open, current, receipt, arrival]);

  function start(element: HTMLElement, service?: CareType) {
    if (own) return;
    returnTo.current = element;
    if (service) when.choose(service);
    if (receipt) {
      setReceipt(null);
      submitted.current = false;
    }
    setDirection(current > 0 ? "retreat" : "advance");
    setStep(0);
    setLocked(null);
    setStarted(true);
    if (!open) switchPanel(true);
    if (open && current === 0 && !receipt) focusPanel();
  }

  function minimize() {
    switchPanel(false);
  }

  const wasOpen = useRef(open);
  useEffect(() => {
    const minimized = wasOpen.current && !open;
    wasOpen.current = open;
    if (!minimized) return;
    const frame = requestAnimationFrame(() => {
      const target = returnTo.current?.getClientRects().length ? returnTo.current :
        Array.from(document.querySelectorAll<HTMLElement>("[data-start-booking]")).find(el => el.getClientRects().length);
      target?.focus({ preventScroll: true });
      if (matchMedia("(max-width: 1023px)").matches) {
        const anchor = target?.hasAttribute("data-service") ? target : document.querySelector("[data-profile-id]");
        anchor?.scrollIntoView({ block: "start" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  function go(next: BookingStep) {
    if (next > accessible) {
      setLocked(next);
      return;
    }
    setLocked(null);
    setDirection(next < current ? "retreat" : "advance");
    setStep(next);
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
    /* A care asked for again has its animal already: only the dates were left. */
    go(current === 0 && !(location.state?.repeat && accessible === 2) ? 1 : 2);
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
    panel, start, minimize, go, advance, send, receipt, preview, save, pets, choosePet,
    addAnimal: () => toAnimals("/?panel=add"), editAnimal: (id: string) => toAnimals(animalPath(id)), draftFailed, incomplete };
}
