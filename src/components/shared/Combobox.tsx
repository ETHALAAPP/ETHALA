import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useField, type FieldVariant } from "@/components/ui/field-variant";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type ComboboxOption = {
  value: string;
  label: string;
  /** Other spellings this option should be findable by — the same place in
      another language, an alternative transliteration. Never displayed. */
  keywords?: string[];
};

/**
 * A searchable single-choice field.
 *
 * Why this exists rather than a `Select`: Algeria has 69 wilayas and Tizi Ouzou
 * alone has 67 communes. A native option list that long is a scroll hunt on a
 * phone, and it asks the user to already know how ETHALA spells a place. §32 is
 * explicit that a long administrative list is a searchable combobox.
 *
 * The search is folded, not literal — see `foldForSearch` in
 * `src/data/algeria`. Someone looking for "Béjaïa" types "bejaia"; someone
 * typing Arabic may leave out the harakat, and alef has several forms that
 * different keyboards reach with different effort. Matching raw strings would
 * make the field usable only by people who already know the exact spelling,
 * which is the opposite of what searching is for.
 *
 * Accessibility comes from Radix Popover plus cmdk: the listbox is a real
 * listbox, arrow keys and Home/End work, typing filters, Escape closes and
 * focus returns to the trigger. The trigger is a button carrying the field's
 * label and description, so it announces like the form control it replaces.
 */
export default function Combobox({
  id,
  labelledBy,
  describedBy,
  invalid,
  triggerRef,
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyLabel,
  disabled = false,
  /** Folds a query and a candidate to a comparable form. Injected rather than
      imported so this component stays a generic control and the geography
      module keeps its own normalisation rules. */
  fold,
  variant,
  className,
}: {
  id?: string;
  labelledBy?: string;
  describedBy?: string;
  invalid?: boolean;
  triggerRef?: React.Ref<HTMLButtonElement>;
  value: string | null;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  placeholder: string;
  searchPlaceholder: string;
  emptyLabel: string;
  disabled?: boolean;
  fold: (value: string) => string;
  variant?: FieldVariant;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const field = useField(variant);
  const selected = options.find((o) => o.value === value) ?? null;

  return (
    /* Modal: inside a sheet or dialog, the list opens in a portal outside it,
       and the sheet's scroll lock would freeze it. A modal popover takes the
       lock over while it is open, so its own list scrolls (wheel and touch). */
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          ref={triggerRef}
          role="combobox"
          aria-expanded={open}
          aria-labelledby={labelledBy && id ? `${labelledBy} ${id}` : labelledBy}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          className={cn(
            field,
            className,
          )}
        >
          {/* The chosen place wraps: « Je préfère ne pas le préciser » or a long
              commune is never cut at 320px. */}
          <span className={cn("min-w-0 break-words", !selected && "font-normal text-muted-foreground")}>
            {selected ? selected.label : placeholder}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      {/* Matched to the trigger's width so the list never opens narrower than
          the longest place name it contains. */}
      <PopoverContent shield className="w-[--radix-popover-trigger-width] overflow-hidden p-0" align="start">
        <Command
          filter={(candidate, search, keywords) => {
            const needle = fold(search);
            if (!needle) return 1;
            const hay = fold([candidate, ...(keywords ?? [])].join(" "));
            return hay.includes(needle) ? 1 : 0;
          }}
        >
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyLabel}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.label}
                  keywords={option.keywords}
                  onSelect={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                >
                  {/* Slot always reserved, so filtering never shifts the list
                      sideways under the pointer. */}
                  <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center">
                    {option.value === value && <Check className="size-4 text-primary" />}
                  </span>
                  <span className="ms-2 min-w-0 flex-1 truncate">{option.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
