import { useId } from "react";
import { useTranslation } from "react-i18next";

import { PALETTE } from "@/lib/palette";
import { cn } from "@/lib/utils";
import type { Specimen as SpecimenData, SyntheticFace } from "@/data/identity-specimens";

/* ---------------------------------------------------------------------------
   A FICTIONAL SPECIMEN, DRAWN — NEVER A PHOTOGRAPH, NEVER A REAL LAYOUT.

   ETHALA 1.2 simulates the identity step without capturing, uploading or
   storing anything sensitive. What the sitter « selects » is one of these
   drawings, identified by an id; the drawing is made here every time.

   Deliberately generic: a card, a passport page or a portrait in the app's own
   palette, with grey bars where text would be, a synthetic face made of
   shapes, and the words « SPÉCIMEN FICTIF » across it. It imitates no real
   Algerian document — no emblem, no official wording, no number format — so
   it can never be mistaken for, or reused as, one.
   ------------------------------------------------------------------------ */

const SKIN = { a: PALETTE.softAmber, b: PALETTE.darkAmber } as const;
const HAIR = { a: PALETTE.pureBlack, b: PALETTE.deepShadowTeal } as const;

/** A synthetic face: shapes only. `a` and `b` differ enough for the manual
    comparison to have something to find. */
function Face({ face, x, y, size }: { face: SyntheticFace; x: number; y: number; size: number }) {
  const s = size / 100;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect width="100" height="100" rx="8" fill={PALETTE.neutralPressed} />
      {/* shoulders */}
      <path d="M12 100c4-22 20-32 38-32s34 10 38 32Z" fill={face === "a" ? PALETTE.deepTeal : PALETTE.goldenAmber} />
      {/* neck and head */}
      <rect x="42" y="56" width="16" height="16" rx="5" fill={SKIN[face]} />
      <ellipse cx="50" cy="42" rx="18" ry="22" fill={SKIN[face]} />
      {face === "a" ? (
        <path d="M31 40c0-16 9-24 19-24s19 8 19 24c-3-8-9-12-19-12s-16 4-19 12Z" fill={HAIR.a} />
      ) : (
        <>
          <path d="M30 46c-2-20 8-31 20-31s22 11 20 31c-4-12-9-17-20-17s-16 5-20 17Z" fill={HAIR.b} />
          <rect x="35" y="40" width="30" height="7" rx="3.5" fill="none" stroke={PALETTE.pureBlack} strokeWidth="2" />
        </>
      )}
      <circle cx="43" cy="43" r="1.8" fill={PALETTE.pureBlack} />
      <circle cx="57" cy="43" r="1.8" fill={PALETTE.pureBlack} />
      <path d="M45 53c3 2 7 2 10 0" stroke={PALETTE.pureBlack} strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </g>
  );
}

const Bars = ({ x, y, widths }: { x: number; y: number; widths: number[] }) => (
  <g>
    {widths.map((w, i) => (
      <rect key={i} x={x} y={y + i * 14} width={w} height="7" rx="3.5" fill={PALETTE.pureBlack} opacity={i === 0 ? 0.55 : 0.28} />
    ))}
  </g>
);

export default function Specimen({
  specimen,
  className,
  label,
}: {
  specimen: SpecimenData;
  className?: string;
  /** The accessible name; defaults to the specimen's kind and side. */
  label?: string;
}) {
  const { t, i18n } = useTranslation();
  const blurId = useId();
  const watermark = t("admission.identity.watermark");
  const isSelfie = specimen.slot === "selfie";
  const isPassport = specimen.documentType === "passport";
  const rtl = i18n.dir(i18n.language) === "rtl";
  const name =
    label ??
    (isSelfie
      ? t("admission.identity.selfieAlt", { face: specimen.face.toUpperCase() })
      : t("admission.identity.documentAlt", {
          document: t(`admission.identity.type.${specimen.documentType}`),
          side: t(`admission.identity.slot.${specimen.slot}`),
        }));

  const width = 320;
  const height = isSelfie ? 320 : isPassport ? 228 : 202;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={name}
      className={cn("block h-auto w-full select-none", className)}
    >
      <defs>
        <filter id={blurId}>
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
      </defs>
      <g filter={specimen.quality === "blurred" ? `url(#${blurId})` : undefined}>
        {isSelfie ? (
          <>
            <rect width={width} height={height} rx="18" fill={PALETTE.neutralHover} />
            <Face face={specimen.face} x={40} y={40} size={240} />
          </>
        ) : isPassport ? (
          <>
            <rect width={width} height={height} rx="12" fill={PALETTE.neutralPressed} />
            <rect x="0" y="0" width={width} height="30" rx="12" fill={PALETTE.deepTeal} />
            <rect x="0" y="18" width={width} height="12" fill={PALETTE.deepTeal} />
            <rect x="16" y="11" width="120" height="8" rx="4" fill={PALETTE.white} opacity="0.85" />
            <Face face={specimen.face} x={16} y={44} size={96} />
            <Bars x={128} y={50} widths={[150, 120, 96, 136, 80]} />
            <rect x="16" y="168" width={width - 32} height="44" rx="6" fill={PALETTE.neutralHover} />
            <text x="24" y="186" fontSize="10" fontFamily="ui-monospace, monospace" fill={PALETTE.pureBlack} opacity="0.6">
              {"P<SPECIMEN<<FICTIF<<<<<<<<<<<<<<<<<<<"}
            </text>
            <text x="24" y="202" fontSize="10" fontFamily="ui-monospace, monospace" fill={PALETTE.pureBlack} opacity="0.6">
              {"0000000000<0XXX0000000<<<<<<<<<<<<<<0"}
            </text>
          </>
        ) : specimen.slot === "front" ? (
          <>
            <rect width={width} height={height} rx="14" fill={specimen.documentType === "drivingLicence" ? PALETTE.pastelSage : PALETTE.warmBeige} />
            <rect x="0" y="0" width={width} height="34" rx="14" fill={specimen.documentType === "drivingLicence" ? PALETTE.deepTeal : PALETTE.darkAmber} />
            <rect x="0" y="20" width={width} height="14" fill={specimen.documentType === "drivingLicence" ? PALETTE.deepTeal : PALETTE.darkAmber} />
            <rect x="16" y="13" width="140" height="8" rx="4" fill={PALETTE.white} opacity="0.85" />
            <Face face={specimen.face} x={16} y={48} size={104} />
            <Bars x={136} y={56} widths={[150, 112, 132, 90]} />
            <rect x="136" y="150" width="96" height="22" rx="4" fill="none" stroke={PALETTE.pureBlack} strokeOpacity="0.3" />
          </>
        ) : (
          <>
            <rect width={width} height={height} rx="14" fill={specimen.documentType === "drivingLicence" ? PALETTE.pastelSage : PALETTE.warmBeige} />
            <Bars x={20} y={26} widths={[220, 180, 200, 140, 190, 120]} />
            <rect x="20" y="124" width={width - 40} height="50" rx="6" fill={PALETTE.white} />
            {Array.from({ length: 34 }, (_, i) => (
              <rect key={i} x={28 + i * 7.6} y="132" width={i % 3 === 0 ? 3 : 1.6} height="34" fill={PALETTE.pureBlack} opacity="0.45" />
            ))}
          </>
        )}
      </g>
      {/* ETHALA 1.5 (ADM-R06): the expiry sits in the header band, outside the
          blur and clear of the stamp — it used to run under it. */}
      {specimen.expiresOn && !isSelfie && (isPassport || specimen.slot === "front") && (
        <text
          x={width - 16}
          y={isPassport ? 20 : 22}
          fontSize="11"
          fontWeight="600"
          fill={PALETTE.white}
          fontFamily="inherit"
          direction={rtl ? "rtl" : "ltr"}
          textAnchor={rtl ? "start" : "end"}
        >
          {t("admission.identity.expires", { date: specimen.expiresOn })}
        </text>
      )}
      {/* The watermark sits outside the blur, so a degraded specimen still
          says what it is. */}
      <g transform={`translate(${width / 2} ${height / 2}) rotate(-18)`} pointerEvents="none">
        <rect x="-128" y="-17" width="256" height="34" rx="17" fill={PALETTE.white} />
        <text
          x="0"
          y="6"
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          letterSpacing={i18n.language === "ar" ? 0 : 1.5}
          fill={PALETTE.darkAmber}
          fontFamily="inherit"
        >
          {watermark}
        </text>
      </g>
    </svg>
  );
}
