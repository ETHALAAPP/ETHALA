import { useTranslation } from "react-i18next";
import { RateBadge } from "@/components/explore/SitterBadges";
import OptionGroup from "@/components/shared/OptionGroup";
import DateRangeField from "@/components/shared/DateRangeField";
import { useAppLocale } from "@/hooks/use-locale";
import { formatDateRange } from "@/utils/dates";
import { formatList } from "@/utils/format";
import type { useRequestWhen } from "@/hooks/use-request-when";

export default function RequestFields({ when }: { when: ReturnType<typeof useRequestWhen> }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { sitter, sitterName, careType, period, choose, setDates, offers, feedback, upcoming, careRef, datesRef, endRef } = when;
  return (
    <>
      <div>
        <p id="when-care-label" className="mb-3 text-sm font-medium text-foreground">
          {t("need.care.careLabel")}
        </p>
        <OptionGroup
          labelledBy="when-care-label"
          groupRef={careRef}
          value={careType}
          onChange={choose}
          options={offers.map((c) => ({
            value: c,
            label: t(`care.${c}`),
            badge: <RateBadge sitter={sitter} service={c} primary={c === (careType ?? offers[0])} />,
          }))}
        />
      </div>

      <DateRangeField
        unavailable={upcoming}
        singleDay={careType === "walk"}
        value={period}
        requireEndSelection
        onChange={setDates}
        feedback={feedback}
        endRef={endRef}
        singleLabel={t("need.care.dateLabel")}
        startLabel={t("need.care.startLabel")}
        endLabel={t("need.care.endLabel")}
        help={
          upcoming.length > 0
            ? t("request.when.unavailableHelp", {
                sitter: sitterName,
                periods: formatList(
                  upcoming.map((u) => formatDateRange(u, lng)),
                  lng,
                ),
              })
            : undefined
        }
        startRef={datesRef}
      />
    </>
  );
}
