import { GripVertical } from "lucide-react"

import { Button } from "@/components/ui/button"
import { SortableItemHandle } from "@/components/ui/sortable"

interface Props {
  label: string
  disabled: boolean
}

export default function RequestFieldDragHandle({ label, disabled }: Props) {
  return (
    <SortableItemHandle asChild disabled={disabled}>
      <Button
        variant="ghost"
        size="icon"
        className="touch-none text-color-muted"
        aria-label={`Reorder ${label}`}
        title={`Reorder ${label}`}
      >
        <GripVertical />
      </Button>
    </SortableItemHandle>
  )
}
