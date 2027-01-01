import { Eye, EyeOff } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface Props {
  variable: EnvironmentVariable
  onChange: (value: string) => void
}

export default function EnvironmentVariableValue({ variable, onChange }: Props) {
  const [isRevealed, setIsRevealed] = useState(false)
  const isSecret = variable.type === "secret"
  const toggleLabel = isRevealed ? "Hide secret value" : "Show secret value"

  return (
    <div className="col-span-2 min-w-0 md:flex-1">
      <span className="mb-1 block text-caption text-color-muted md:hidden">
        Value
      </span>
      <div className="relative">
        <Input
          aria-label="Variable value"
          className={cn("h-11 font-mono md:h-8", isSecret && "pr-11 md:pr-9")}
          type={isSecret && !isRevealed ? "password" : "text"}
          autoComplete="off"
          spellCheck={false}
          placeholder="Value"
          value={variable.value}
          onChange={(event) => onChange(event.target.value)}
        />
        {isSecret && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-0.5 top-1/2 size-10 -translate-y-1/2 text-color-muted md:size-7"
            aria-label={toggleLabel}
            title={toggleLabel}
            onClick={() => setIsRevealed((previous) => !previous)}
          >
            {isRevealed ? <EyeOff /> : <Eye />}
          </Button>
        )}
      </div>
    </div>
  )
}
