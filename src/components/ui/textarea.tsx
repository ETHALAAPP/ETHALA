import * as React from "react"

import { cn } from "@/lib/utils"

import { useField, type FieldVariant } from "./field-variant"

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & { variant?: FieldVariant }

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ className, variant, ...props }, ref) => (
  <textarea ref={ref} className={cn(useField(variant), className)} {...props} />
))
Textarea.displayName = "Textarea"

export { Textarea }
