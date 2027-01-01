import { Trash2 } from "lucide-react"

import RequestFieldDragHandle from "@/components/RequestFieldDragHandle"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  Sortable,
  SortableContent,
  SortableItem,
} from "@/components/ui/sortable"
import type { useRequestFields } from "@/hooks/useRequestFields"
import { cn } from "@/lib/utils"

type Props = Pick<
  ReturnType<typeof useRequestFields>,
  "fields" | "removeField" | "updateField"
> & {
  fieldName: string
  onReorder?: (fields: RequestField[]) => void
}

export default function RequestFieldRows({
  fields,
  removeField,
  updateField,
  fieldName,
  onReorder,
}: Props) {
  const headingClassName = cn(
    "min-w-0 flex-1",
    (fieldName === "parameter" || fieldName === "header") && "-translate-x-1",
  )

  const rows = fields.map((field) => {
    const row = (
      <div
        key={field.id}
        className="relative grid grid-cols-2 md:flex md:items-center gap-3 md:gap-2 p-3 md:p-2 bg-surface-subtle border border-border-subtle rounded-md data-dragging:z-10 data-dragging:border-ring data-dragging:shadow-md"
      >
        <div
          className={cn(
            "flex items-center gap-2 shrink-0",
            onReorder && "md:w-15",
          )}
        >
          {onReorder && (
            <RequestFieldDragHandle
              label={field.key || fieldName}
              disabled={fields.length < 2}
            />
          )}
          <label className="flex h-11 items-center gap-2 md:h-auto md:w-5 shrink-0">
            <Checkbox
              className="size-5 md:size-4"
              aria-label={`Enable ${fieldName}`}
              checked={field.enabled}
              onCheckedChange={(checked) =>
                updateField(field.id, "enabled", checked === true)
              }
            />
            <span className="text-caption text-color-muted md:sr-only">
              Enabled
            </span>
          </label>
        </div>
        <label className="col-span-2 min-w-0 md:flex-1">
          <span className="mb-1 block text-caption text-color-muted md:hidden">
            Key
          </span>
          <Input
            className="h-11 md:h-8"
            aria-label={`${fieldName} key`}
            placeholder="Key"
            value={field.key}
            onChange={(event) =>
              updateField(field.id, "key", event.target.value)
            }
          />
        </label>
        <label className="col-span-2 min-w-0 md:flex-1">
          <span className="mb-1 block text-caption text-color-muted md:hidden">
            Value
          </span>
          <Input
            className="h-11 md:h-8"
            aria-label={`${fieldName} value`}
            placeholder="Value"
            value={field.value}
            onChange={(event) =>
              updateField(field.id, "value", event.target.value)
            }
          />
        </label>
        <label className="col-span-2 min-w-0 md:flex-1">
          <span className="mb-1 block text-caption text-color-muted md:hidden">
            Description
          </span>
          <Input
            className="h-11 md:h-8"
            aria-label={`${fieldName} description`}
            placeholder="Description"
            value={field.description}
            onChange={(event) =>
              updateField(field.id, "description", event.target.value)
            }
          />
        </label>
        <Button
          variant="ghost"
          size="icon"
          className="col-start-2 row-start-1 h-11 w-11 shrink-0 justify-self-end hover:bg-destructive/12 md:h-8 md:w-8 dark:hover:bg-destructive/18"
          aria-label={`Delete ${fieldName}`}
          onClick={() => removeField(field.id)}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    )

    return onReorder ? (
      <SortableItem key={field.id} value={field.id} asChild>
        {row}
      </SortableItem>
    ) : (
      row
    )
  })

  return (
    <>
      <div className="hidden md:flex items-center gap-2 p-2 text-caption text-color-muted">
        <div className={cn("shrink-0", onReorder ? "w-15" : "w-5")}>
          <span className="sr-only">Enabled</span>
        </div>
        <div className={headingClassName}>Key</div>
        <div className={headingClassName}>Value</div>
        <div className={headingClassName}>Description</div>
        <div className="w-8 shrink-0" />
      </div>

      {onReorder ? (
        <Sortable
          value={fields}
          onValueChange={onReorder}
          getItemValue={(field) => field.id}
          getItemLabel={(field) => field.key || fieldName}
        >
          <SortableContent className="space-y-3">{rows}</SortableContent>
        </Sortable>
      ) : (
        rows
      )}
    </>
  )
}
