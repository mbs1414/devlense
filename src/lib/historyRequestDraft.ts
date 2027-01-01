import { emptyRequestAuth } from "@/hooks/useRequestAuth"
import type { HistoryRun } from "@/hooks/useHistory"
import type { RequestDraft } from "@/lib/requestDrafts"

function toField({ key, value, description = "" }: HistoryField): RequestField {
  return { id: crypto.randomUUID(), key, value, description, enabled: true }
}

export function createHistoryRequestDraft({
  entry,
  snapshot,
}: HistoryRun): RequestDraft {
  const saved = snapshot?.request
  const url = saved?.url ?? entry.url
  const query = url.match(/^[^?#]*\?([^#]*)/)
  const body = saved?.body
  const contentType = saved?.headers
    .find(({ key }) => key.toLowerCase() === "content-type")
    ?.value.split(";")[0].trim().toLowerCase()

  const draft: RequestDraft = {
    method: entry.method,
    request: query ? url.replace(/\?[^#]*/, "") : url,
    queryParams: Array.from(
      new URLSearchParams(query?.[1]),
      ([key, value]) => toField({ key, value }),
    ),
    headers: (saved?.headers ?? []).map(toField),
    bodyType: "none",
    requestBody: "",
    encodedBodyFields: [],
    formDataFields: [],
    // The snapshot includes the authorization headers and query parameters that were sent.
    authType: "no auth",
    auth: emptyRequestAuth,
    activeTab: "params",
  }

  if (body && "fields" in body) {
    draft.bodyType = "formdata"
    draft.formDataFields = body.fields.map((field) => ({
      ...toField(field),
      type: field.description === "File" ? "file" : "text",
      files: [],
    }))
  } else if (body && contentType === "application/x-www-form-urlencoded") {
    draft.bodyType = "encoded"
    draft.encodedBodyFields = Array.from(
      new URLSearchParams(body.text),
      ([key, value]) => toField({ key, value }),
    )
  } else if (body) {
    draft.bodyType =
      contentType?.endsWith("/json") || contentType?.endsWith("+json")
        ? "json"
        : "text"
    draft.requestBody = body.text
  }

  return draft
}
