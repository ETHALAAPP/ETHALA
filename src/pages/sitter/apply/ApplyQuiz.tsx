import { ExclamationmarkCircle, Lock } from "@/components/icons/symbols";
import { FeedbackReveal } from "@/components/shared/Disclosure";
import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";

import FlowScreen from "@/components/shared/FlowScreen";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BackControl } from "@/components/shared/BackButton";
import { APPLY, admissionRequirements, canStartAssessment, latestAttemptDate, openReassessment } from "@/data/admission";
import { ASSESSMENT_IDS, ASSESSMENT_QUESTIONS } from "@/data/assessment-questions";
import { ANSWER_MAX, QUIZ_LENGTH, answersComplete, makeOpenAttempt } from "@/data/quiz";
import { localized } from "@/data/types";
import { stringsKeyedBy } from "@/hooks/draft-validators";
import { useDraftField } from "@/hooks/use-form-draft";
import { useAppLocale } from "@/hooks/use-locale";
import { useReturnToDashboard } from "@/hooks/use-return-to-dashboard";
import { useSave } from "@/hooks/use-save";
import { useDemo } from "@/state/demo/context";
import { cn } from "@/lib/utils";
import { formatDate, toISODate, today } from "@/utils/dates";

/* ---------------------------------------------------------------------------
   THE ADMISSION QUESTIONNAIRE — ten written answers.

   The same ten questions for everyone (`assessment-questions.ts`), answered
   in the applicant's own words. Nothing on this screen suggests an answer: no
   option, no example, no placeholder, no hint that one is too short.

   AN ASSESSMENT, NOT AN EXAM. There is no mark: completing it is what the
   application needs, and a person on the team reads it. This screen shows no
   evaluation of any kind — not after sending, not later.

   One question at a time; a review of every answer, still changeable; then
   sending, confirmed inline. The first completed attempt is LOCKED — it is
   stored with the application, so a reload changes nothing. Another attempt
   exists only when the team asks for a reassessment (`canStartAssessment`).

   The attempt in progress is a draft: it survives a reload and leaving the
   screen, and is cleared once sent.
   ------------------------------------------------------------------------ */

const SCOPE = "apply-quiz";
const BACK = "/sitter/profile";

type Phase = "intro" | "question" | "review";

export default function ApplyQuiz() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const sitter = state.sitter;
  const save = useSave({ scope: SCOPE });
  const continueGuided = useReturnToDashboard();

  const [phase, setPhase] = useDraftField<Phase>(SCOPE, "phase", () => "intro", {
    validate: (raw) => (raw === "intro" || raw === "question" || raw === "review" ? raw : null),
  });
  const [answers, setAnswers] = useDraftField<Partial<Record<string, string>>>(SCOPE, "answers", () => ({}), {
    validate: stringsKeyedBy(ASSESSMENT_IDS),
  });
  const [index, setIndex] = useDraftField<number>(SCOPE, "index", () => 0, {
    validate: (raw) => (Number.isInteger(raw) && (raw as number) >= 0 && (raw as number) < QUIZ_LENGTH ? (raw as number) : null),
  });
  const [startedAt, setStartedAt] = useDraftField(SCOPE, "startedAt", () => "");
  /* Sending is an ending action: one more tap confirms it, inline. */
  const [confirming, setConfirming] = useState(false);
  /* Set once THIS visit sent the attempt: the « sent » screen. */
  const [justSent, setJustSent] = useState(false);
  const [error, setError] = useState<string>();
  /* ETHALA 1.5 (SIT-004): a question opened from the review goes back to the
     review, and the review puts focus back on that question's row. */
  const [fromReview, setFromReview] = useState(false);
  const [focusItem, setFocusItem] = useState<number | null>(null);
  const [needAnswer, setNeedAnswer] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (phase !== "review" || focusItem === null) return;
    document.querySelector<HTMLElement>(`[data-review-item="${focusItem}"]`)?.focus();
    setFocusItem(null);
  }, [phase, focusItem]);

  if (!sitter) return <Navigate to="/sitter/start" replace />;

  const app = sitter.application;
  const allowed = canStartAssessment(app);
  const reassessment = openReassessment(app);
  const questions = ASSESSMENT_QUESTIONS;
  const written = (id: string) => answers[id]?.trim() ?? "";
  const inProgress = allowed && phase !== "intro";
  const lastDone = latestAttemptDate(app);

  const start = () => {
    setAnswers({});
    setIndex(0);
    setStartedAt(new Date().toISOString());
    setError(undefined);
    setConfirming(false);
    setPhase("question");
  };

  /* `clicks` is the event's `detail`: the second press of a double click
     on « Valider » must not also confirm the lock (SIT-004). */
  const send = (clicks = 1) => {
    if (!answersComplete(answers as Record<string, string>)) {
      setError(t("admission.quiz.unanswered"));
      return;
    }
    if (!confirming) {
      setConfirming(true);
      return;
    }
    if (clicks > 1) return;
    const id = `quiz-${Date.now().toString(36)}`;
    const attempt = makeOpenAttempt(id, answers as Record<string, string>, startedAt || new Date().toISOString(), new Date().toISOString());
    if (!attempt) return;
    const saved = save.save({ type: "addQuizAttempt", attempt });
    if (!saved) return;
    if (!saved.sitter?.application.quiz.some((a) => a.id === id)) {
      /* Refused by the rules (another tab sent one first): nothing changed. */
      setError(t("admission.quiz.refused"));
      setConfirming(false);
      return;
    }
    setAnswers({});
    setIndex(0);
    setPhase("intro");
    setConfirming(false);
    setJustSent(true);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const title = t("admission.quiz.title");
  const helmet = (
    <Helmet>
      <title>
        {t("common.appName")} — {title}
      </title>
      <meta name="robots" content="noindex" />
    </Helmet>
  );

  /* ---------------------------------------- sent, or locked, or waiting */
  if (!inProgress && !allowed) {
    const sentNow = justSent;
    /* SIT-005: the locked screen names what comes next, when anything does. */
    const editable = app.status === "draft" || app.status === "withdrawn" || app.status === "correction";
    const nextRequirement = editable ? admissionRequirements(app, sitter.profile, toISODate(today())).find((r) => !r.ok) : undefined;
    const nextStep = editable
      ? nextRequirement
        ? { path: nextRequirement.path, label: t(`admission.step.${nextRequirement.step}.label`) }
        : { path: APPLY.submit, label: t("admission.submit.title") }
      : null;
    return (
      <>
        {helmet}
        <FlowScreen
          backTo={BACK}
          title={sentNow ? t("admission.quiz.doneTitle") : app.quiz.length > 0 ? t("admission.quiz.lockedTitle") : title}
          intro={
            sentNow
              ? t("admission.quiz.doneBody")
              : app.quiz.length > 0 && lastDone
                ? t("admission.quiz.lockedBody", { date: formatDate(lastDone.slice(0, 10), lng) })
                : t("admission.quiz.notNow")
          }
          action={
            sentNow ? (
              <Button size="lg" onClick={() => continueGuided(state, { guided: true })}>
                {t("admission.quiz.continue")}
              </Button>
            ) : nextStep ? (
              <Button asChild size="lg">
                <Link to={nextStep.path}>{t("admission.quiz.continue")}</Link>
              </Button>
            ) : (
              <Button asChild size="lg">
                <Link to={BACK}>{t("admission.quiz.backToApplication")}</Link>
              </Button>
            )
          }
        >
          <h2 ref={headingRef} tabIndex={-1} className="sr-only">
            {sentNow ? t("admission.quiz.doneTitle") : t("admission.quiz.lockedTitle")}
          </h2>
          {app.quiz.length > 0 && (
            <p className="flex items-start gap-3 rounded-2xl bg-secondary p-4 text-base leading-relaxed text-foreground">
              <Lock className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              {t("admission.quiz.lockedNote")}
            </p>
          )}
          {!sentNow && nextStep && (
            <p className="mt-5 text-base font-medium text-foreground">{t("admission.quiz.nextStep", { step: nextStep.label })}</p>
          )}
        </FlowScreen>
      </>
    );
  }

  /* ------------------------------------------------------------- intro */
  if (!inProgress) {
    return (
      <>
        {helmet}
        <FlowScreen
          backTo={BACK}
          title={reassessment ? t("admission.quiz.reassessTitle") : title}
          intro={reassessment ? t("admission.quiz.reassessBody") : t("admission.quiz.intro", { total: QUIZ_LENGTH })}
          action={
            <Button size="lg" onClick={start}>
              {t("admission.quiz.start")}
            </Button>
          }
        >
          {reassessment && (
            <div className="mb-6 rounded-2xl bg-secondary p-4">
              <p className="text-sm font-medium text-foreground">{t("admission.hub.reviewerSays")}</p>
              <p className="mt-1 whitespace-pre-line text-base text-foreground">{reassessment.reason}</p>
            </div>
          )}
          <ul className="list-disc space-y-3 ps-5 text-base leading-relaxed text-foreground marker:text-muted-foreground">
            <li>{t("admission.quiz.rule1")}</li>
            <li>{t("admission.quiz.rule2")}</li>
            <li>{t("admission.quiz.rule3")}</li>
            <li>{t("admission.quiz.rule4")}</li>
          </ul>
        </FlowScreen>
      </>
    );
  }

  /* ------------------------------------------------------------ review */
  if (phase === "review") {
    const missing = questions.filter((q) => !written(q.id)).length;
    return (
      <>
        {helmet}
        <FlowScreen
          backTo={BACK}
          title={t("admission.quiz.reviewTitle")}
          intro={t("admission.quiz.reviewIntro")}
          footNote={
            confirming && missing === 0 ? (
              /* Beside « Yes, finalise », where it is read before the press —
                 never scrolled away under the list. */
              <p aria-hidden="true" className="flex items-start gap-2 text-base font-medium text-foreground">
                <Lock className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                {t("admission.quiz.confirmWarning")}
              </p>
            ) : undefined
          }
          action={
            <Button size="lg" onClick={(e) => send(e.detail)}>
              {confirming ? t("admission.quiz.confirmSend") : t("admission.quiz.submit")}
            </Button>
          }
          secondaryAction={confirming ? (
            <Button variant="ghost" size="lg" onClick={() => setConfirming(false)}>
              {t("admission.quiz.notYet")}
            </Button>
          ) : (
            <BackControl onClick={() => setPhase("question")} />
          )}
        >
          <ol className="divide-y divide-border">
            {questions.map((q, i) => (
              <li key={q.id} className="flex items-start justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">
                    {t("admission.quiz.progress", { current: i + 1, total: QUIZ_LENGTH })}
                  </p>
                  <p className="mt-1 text-base font-medium leading-snug text-foreground">{localized(q.text, lng)}</p>
                  <p dir="auto" className={cn("mt-2 whitespace-pre-line break-words text-base", written(q.id) ? "text-foreground" : "font-medium text-destructive")}>
                    {written(q.id) || t("admission.quiz.noAnswer")}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="shrink-0"
                  data-review-item={i}
                  onClick={() => {
                    setConfirming(false);
                    setIndex(i);
                    setFromReview(true);
                    setPhase("question");
                  }}
                >
                  {t("admission.quiz.change")}
                  <span className="sr-only"> — {t("admission.quiz.progress", { current: i + 1, total: QUIZ_LENGTH })}</span>
                </Button>
              </li>
            ))}
          </ol>
          <div aria-live="polite" className="mt-4 space-y-2">
            {confirming && missing === 0 && (
              /* Announced here; shown beside the buttons (the footnote). */
              <p className="sr-only">{t("admission.quiz.confirmWarning")}</p>
            )}
            <FeedbackReveal>
              {error && (
                <p role="alert" className="flex items-center gap-2 text-sm font-medium text-destructive">
                  <ExclamationmarkCircle className="size-4" aria-hidden="true" />
                  {error}
                </p>
              )}
            </FeedbackReveal>
          </div>
          <SaveFeedback className="mt-6" save={save} onRetry={() => send()} />
        </FlowScreen>
      </>
    );
  }

  /* ---------------------------------------------------------- question */
  const q = questions[index];
  const last = index === QUIZ_LENGTH - 1;
  const answer = answers[q.id] ?? "";
  const empty = !answer.trim();
  const nearLimit = answer.length > ANSWER_MAX - 200;
  return (
    <>
      {helmet}
      <FlowScreen
        backTo={BACK}
        title={title}
        stepKey={`q-${index}`}
        progress={{ current: index + 1, total: QUIZ_LENGTH, label: t("admission.quiz.progress", { current: index + 1, total: QUIZ_LENGTH }) }}
        action={
          <Button
            size="lg"
            /* SIT-003: focusable while unanswered, with the reason in words. */
            data-waiting=""
            aria-disabled={empty || undefined}
            aria-describedby={empty ? "quiz-need-answer" : undefined}
            onClick={() => {
              if (empty) return setNeedAnswer(true);
              setNeedAnswer(false);
              if (fromReview || last) {
                setFromReview(false);
                setFocusItem(index);
                setPhase("review");
              } else setIndex(index + 1);
            }}
          >
            {fromReview ? t("admission.quiz.backToReview") : last ? t("admission.quiz.toReview") : t("common.continue")}
          </Button>
        }
        footNote={
          empty ? (
            <p id="quiz-need-answer" role={needAnswer ? "alert" : undefined} className={cn("text-sm", needAnswer ? "font-medium text-destructive" : "text-muted-foreground")}>
              {t("admission.quiz.needAnswer")}
            </p>
          ) : undefined
        }
        secondaryAction={
          !fromReview && index > 0 ? (
            <Button variant="ghost" size="lg" onClick={() => setIndex(index - 1)}>
              {t("admission.quiz.previous")}
            </Button>
          ) : undefined
        }
      >
        <label htmlFor="quiz-answer" id="quiz-scenario" className="block text-name font-medium leading-relaxed text-foreground">
          {localized(q.text, lng)}
        </label>
        <Textarea
          key={q.id}
          id="quiz-answer"
          dir="auto"
          rows={8}
          maxLength={ANSWER_MAX}
          className="mt-5 [field-sizing:content] min-h-[12.5rem]"
          value={answer}
          aria-invalid={(needAnswer && empty) || undefined}
          aria-describedby={cn("quiz-spelling", nearLimit && "quiz-limit")}
          onChange={(e) => {
            const value = e.target.value;
            setAnswers((all) => ({ ...all, [q.id]: value }));
            setError(undefined);
            setNeedAnswer(false);
          }}
        />
        <p id="quiz-spelling" className="mt-2 text-sm text-muted-foreground">
          {t("admission.quiz.spelling")}
        </p>
        {nearLimit && (
          <p id="quiz-limit" className="mt-1 text-sm tabular-nums text-muted-foreground">
            {t("admission.quiz.limit", { n: answer.length, max: ANSWER_MAX })}
          </p>
        )}
      </FlowScreen>
    </>
  );
}
