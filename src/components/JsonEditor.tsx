import { json } from "@codemirror/lang-json"
import { tags } from "@lezer/highlight"
import { createTheme } from "@uiw/codemirror-themes"
import CodeMirror, { EditorView } from "@uiw/react-codemirror"
import { Copy, Trash2 } from "lucide-react"
import { useMemo } from "react"

import { Button } from "@/components/ui/button"
import { useSettings } from "@/hooks/useSettings"

const editorTheme = createTheme({
  theme: "dark",
  settings: {
    background: "var(--code)",
    foreground: "var(--text-color-code)",
    caret: "var(--text-color-code)",
    selection: "var(--code-selection)",
    selectionMatch: "var(--code-selection)",
    lineHighlight: "var(--code-line-highlight)",
    gutterBackground: "var(--code)",
    gutterForeground: "var(--text-color-muted)",
    gutterActiveForeground: "var(--text-color-code)",
    gutterBorder: "transparent",
    fontFamily: "var(--font-mono)",
  },
  styles: [
    { tag: tags.propertyName, color: "var(--code-key)" },
    { tag: tags.string, color: "var(--code-string)" },
    { tag: tags.number, color: "var(--code-number)" },
    { tag: tags.bool, color: "var(--code-boolean)" },
    { tag: tags.null, color: "var(--code-null)" },
    { tag: tags.punctuation, color: "var(--code-punctuation)" },
  ],
})

interface Props {
  readOnly: boolean
  loading?: boolean
  data?: string
  onChange?: (value: string) => void
}

export default function JsonEditor({
  readOnly = false,
  loading = false,
  data,
  onChange,
}: Props) {
  const value = useMemo(() => {
    const text = data ?? ""
    if (!readOnly) return text
    try {
      return JSON.stringify(JSON.parse(text), null, 2)
    } catch {
      return text
    }
  }, [data, readOnly])
  const { settings } = useSettings()

  function formatJson() {
    try {
      onChange?.(JSON.stringify(JSON.parse(value), null, 2))
    } catch {
      // Keep the current value if the JSON is invalid.
    }
  }

  async function copyJson() {
    await navigator.clipboard.writeText(value)
  }

  return (
    <div className="flex h-full w-full min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-subtle font-mono">
      <div className="flex flex-wrap items-center justify-between gap-2 p-2">
        <div className="flex gap-3">
          <div className="text-color-code">JSON</div>
          <div className="text-color-muted">
            {readOnly ? "Read-only" : "Edit"}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onChange && (
            <Button
              variant="ghost"
              size="sm"
              className="hover:bg-primary/12 dark:hover:bg-primary/18"
              onClick={formatJson}
            >
              Format
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="hover:bg-status-info-fg/12 dark:hover:bg-status-info-fg/18"
            onClick={copyJson}
            aria-label="Copy JSON"
            title="Copy JSON"
          >
            <Copy />
          </Button>

          {onChange && (
            <Button
              variant="ghost"
              size="icon"
              className="hover:bg-destructive/12 dark:hover:bg-destructive/18"
              onClick={() => onChange("")}
              aria-label="Clear JSON"
              title="Clear JSON"
            >
              <Trash2 />
            </Button>
          )}
        </div>
      </div>

      {/* loading */}
      {loading ? (
        <div className="flex items-center justify-center bg-code">
          <span className="animate-pulse text-sm text-code-punctuation h-32">
            Sending request...
          </span>
        </div>
      ) : (
        <CodeMirror
          value={value}
          extensions={
            settings.wordWrap ? [json(), EditorView.lineWrapping] : [json()]
          }
          theme={editorTheme}
          height="256px"
          width="100%"
          maxWidth="100%"
          className="h-64 min-w-0"
          onChange={(newValue) => onChange?.(newValue)}
          readOnly={readOnly}
          editable={!readOnly}
          basicSetup={{
            lineNumbers: true,
            foldGutter: true,
          }}
        />
      )}
    </div>
  )
}
