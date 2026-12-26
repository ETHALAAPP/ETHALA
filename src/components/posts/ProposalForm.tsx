import { useState } from "react";
import { useTranslation } from "react-i18next";

import { FieldShell } from "@/components/shared/fields";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { rateFor } from "@/data/offer";
import { PROPOSAL_MESSAGE_MAX, type CarePost } from "@/data/publications";
import { CARE_UNIT_KEY, type SitterProfile } from "@/data/types";
import { useDraftField } from "@/hooks/use-form-draft";
import { useAppLocale } from "@/hooks/use-locale";
import { useSave } from "@/hooks/use-save";
import { formatDZD } from "@/utils/format";

/**
 * « Proposer mes services » (Nidz 1.7 §14.2) — a short message, the rate the
 * sitter already declared for this service, and one action, in the panel
 * beside the request it answers (ETHALA 2.0).
 *
 * Proposing is not accepting a booking and asks for no payment: it tells the
 * owner « I am interested », and the owner decides. The id is minted once so
 * a double tap is one proposal, and the reducer refuses a second live
 * proposal from the same sitter on the same post.
 */
export default function ProposalForm({ post, profile, onSent }: { post: CarePost; profile: SitterProfile; onSent: () => void }) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const scope = `proposal-${post.id}`;
  const save = useSave({ scope });
  const [message, setMessage] = useDraftField<string>(scope, "message", () => "");
  const [id] = useState(() => `proposal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`);
  const rate = rateFor(profile, [post.careType]);

  const submit = () => {
    const saved = save.save({
      type: "addProposal",
      proposal: {
        id,
        postId: post.id,
        sitterId: profile.id,
        createdAt: new Date().toISOString(),
        message: message.trim().slice(0, PROPOSAL_MESSAGE_MAX),
        displayedRate: rate ? { amount: rate.amount, careType: rate.careType } : null,
        status: "pending",
        respondedAt: null,
        simulated: false,
      },
    });
    if (saved) onSent();
  };

  return (
    <form className="grid gap-5" onSubmit={(event) => { event.preventDefault(); submit(); }}>
      <p className="text-sm text-muted-foreground">{t("propose.intro", { name: post.ownerName })}</p>
      <DraftNotice save={save} className="mt-0" />
      <FieldShell label={t("propose.messageLabel")} help={t("propose.messageHelp")}>
        {({ id: field, describedBy }) => (
          <Textarea
            variant="soft"
            id={field}
            rows={5}
            maxLength={PROPOSAL_MESSAGE_MAX}
            value={message}
            placeholder={t("propose.messagePlaceholder")}
            aria-describedby={describedBy}
            onChange={(event) => setMessage(event.target.value)}
          />
        )}
      </FieldShell>
      <dl className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <dt className="text-sm text-muted-foreground">{t("propose.rateTitle")}</dt>
        <dd className="text-ui font-semibold tabular-nums text-foreground">
          {rate ? `${formatDZD(rate.amount, locale)} / ${t(CARE_UNIT_KEY[rate.careType])}` : t("propose.noRate")}
        </dd>
      </dl>
      <SaveFeedback save={save} onRetry={submit} />
      <Button type="submit" size="lg" className="w-full">{t("propose.submit")}</Button>
    </form>
  );
}
