import { checkLocation, getCommune, normalizeCommuneId, normalizeWilayaId, wilayaOfPlace, wilayaPosition } from "./algeria";
import { ALGERIA_BOUNDARY } from "./algeria/boundary";
import { nearestWilaya } from "./algeria/positions";

export type LocationPoint = readonly [lat: number, lng: number];
export type PointMode = "gps" | "map";
/* ---------------------------------------------------------------------------
   ONE PLACE MODEL, for an owner, a sitter and the account's own settings.

     administrative   the wilaya, and the commune when it was given
     precise          the point, only because the person asked for exactly
                      that (`shared: "precise"`)

   `shared: "precise"` is a statement made on the screen that says who will
   see it. The `confirmed: true` points of ETHALA 1.1 meant something else
   and are never read as this one: they fall back to the administrative area.
   ------------------------------------------------------------------------ */
export type PublicLocation =
  | { mode: "administrative" }
  | { mode: PointMode; point: LocationPoint; shared: "precise" };
/** A place as a form holds it: `publicLocation` null until a way of giving it
    was chosen (a wilaya read from elsewhere, not yet confirmed here). */
export type GivenPlace = { wilayaCode: string | null; communeCode: string | null; publicLocation: PublicLocation | null };
export type Placed = {
  wilayaCode?: string | null;
  communeCode?: string | null;
  publicLocation?: PublicLocation | null;
};
export type PublicPoint = {
  point: LocationPoint;
  precision: "wilaya" | "commune" | "precise";
};

/** Natural Earth land boundary, independent of the map's camera or tile data. */
export function isInAlgeria([lat, lng]: LocationPoint): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 18 || lat > 38 || lng < -10 || lng > 13) return false;
  let inside = false;
  for (let i = 0, j = ALGERIA_BOUNDARY.length - 1; i < ALGERIA_BOUNDARY.length; j = i++) {
    const [x, y] = ALGERIA_BOUNDARY[i];
    const [prevX, prevY] = ALGERIA_BOUNDARY[j];
    if ((y > lat) !== (prevY > lat) && lng < ((prevX - x) * (lat - y)) / (prevY - y) + x) inside = !inside;
  }
  return inside;
}

// Natural Earth v5.1.2 1:10m Populated Places, DZA. Matched named town centres only.
const COMMUNE_POINTS: Partial<Record<string, LocationPoint>> = {
  blida: [36.4703, 2.8277], // town centre; the source point stood ~5 km south, in the hills
  bouira: [36.380478, 3.90001],
  chlef: [36.170414, 1.319961],
  constantine: [36.359989, 6.599948],
  djanet: [24.552906, 9.482253],
  djelfa: [34.679988, 3.250024],
  ghardaia: [32.489992, 3.669998],
  laghouat: [33.809989, 2.88002],
  medea: [36.270407, 2.770001],
  oran: [35.711948, -0.621919],
  reggane: [26.699984, 0.166646],
  setif: [36.180025, 5.39997],
  tamanrasset: [22.785003, 5.522805],
  tindouf: [27.674188, -8.147782],
  timimoun: [29.236522, 0.269999],
  "tizi-ouzou": [36.71171, 4.046144],
  touggourt: [33.099981, 6.059981],
  /* APPROXIMATE commune centres, compiled from general geographic knowledge
     like WILAYA_POSITIONS (not survey data; see KNOWN_GAPS): every commune of
     the wilaya of Alger, and El Khroub. A pin stands in its own commune
     instead of on the wilaya's chef-lieu. Other communes still fall back to
     their wilaya until a sourced dataset covers them. */
  "alger-centre": [36.7731, 3.0588], casbah: [36.781, 3.057], "bab-el-oued": [36.792, 3.05],
  "bologhine-ibnou-ziri": [36.797, 3.04], "rais-hamidou": [36.805, 3.017], "oued-koriche": [36.783, 3.043],
  "sidi-mhamed": [36.765, 3.055], "el-madania": [36.747, 3.065], "el-mouradia": [36.752, 3.048],
  "mohamed-belouzdad": [36.753, 3.077], "hussein-dey": [36.74, 3.095], kouba: [36.724, 3.083],
  "el-magharia": [36.728, 3.112], bachedjerah: [36.72, 3.113], bourouba: [36.713, 3.115],
  "el-harrach": [36.717, 3.137], "oued-smar": [36.71, 3.165], "bab-ezzouar": [36.72, 3.184],
  "dar-el-beida": [36.714, 3.212], mohammadia: [36.733, 3.145], "bordj-el-kiffan": [36.747, 3.193],
  "bordj-el-bahri": [36.79, 3.25], "el-marsa": [36.805, 3.235], "ain-taya": [36.793, 3.288],
  herraoua: [36.772, 3.32], reghaia: [36.738, 3.34], rouiba: [36.738, 3.283],
  hydra: [36.744, 3.03], "el-biar": [36.766, 3.033], "ben-aknoun": [36.759, 3.013],
  "bir-mourad-rais": [36.731, 3.05], birkhadem: [36.715, 3.05], "djasr-kasentina": [36.7, 3.08],
  "les-eucalyptus": [36.668, 3.13], baraki: [36.668, 3.095], "sidi-moussa": [36.606, 3.088],
  bouzareah: [36.79, 3.017], "beni-messous": [36.78, 2.97], "dely-ibrahim": [36.753, 2.984],
  "el-achour": [36.732, 2.993], draria: [36.717, 2.997], "baba-hassen": [36.7, 2.98],
  douira: [36.673, 2.945], khraissia: [36.668, 3.0], sehaoula: [36.696, 3.023],
  "ouled-chebel": [36.6, 2.99], "tessala-el-merdja": [36.63, 2.93], "bir-touta": [36.638, 3.0],
  "ouled-fayet": [36.733, 2.948], cheraga: [36.767, 2.959], "ain-benian": [36.795, 2.93],
  hammamet: [36.807, 2.973], staoueli: [36.753, 2.889], zeralda: [36.711, 2.842],
  souidania: [36.706, 2.91], rahmania: [36.68, 2.905], maalma: [36.68, 2.88],
  "el-khroub": [36.263, 6.693],
};

/** The exact point. `agreed` is the person's own choice on that screen. */
export function preciseLocation(point: LocationPoint, mode: PointMode, agreed: boolean): PublicLocation | null {
  return agreed && isInAlgeria(point) ? { mode, point: [point[0], point[1]], shared: "precise" } : null;
}

/** A place out of storage, or null when it is not one this build wrote. */
export function restorePublicLocation(value: unknown): PublicLocation | null {
  if (!value || typeof value !== "object") return null;
  const { mode, cell, point, shared } = value as Record<string, unknown>;
  if (mode === "administrative") return { mode };
  if (mode !== "gps" && mode !== "map") return null;
  if (cell !== undefined) return null; // Legacy areas contain no confirmed point.
  return Array.isArray(point) && point.length === 2 && typeof point[0] === "number" && typeof point[1] === "number"
    ? preciseLocation([point[0], point[1]], mode, shared === "precise")
    : null;
}

/** A form's place out of a draft: whole and coherent, or null. */
export function restoreGivenPlace(value: unknown): GivenPlace | null {
  if (!value || typeof value !== "object") return null;
  const { wilayaCode, communeCode, publicLocation } = value as Record<string, unknown>;
  const place = {
    wilayaCode: normalizeWilayaId(typeof wilayaCode === "string" ? wilayaCode : null),
    communeCode: normalizeCommuneId(typeof communeCode === "string" ? communeCode : null),
  };
  return checkLocation(place, { wilayaRequired: false }) ? null : { ...place, publicLocation: restorePublicLocation(publicLocation) };
}

/** The account's own place, the one Paramètres › Localisation shows. */
export const accountPlace = (account: { wilayaId: string | null; communeId: string | null; location?: PublicLocation | null } | null): GivenPlace => ({
  wilayaCode: account?.wilayaId ?? null,
  communeCode: account?.communeId ?? null,
  publicLocation: account?.location ?? null,
});

/** The same place, offered as the start of a form that will show it to other
    people: « exact » was agreed for the settings, never for them. */
export function suggestedPlace(account: Parameters<typeof accountPlace>[0]): GivenPlace {
  const place = accountPlace(account);
  const exact = place.publicLocation;
  return exact && "point" in exact ? { ...place, publicLocation: { mode: "administrative" } } : place;
}

export function publicPoint(place: Placed): PublicPoint | null {
  const value = place.publicLocation;
  if (value && value.mode !== "administrative") {
    if (value.shared === "precise" && isInAlgeria(value.point)) {
      return { point: value.point, precision: "precise" };
    }
  }
  /* Without an exact point, a place stands in its commune whenever one was
     given (and belongs to the wilaya), in both spaces and for every record;
     only a place with no known commune centre falls back to the wilaya. */
  const wilaya = wilayaOfPlace(place);
  if (place.communeCode && getCommune(place.communeCode)?.wilayaId === wilaya) {
    const point = COMMUNE_POINTS[place.communeCode];
    if (point && isInAlgeria(point)) return { point, precision: "commune" };
  }
  const point = wilayaPosition(wilaya);
  return point && isInAlgeria(point) ? { point, precision: "wilaya" } : null;
}

/** Only points confirmed for this context are shared. */
export function sharedPoint(place: Placed): PublicPoint | null {
  return place.publicLocation && place.publicLocation.mode !== "administrative" ? publicPoint(place) : null;
}

export function pointWilaya(point: LocationPoint): string | null {
  // This is a reference label, not administrative containment.
  return isInAlgeria(point) ? nearestWilaya(point[0], point[1], Infinity) : null;
}
