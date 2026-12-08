import { useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";
import { Check, CircleAlert, X } from "lucide-react";

import FlowScreen from "@/components/shared/FlowScreen";
import OptionGroup from "@/components/shared/OptionGroup";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { DemoLine } from "@/components/shared/trust";
import { Button } from "@/components/ui/button";
import { getQuestion, type QuizQuestion } from "@/data/quiz-bank";
import {
  QUIZ_LENGTH,
  QUIZ_PASS_SCORE,
  makeAttempt,
  passedAttempt,
  questionsForAttempt,
  type QuizAttempt,
} from "@/data/quiz";
import { localized } from "@/data/types";
import { useDraftField } from "@/hooks/use-form-draft";
import { useAppLocale } from "@/hooks/use-locale";
import { useSave } from "@/hooks/use-save";
import { useDemo } from "@/state/demo/context";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
   ETHALA 1.2 — THE ADMISSION QUIZ.

   Ten questions: eight common to every sitter and two adapted to the
   services and animals declared, drawn from a versioned bank (`quiz-bank.ts`).
   Passing needs 8/10 AND every critical question right (emergency, escape,
   aggression or fear, medication) — `quiz.ts` decides, never this screen.

   One question at a time with its progress; a review of every answer before
   anything is submitted; the explanations only after. Retries are free and
   unlimited, each attempt is kept privately with the application, and the
   next attempt draws a different selection. Passing it shows that the sitter
   read and answered ten questions correctly — not that they are competent,
   and the result screen says exactly that.

   The attempt in progress is a draft: it survives a reload and leaving the
   screen, and is cleared once submitted.
   ------------------------------------------------------------------------ */

const SCOPE = "apply-quiz";
const BACK = "/sitter/profile";

type Phase = "intro" | "question" | "review" | "result";

export default function ApplyQuiz() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const sitter = state.sitter;
  const attempts = sitter?.application.quiz ?? [];
  const save = useSave({ scope: SCOPE });

  const [phase, setPhase] = useDraftField<Phase>(SCOPE, "phase", () => "intro", {
    validate: (raw) => (raw === "intro" || raw === "question" || raw === "review" ? raw : null),
  });
  const [ids, setIds] = useDraftField<string[]>(SCOPE, "ids", () => [], {
    validate: (raw) =>
      Array.isArray(raw) && raw.length === QUIZ_LENGTH && raw.every((id) => typeof id === "string" && getQuestion(id))
        ? (raw as string[])
        : null,
  });
  const [answers, setAnswers] = useDraftField<(number | null)[]>(SCOPE, "answers", () => [], {
    validate: (raw) =>
      Array.isArray(raw) && raw.every((a) => a === null || (Number.isInteger(a) && a >= 0 && a < 4))
        ? (raw as (number | null)[])
        : null,
  });
  const [index, setIndex] = useDraftField<number>(SCOPE, "index", () => 0, {
    validate: (raw) => (Number.isInteger(raw) && (raw as number) >= 0 && (raw as number) < QUIZ_LENGTH ? (raw as number) : null),
  });
  const [startedAt, setStartedAt] = useDraftField(SCOPE, "startedAt", () => "");
  /* The attempt just submitted, shown with its explanations. Not a draft:
     it is stored with the application and re-read from there. */
  const [resultId, setResultId] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const headingRef = useRef<HTMLHeadingElement>(null);

  if (!sitter) return <Navigate to="/sitter/start" replace />;

  const passed = passedAttempt(attempts);
  const shown: QuizAttempt | null = resultId ? attempts.find((a) => a.id === resultId) ?? null : null;
  const questions = ids.map((id) => getQuestion(id)).filter((q): q is QuizQuestion => Boolean(q));
  const inProgress = phase !== "intro" && questions.length === QUIZ_LENGTH;

  const start = () => {
    const next = questionsForAttempt(sitter.profile.services, sitter.profile.acceptedSpecies, attempts.length);
    setIds(next);
    setAnswers(Array(QUIZ_LENGTH).fill(null));
    setIndex(0);
    setStartedAt(new Date().toISOString());
    setResultId(null);
    setError(undefined);
    setPhase("question");
  };

  const submit = () => {
    if (answers.some((a) => a === null)) {
      setError(t("admission.quiz.unanswered"));
      return;
    }
    const id = `quiz-${Date.now().toString(36)}`;
    const attempt = makeAttempt(id, ids, answers, startedAt || new Date().toISOString(), new Date().toISOString());
    if (!attempt) return;
    const done = save.save({ type: "addQuizAttempt", attempt });
    if (done) {
      setResultId(id);
      setPhase("intro");
      setIds([]);
      setAnswers([]);
      setIndex(0);
      requestAnimationFrame(() => headingRef.current?.focus());
    }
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

  /* ------------------------------------------------------------ result */
  if (shown) {
    return (
      <>
        {helmet}
        <FlowScreen
          backTo={BACK}
          title={shown.passed ? t("admission.quiz.passedTitle") : t("admission.quiz.failedTitle")}
          intro={t("admission.quiz.score", { score: shown.score, total: QUIZ_LENGTH })}
          action={
            shown.passed ? (
              <Button asChild size="lg">
                <Link to={BACK}>{t("admission.quiz.backToApplication")}</Link>
              </Button>
            ) : (
              <Button size="lg" onClick={start}>
                {t("admission.quiz.retry")}
              </Button>
            )
          }
          secondaryAction={
            shown.passed ? undefined : (
              <Button asChild variant="ghost" size="lg">
                <Link to={BACK}>{t("admission.quiz.later")}</Link>
              </Button>
            )
          }
          footNote={<DemoLine>{t("admission.quiz.notProof")}</DemoLine>}
        >
          <h2 ref={headingRef} tabIndex={-1} className="sr-only">
            {t("admission.quiz.explanations")}
          </h2>
          {!shown.passed && (
            <p className="mb-6 rounded-2xl bg-secondary p-4 text-base leading-relaxed text-foreground">
              {shown.criticalOk
                ? t("admission.quiz.failedScore", { pass: QUIZ_PASS_SCORE, total: QUIZ_LENGTH })
                : t("admission.quiz.failedCritical")}
            </p>
          )}
          <ol className="space-y-4">
            {shown.questionIds.map((qid, i) => {
              const q = getQuestion(qid);
              if (!q) return null;
              const chosen = shown.answers[i];
              const right = chosen === q.correct;
              return (
                <li key={qid} className="rounded-2xl bg-card p-4 shadow-card">
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full",
                        right ? "bg-primary text-primary-foreground" : "bg-destructive text-destructive-foreground",
                      )}
                      aria-hidden="true"
                    >
                      {right ? <Check className="size-3.5" /> : <X className="size-3.5" />}
                    </span>
                    <div className="min-w-0 space-y-2">
                      <p className="text-base font-medium leading-snug text-foreground">
                        <span className="sr-only">{right ? t("admission.quiz.correct") : t("admission.quiz.incorrect")} — </span>
                        {localized(q.scenario, lng)}
                        {q.critical && (
                          <span className="ms-2 inline-block rounded-full bg-secondary px-2 py-0.5 align-middle text-xs font-medium text-foreground">
                            {t("admission.quiz.critical")}
                          </span>
                        )}
                      </p>
                      {!right && chosen !== null && (
                        <p className="text-sm text-muted-foreground">
                          {t("admission.quiz.yourAnswer")} <bdi>{localized(q.options[chosen], lng)}</bdi>
                        </p>
                      )}
                      <p className="text-sm text-foreground">
                        {t("admission.quiz.rightAnswer")} <bdi className="font-medium">{localized(q.options[q.correct], lng)}</bdi>
                      </p>
                      <p className="text-sm leading-relaxed text-muted-foreground">{localized(q.explanation, lng)}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <SaveFeedback className="mt-6" save={save} onRetry={submit} />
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
          title={title}
          intro={t("admission.quiz.intro", { total: QUIZ_LENGTH, pass: QUIZ_PASS_SCORE })}
          action={
            passed ? (
              <Button asChild size="lg">
                <Link to={BACK}>{t("admission.quiz.backToApplication")}</Link>
              </Button>
            ) : (
              <Button size="lg" onClick={start}>
                {attempts.length > 0 ? t("admission.quiz.retry") : t("admission.quiz.start")}
              </Button>
            )
          }
          footNote={<DemoLine>{t("admission.quiz.notProof")}</DemoLine>}
        >
          <ul className="space-y-3 text-base leading-relaxed text-foreground">
            <li>{t("admission.quiz.rule1", { total: QUIZ_LENGTH })}</li>
            <li>{t("admission.quiz.rule2", { pass: QUIZ_PASS_SCORE, total: QUIZ_LENGTH })}</li>
            <li>{t("admission.quiz.rule3")}</li>
            <li>{t("admission.quiz.rule4")}</li>
          </ul>
          {passed && (
            <p className="mt-6 flex items-center gap-2 rounded-2xl bg-primary-soft p-4 text-base font-medium text-foreground">
              <Check className="size-5 shrink-0 text-primary" aria-hidden="true" />
              {t("admission.quiz.alreadyPassed", { score: passed.score, total: QUIZ_LENGTH })}
            </p>
          )}
          {attempts.length > 0 && (
            <section aria-labelledby="quiz-attempts" className="mt-8">
              <h2 id="quiz-attempts" className="text-name font-semibold text-foreground">
                {t("admission.quiz.attempts")}
              </h2>
              <ul className="mt-3 divide-y divide-border">
                {[...attempts].reverse().map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                    <span className="text-base tabular-nums text-foreground">
                      {t("admission.quiz.score", { score: a.score, total: QUIZ_LENGTH })} ·{" "}
                      {a.passed ? t("admission.quiz.passedShort") : t("admission.quiz.failedShort")}
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => setResultId(a.id)}>
                      {t("admission.quiz.seeAnswers")}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </FlowScreen>
      </>
    );
  }

  /* ------------------------------------------------------------ review */
  if (phase === "review") {
    return (
      <>
        {helmet}
        <FlowScreen
          backTo={BACK}
          title={t("admission.quiz.reviewTitle")}
          intro={t("admission.quiz.reviewIntro")}
          action={
            <Button size="lg" onClick={submit}>
              {t("admission.quiz.submit")}
            </Button>
          }
          secondaryAction={
            <Button variant="ghost" size="lg" onClick={() => setPhase("question")}>
              {t("common.back")}
            </Button>
          }
        >
          <ol className="divide-y divide-border">
            {questions.map((q, i) => (
              <li key={q.id} className="flex items-start justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">
                    {t("admission.quiz.progress", { current: i + 1, total: QUIZ_LENGTH })}
                  </p>
                  <p className="mt-1 text-base leading-snug text-foreground">{localized(q.scenario, lng)}</p>
                  <p className={cn("mt-1 text-base font-medium", answers[i] === null ? "text-destructive" : "text-foreground")}>
                    {answers[i] === null ? t("admission.quiz.noAnswer") : <bdi>{localized(q.options[answers[i]!], lng)}</bdi>}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="shrink-0"
                  onClick={() => {
                    setIndex(i);
                    setPhase("question");
                  }}
                >
                  {t("admission.quiz.change")}
                </Button>
              </li>
            ))}
          </ol>
          {error && (
            <p role="alert" className="mt-4 flex items-center gap-2 text-sm font-medium text-destructive">
              <CircleAlert className="size-4" aria-hidden="true" />
              {error}
            </p>
          )}
          <SaveFeedback className="mt-6" save={save} onRetry={submit} />
        </FlowScreen>
      </>
    );
  }

  /* ---------------------------------------------------------- question */
  const q = questions[index];
  const last = index === QUIZ_LENGTH - 1;
  const answer = answers[index];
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
            disabled={answer === null}
            onClick={() => (last ? setPhase("review") : setIndex(index + 1))}
          >
            {last ? t("admission.quiz.toReview") : t("common.continue")}
          </Button>
        }
        secondaryAction={
          index > 0 ? (
            <Button variant="ghost" size="lg" onClick={() => setIndex(index - 1)}>
              {t("admission.quiz.previous")}
            </Button>
          ) : undefined
        }
      >
        <p id="quiz-scenario" className="text-lg font-medium leading-relaxed text-foreground">
          {localized(q.scenario, lng)}
        </p>
        <OptionGroup
          className="mt-6"
          labelledBy="quiz-scenario"
          value={answer === null ? null : String(answer)}
          onChange={(v) => setAnswers((list) => list.map((a, i) => (i === index ? Number(v) : a)))}
          options={q.options.map((option, i) => ({ value: String(i), label: localized(option, lng) }))}
        />
      </FlowScreen>
    </>
  );
}
