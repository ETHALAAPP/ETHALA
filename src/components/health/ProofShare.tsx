import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

import { HeartTextClipboard } from "@/components/icons/symbols";
import { Button } from "@/components/ui/button";
import type { HealthDocument } from "@/data/health";
import type { Pet } from "@/data/pets";
import { cn } from "@/lib/utils";
import { isolate } from "@/utils/format";

import { DocumentList } from "./RecordLists";

/**
 * The owner's side: a sitter who requires a vaccination proof is asking for
 * it before committing. The owner shares ONE document of the record with
 * that sitter — the rest of the record stays closed until the care is
 * confirmed (`care-access.ts`).
 */
export function ProofShareControl({ pet, sitterName, sharedId, onShare, heading: Heading = "h2", className }: {
  pet: Pet | null;
  sitterName: string;
  sharedId: string | undefined;
  onShare: (documentId: string | null) => void;
  heading?: "h2" | "h3";
  className?: string;
}) {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const name = isolate(sitterName);
  const documents = pet?.health.documents ?? [];
  const shared = documents.find((d) => d.id === sharedId) ?? null;

  return (
    <section data-proof-share={shared ? "shared" : "none"} className={cn("rounded-2xl bg-secondary/60 p-4 md:p-5", className)}>
      <Heading className="flex items-start gap-2 text-ui font-semibold text-foreground">
        <HeartTextClipboard className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {t("proofShare.title")}
      </Heading>
      <p className="mt-1 text-sm text-muted-foreground">{t("proofShare.body", { name })}</p>
      {!pet ? null : documents.length === 0 ? (
        <p className="mt-3 text-sm text-foreground">
          {t("proofShare.none")}{" "}
          <Link className="font-medium text-primary underline-offset-4 hover:underline" to={`/owner/pets/${pet.id}?next=${encodeURIComponent(pathname + search)}`}>
            {t("proofShare.addDocument", { pet: isolate(pet.name) })}
          </Link>
        </p>
      ) : (
        <>
          <p role="status" className="mt-3 text-sm font-medium text-foreground">
            {shared ? t("proofShare.sharedWith", { name, document: isolate(shared.name || t("health.document")) }) : t("proofShare.choose")}
          </p>
          <div className="mt-1">
            <DocumentList
              documents={documents}
              action={(doc, docName) =>
                doc.id === sharedId ? (
                  <Button type="button" variant="ghost" size="sm" aria-label={t("proofShare.stopFor", { document: docName })} onClick={() => onShare(null)}>
                    {t("proofShare.stop")}
                  </Button>
                ) : (
                  <Button type="button" variant="outline" size="sm" aria-label={t("proofShare.shareFor", { document: docName, name })} onClick={() => onShare(doc.id)}>
                    {t("proofShare.share")}
                  </Button>
                )
              }
            />
          </div>
        </>
      )}
    </section>
  );
}

/** The sitter's side: the one document the owner shared, before deciding. */
export function SharedProof({ document, className }: { document: HealthDocument; className?: string }) {
  const { t } = useTranslation();
  return (
    <div data-shared-proof="" className={className}>
      <p className="text-ui font-semibold text-foreground">{t("proofShare.receivedTitle")}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t("proofShare.receivedBody")}</p>
      <div className="mt-1">
        <DocumentList documents={[document]} />
      </div>
    </div>
  );
}
