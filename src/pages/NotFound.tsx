import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

import { MappinSlash } from "@/components/icons/symbols";
import EmptyState from "@/components/shared/EmptyState";
import BackButton from "@/components/shared/BackButton";
import { Button } from "@/components/ui/button";

/**
 * An address that resolves to nothing.
 *
 * Distinct from `NotAvailable`, which is for routes that exist but are not
 * part of this demonstration. Keeping the two apart means neither has to lie
 * about the other.
 */
export default function NotFound() {
  const { t } = useTranslation();
  const location = useLocation();

  useEffect(() => {
    /* Kept from the original: useful when someone reports a broken link. */
    console.warn("404:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="container pb-6 pt-2 md:pb-10 md:pt-3">
      <Helmet>
        <title>
          {t("common.appName")} — {t("notFound.title")}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div className="mx-auto max-w-[720px]">
        <BackButton fallback="/" />
        <EmptyState
          page
          headingLevel="h1"
          icon={MappinSlash}
          title={t("notFound.title")}
          body={t("notFound.body")}
          action={
            <Button asChild>
              <Link to="/">{t("notAvailable.home")}</Link>
            </Button>
          }
        />
      </div>
    </div>
  );
}
