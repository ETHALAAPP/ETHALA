import * as React from "react"

import { cn } from "@/lib/utils"

import { useField, type FieldVariant } from "./field-variant"

type InputProps = React.ComponentProps<"input"> & { variant?: FieldVariant }

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, variant, ...props }, ref) => (
  <input ref={ref} className={cn(useField(variant), className)} {...props} />
))
Input.displayName = "Input"

/** An input with what belongs to its value beside it, in the same field: a
    currency, a unit, a country's prefix. Read by assistive technology from the
    field's label and help, so the mark itself is decorative. */
const AffixInput = React.forwardRef<HTMLInputElement, InputProps & { start?: React.ReactNode; end?: React.ReactNode }>(
  ({ className, variant, start, end, ...props }, ref) => {
    const mark = "shrink-0 text-base text-muted-foreground"
    return (
      <div dir={props.dir} className={cn(useField(variant), className)} onPointerDown={(e) => {
        /* A press on the mark is a press on the field. */
        if (e.target instanceof HTMLInputElement) return
        e.preventDefault()
        e.currentTarget.querySelector("input")?.focus()
      }}>
        {start && <span aria-hidden="true" className={mark}>{start}</span>}
        <input ref={ref} {...props} />
        {end && <span aria-hidden="true" className={mark}>{end}</span>}
      </div>
    )
  }
)
AffixInput.displayName = "AffixInput"

export { AffixInput, Input }
