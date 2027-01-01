import type { RequestAuth } from "@/hooks/useRequestAuth"

export interface RequestBodyDraft {
  requestBody: string
  bodyType: string
  encodedBodyFields: RequestField[]
  formDataFields: FormDataField[]
}

export interface RequestDraft extends RequestBodyDraft {
  method: string
  request: string
  queryParams: RequestField[]
  pathParamValues?: Record<string, string>
  pathParamOrder?: string[]
  headers: RequestField[]
  authType: string
  auth: RequestAuth
  activeTab: string
}

const drafts = new Map<string, RequestDraft>()
const storagePrefix = "devlens-request-draft:"
const bodyStoragePrefix = "devlens-request-body-draft:"

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function isField(value: unknown): value is RequestField {
  return (
    isRecord(value) &&
    ["id", "key", "value", "description"].every(
      (key) => typeof value[key] === "string",
    ) &&
    typeof value.enabled === "boolean"
  )
}

function isBodyDraft(
  value: Record<string, unknown>,
): value is Record<string, unknown> & RequestBodyDraft {
  return (
    typeof value.requestBody === "string" &&
    typeof value.bodyType === "string" &&
    Array.isArray(value.encodedBodyFields) &&
    value.encodedBodyFields.every(isField) &&
    Array.isArray(value.formDataFields) &&
    value.formDataFields.every(
      (field) =>
        isField(field) &&
        "type" in field &&
        (field.type === "text" || field.type === "file"),
    )
  )
}

function isDraft(value: unknown): value is RequestDraft {
  if (!isRecord(value) || !isBodyDraft(value) || !isRecord(value.auth))
    return false
  const auth = value.auth
  return (
    ["method", "request", "authType", "activeTab"].every(
      (key) => typeof value[key] === "string",
    ) &&
    ["queryParams", "headers"].every(
      (key) => Array.isArray(value[key]) && value[key].every(isField),
    ) &&
    (value.pathParamValues === undefined ||
      (isRecord(value.pathParamValues) &&
        Object.values(value.pathParamValues).every(
          (entry) => typeof entry === "string",
        ))) &&
    (value.pathParamOrder === undefined ||
      (Array.isArray(value.pathParamOrder) &&
        value.pathParamOrder.every((name) => typeof name === "string"))) &&
    ["token", "username", "password", "apiKeyName", "apiKeyValue"].every(
      (key) => typeof auth[key] === "string",
    ) &&
    (auth.apiKeyLocation === "header" || auth.apiKeyLocation === "query-params")
  )
}

function withoutFiles<T extends RequestBodyDraft>(draft: T): T {
  return {
    ...draft,
    formDataFields: draft.formDataFields.map((field) => ({
      ...field,
      files: [],
    })),
  }
}

export function readRequestBodyDraft(
  key: string,
): RequestBodyDraft | null | undefined {
  try {
    const stored = localStorage.getItem(`${bodyStoragePrefix}${key}`)
    if (stored === null) return undefined

    const saved: unknown = JSON.parse(stored)
    if (saved === null) return null
    if (isRecord(saved) && isBodyDraft(saved)) return withoutFiles(saved)
  } catch {
    // The tab draft and imported body can still be restored.
  }
  return undefined
}

export function saveRequestBodyDraft(
  key: string,
  draft: RequestBodyDraft | null,
) {
  try {
    const storageKey = `${bodyStoragePrefix}${key}`
    if (!draft) {
      localStorage.setItem(storageKey, "null")
      return
    }

    const { requestBody, bodyType, encodedBodyFields, formDataFields } = draft
    localStorage.setItem(
      storageKey,
      JSON.stringify(
        withoutFiles({
          requestBody,
          bodyType,
          encodedBodyFields,
          formDataFields,
        }),
      ),
    )
  } catch {
    // The tab draft still works when local storage is unavailable or full.
  }
}

export function readRequestDraft(key: string): RequestDraft | null {
  const cached = drafts.get(key)
  if (cached) return cached

  try {
    const saved: unknown = JSON.parse(
      sessionStorage.getItem(`${storagePrefix}${key}`) ?? "null",
    )
    if (isDraft(saved)) return withoutFiles(saved)
  } catch {
    // In-memory drafts still work when browser storage is unavailable.
  }
  return null
}

export function saveRequestDraft(key: string, draft: RequestDraft) {
  drafts.set(key, draft)
  try {
    sessionStorage.setItem(
      `${storagePrefix}${key}`,
      JSON.stringify(withoutFiles(draft)),
    )
  } catch {
    // Retain drafts, including selected files, while navigating in this tab.
  }
}
