import RequestFieldDragHandle from "@/components/RequestFieldDragHandle"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Sortable,
  SortableContent,
  SortableItem,
} from "@/components/ui/sortable"
import type { RequestPathParameter } from "@/lib/requestPathParameters"

interface Props {
  parameters: RequestPathParameter[]
  onChange: (name: string, value: string) => void
  onReorder: (names: string[]) => void
}

export default function RequestPathParameters({
  parameters,
  onChange,
  onReorder,
}: Props) {
  return (
    <Card className="mt-4 bg-surface">
      <CardHeader>
        <CardTitle className="text-section-title font-semibold">
          Path parameters
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Sortable
          value={parameters}
          getItemValue={(parameter) => parameter.name}
          getItemLabel={(parameter) => parameter.name}
          onValueChange={(ordered) =>
            onReorder(ordered.map(({ name }) => name))
          }
        >
          <SortableContent className="space-y-3">
            {parameters.map(({ name, value, description }) => (
              <SortableItem
                key={name}
                value={name}
                className="relative flex items-start gap-2 rounded-md border border-border-subtle bg-surface-subtle p-2 data-dragging:z-10 data-dragging:border-ring data-dragging:shadow-md"
              >
                <RequestFieldDragHandle
                  label={name}
                  disabled={parameters.length < 2}
                />
                <label className="grid min-w-0 flex-1 items-start gap-2 md:grid-cols-2">
                  <span className="min-w-0 wrap-break-word px-1 text-sm md:py-1.5">
                    <span className="font-mono">{name}</span>
                    {description && (
                      <span className="mt-1 block text-caption text-color-muted">
                        {description}
                      </span>
                    )}
                  </span>
                  <Input
                    aria-label={name}
                    placeholder="Value"
                    className="h-11 md:h-8"
                    value={value}
                    onChange={(event) => onChange(name, event.target.value)}
                  />
                </label>
              </SortableItem>
            ))}
          </SortableContent>
        </Sortable>
      </CardContent>
    </Card>
  )
}
