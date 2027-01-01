import { Globe } from "lucide-react"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

const NO_ENVIRONMENT = "none"

interface Props {
  environments: Environment[]
  value: string
  onChange: (id: string) => void
  allowNone?: boolean
  disabled?: boolean
  compact?: boolean
}

export default function EnvironmentSelect({
  environments,
  value,
  onChange,
  allowNone = false,
  disabled,
  compact = false,
}: Props) {
  const groups = [
    {
      label: "My environments",
      environments: environments.filter((item) => item.kind !== "collection"),
    },
    {
      label: "Collection variables",
      environments: environments.filter((item) => item.kind === "collection"),
    },
  ]

  const selectedValue = (
    <SelectValue
      placeholder={
        environments.length ? "Select environment" : "No environments"
      }
    >
      {compact && allowNone && !value ? "None" : undefined}
    </SelectValue>
  )

  return (
    <Select
      value={allowNone && !value ? NO_ENVIRONMENT : value}
      onValueChange={(id) => onChange(id === NO_ENVIRONMENT ? "" : id)}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label="Environment"
        className={cn(
          "w-48 min-w-0 max-w-full *:data-[slot=select-value]:min-w-0",
          compact &&
            "w-44 gap-2 py-1 hover:bg-surface-subtle data-[state=open]:border-ring",
        )}
      >
        {compact ? (
          <span className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-md bg-action-primary/10 text-color-accent"
            >
              <Globe className="size-3.5" />
            </span>
            <span className="grid min-w-0 text-left">
              <span
                aria-hidden="true"
                className="text-[11px] leading-3 font-medium text-color-secondary"
              >
                Environment
              </span>
              <span className="truncate text-sm leading-4 font-semibold">
                {selectedValue}
              </span>
            </span>
          </span>
        ) : (
          selectedValue
        )}
      </SelectTrigger>
      <SelectContent
        position="popper"
        className="w-(--radix-select-trigger-width)"
      >
        {allowNone && (
          <SelectGroup>
            <SelectItem value={NO_ENVIRONMENT}>No environment</SelectItem>
          </SelectGroup>
        )}
        {groups
          .filter((group) => group.environments.length > 0)
          .map((group) => (
            <SelectGroup key={group.label}>
              <SelectLabel>{group.label}</SelectLabel>
              {group.environments.map((environment) => (
                <SelectItem
                  key={environment.id}
                  value={environment.id}
                  className="*:[span]:last:min-w-0"
                >
                  <span className="truncate" title={environment.name}>
                    {environment.name}
                  </span>
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
      </SelectContent>
    </Select>
  )
}
