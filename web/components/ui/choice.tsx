"use client"

import { Select } from "@base-ui/react/select"
import { Check, ChevronDown } from "lucide-react"

/** A drop-down set inside a sentence, so changing the question reads as editing it. */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: [T, string][]
  onChange: (value: T) => void
}) {
  return (
    <Select.Root
      value={value}
      onValueChange={(next) => next !== null && onChange(next as T)}
      items={options.map(([option, name]) => ({ value: option, label: name }))}
      modal={false}
    >
      <Select.Trigger
        aria-label={label}
        className="raised group/choice inline-flex h-11 cursor-pointer items-center gap-2 px-4 align-middle leading-none font-semibold outline-none"
      >
        <Select.Value />
        <ChevronDown
          className="size-4 text-muted-foreground transition-transform duration-200 group-data-popup-open/choice:rotate-180"
          aria-hidden
        />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner sideOffset={10} align="start" alignItemWithTrigger={false} className="z-50">
          <Select.Popup className="menu-popup floating min-w-[max(12rem,var(--anchor-width))] rounded-3xl p-2 text-base font-semibold text-foreground outline-none">
            <Select.List>
              {options.map(([option, name], index) => (
                <Select.Item
                  key={option}
                  value={option}
                  style={{ "--i": index } as React.CSSProperties}
                  className="row arrive flex h-11 cursor-pointer items-center justify-between gap-6 px-3.5 select-none"
                >
                  <Select.ItemText>{name}</Select.ItemText>
                  <Select.ItemIndicator>
                    <Check className="size-4 text-brand" strokeWidth={2.5} aria-hidden />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  )
}
