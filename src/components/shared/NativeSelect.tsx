import { forwardRef, type SelectHTMLAttributes } from "react";

import { useField, type FieldVariant } from "@/components/ui/field-variant";
import { cn } from "@/lib/utils";

/* The phone's own picker (a wheel on iOS, a sheet on Android) is the
   fastest control for a short closed list — an age, an animal, a breed. It is
   a field like the others; its arrow is drawn in `.field` (src/index.css). */
const NativeSelect = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { variant?: FieldVariant }>(function NativeSelect(
  { className, variant, ...props },
  ref,
) {
  return <select ref={ref} className={cn(useField(variant), className)} {...props} />;
});

export default NativeSelect;
