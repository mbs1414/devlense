import { useLayoutEffect, useRef } from "react"
import {
  readRequestBodyDraft,
  saveRequestBodyDraft,
  saveRequestDraft,
  type RequestBodyDraft,
  type RequestDraft,
} from "@/lib/requestDrafts"

export function useRequestDraft(
  key: string | null,
  draft: RequestDraft,
  bodyDraft: RequestBodyDraft | null,
) {
  const lastBody = useRef<{ key: string; draft: RequestBodyDraft | null }>(null)

  useLayoutEffect(() => {
    if (key) saveRequestDraft(key, draft)
  }, [key, draft])

  useLayoutEffect(() => {
    if (!key) return

    const previous = lastBody.current
    lastBody.current = { key, draft: bodyDraft }
    if (previous?.key === key) {
      if (previous.draft !== bodyDraft) saveRequestBodyDraft(key, bodyDraft)
    } else if (bodyDraft && readRequestBodyDraft(key) === undefined) {
      // Copy drafts from tabs that were open before body persistence was added.
      saveRequestBodyDraft(key, bodyDraft)
    }
  }, [key, bodyDraft])
}
