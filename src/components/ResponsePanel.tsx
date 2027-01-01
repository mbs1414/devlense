import JsonEditor from "@/components/JsonEditor"
import PlaceholderState from "@/components/PlaceholderState"
import ResponseStatusBar from "@/components/ResponseStatusBar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { Dispatch, SetStateAction } from "react"
import { Download, File, Info } from "lucide-react"

interface Props {
  responseInfo: ResponseInfo | null
  setResponseInfo?: Dispatch<SetStateAction<ResponseInfo | null>>
  loading: boolean
  error?: string
}

function downloadResponseFile(file: ResponseFile, imageUrl: string | null) {
  const objectUrl = file.blob ? URL.createObjectURL(file.blob) : null
  const href = objectUrl ?? imageUrl
  if (!href) return

  const link = document.createElement("a")
  link.href = href
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  if (objectUrl) window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}

export default function ResponsePanel({
  responseInfo,
  setResponseInfo,
  loading,
  error = "",
}: Props) {
  const file = responseInfo?.file
  const imageUrl = responseInfo?.imageUrl ?? null

  return responseInfo || error || loading ? (
    <Card className={file && !imageUrl ? "bg-surface" : "bg-surface flex-1 min-h-72"}>
      <ResponseStatusBar
        loading={loading}
        responseInfo={responseInfo}
        error={error}
      />

      <CardContent className="space-y-3">
        {file && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-subtle p-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-action-primary/10 text-color-accent">
                <File className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-medium" title={file.name}>
                  {file.name}
                </p>
                <p className="text-caption text-color-secondary wrap-break-word">
                  {file.contentType}
                </p>
              </div>
            </div>
            {file.blob || imageUrl ? (
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => downloadResponseFile(file, imageUrl)}
              >
                <Download data-icon="inline-start" />
                Download file
              </Button>
            ) : (
              <p className="text-caption text-color-secondary">
                Send the request again to download the file.
              </p>
            )}
          </div>
        )}
        {imageUrl && (
          <div className="flex min-h-64 items-center justify-center overflow-auto rounded-lg border border-border bg-surface-subtle p-4">
            <img
              src={imageUrl}
              alt="Response preview"
              className="max-h-96 max-w-full object-contain"
            />
          </div>
        )}
        {responseInfo && !imageUrl && !file && (
          <JsonEditor
            data={responseInfo.body}
            onChange={
              setResponseInfo
                ? (body) =>
                    setResponseInfo((previous) =>
                      previous ? { ...previous, body } : previous,
                    )
                : undefined
            }
            loading={loading}
            readOnly
          />
        )}
        {!responseInfo && (
          <PlaceholderState
            variant="inline"
            icon={Info}
            title={loading ? "Sending request..." : "No response yet"}
            description={
              loading
                ? "Waiting for the server to respond."
                : "Send a request to inspect status, timing, and body."
            }
          />
        )}
      </CardContent>
    </Card>
  ) : (
    <PlaceholderState
      variant="panel"
      title="No response yet"
      description="Send a request to inspect status, timing, and body."
    />
  )
}
