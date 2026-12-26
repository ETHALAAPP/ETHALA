import { createContext, useContext, type ReactNode } from "react";

/** `outline`: something is filled in (forms). `soft`: something is looked for
    or said (search, filters, messages). The rule and the look: `.field` in
    src/index.css. */
export type FieldVariant = "outline" | "soft";

const Variant = createContext<FieldVariant>("outline");

/** Every field inside takes this variant: a panel of filters, a conversation. */
export function FieldVariantProvider({ value, children }: { value: FieldVariant; children: ReactNode }) {
  return <Variant.Provider value={value}>{children}</Variant.Provider>;
}

/** The classes of a field here, or of the variant asked for. */
export function useField(variant?: FieldVariant) {
  const around = useContext(Variant);
  return (variant ?? around) === "soft" ? "field field-soft" : "field";
}
