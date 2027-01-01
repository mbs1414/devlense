import CollectionsPanel from "@/components/CollectionsPanel"
import RequestFieldsCard from "@/components/RequestFieldsCard"
import RequestBar from "@/components/RequestBar"
import RequestBodyCard from "@/components/RequestBodyCard"
import RequestAuthCard from "@/components/RequestAuthCard"
import RequestDocumentationContent from "@/components/RequestDocumentationContent"
import { RequestFieldsTable } from "@/components/RequestFieldsTable"
import RequestPathParameters from "@/components/RequestPathParameters"
import EnvironmentSelect from "@/components/EnvironmentSelect"
import ResponsePanel from "@/components/ResponsePanel"
import CollectionsSplitPanels from "@/components/CollectionsSplitPanels"
import CollectionImportDropZone from "@/components/CollectionImportDropZone"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import ImportCollectionsButton, {
  CollectionImportFeedback,
} from "@/components/ImportCollectionsButton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { tabs } from "@/constants/request"
import { useCollections } from "@/hooks/useCollections"
import { useCollectionRequestSelection } from "@/hooks/useCollectionRequestSelection"
import { useImportPostmanCollection } from "@/hooks/useImportPostmanCollection"
import { useEnvironments } from "@/hooks/useEnvironments"
import { useRequestFields } from "@/hooks/useRequestFields"
import { useFormDataFields } from "@/hooks/useFormDataFields"
import { useHistory, type HistoryRun } from "@/hooks/useHistory"
import { emptyRequestAuth, useRequestAuth } from "@/hooks/useRequestAuth"
import { useRequestDraft } from "@/hooks/useRequestDraft"
import { useSendRequest } from "@/hooks/useSendRequest"
import { getRequestVariables } from "@/lib/getRequestVariables"
import { getEnvironmentBearerToken } from "@/lib/getEnvironmentBearerToken"
import { getRequestAtPath } from "@/lib/collectionRequestPath"
import { getRequestDetails } from "@/lib/getRequestDetails"
import { createHistoryRequestDraft } from "@/lib/historyRequestDraft"
import { getRequestPathParameters } from "@/lib/requestPathParameters"
import {
  readRequestBodyDraft,
  readRequestDraft,
  saveRequestDraft,
  type RequestBodyDraft,
  type RequestDraft,
} from "@/lib/requestDrafts"
import { createFileRoute, useLocation } from "@tanstack/react-router"
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react"

const environmentStorageKey = "devlens-request-selected-environment"
const emptyRequestBody: RequestBodyDraft = {
  bodyType: "json",
  requestBody: "",
  encodedBodyFields: [],
  formDataFields: [],
}

function sameField(field: RequestField, original: RequestField) {
  return (
    field.key === original.key &&
    field.value === original.value &&
    field.description === original.description &&
    field.enabled === original.enabled
  )
}

function hasBodyChanges(body: RequestBodyDraft, original: RequestBodyDraft) {
  return (
    body.bodyType !== original.bodyType ||
    body.requestBody !== original.requestBody ||
    body.encodedBodyFields.length !== original.encodedBodyFields.length ||
    body.formDataFields.length !== original.formDataFields.length ||
    body.encodedBodyFields.some(
      (field, index) => !sameField(field, original.encodedBodyFields[index]),
    ) ||
    body.formDataFields.some((field, index) => {
      const originalField = original.formDataFields[index]
      return (
        !sameField(field, originalField) ||
        field.type !== originalField.type ||
        field.files.length > 0
      )
    })
  )
}

function hasRequestBody(body: RequestBodyDraft) {
  switch (body.bodyType) {
    case "json":
    case "text":
      return Boolean(body.requestBody.trim())
    case "encoded":
      return body.encodedBodyFields.some((field) => field.key.trim())
    case "formdata":
      return body.formDataFields.some((field) => field.key.trim())
    default:
      return false
  }
}

export const Route = createFileRoute("/request")({
  validateSearch: (search: Record<string, unknown>): { historyId?: string } => ({
    historyId:
      typeof search.historyId === "string" && search.historyId
        ? search.historyId
        : undefined,
  }),
  remountDeps: ({ search }) => search.historyId,
  component: function RequestPage() {
    const { historyId } = Route.useSearch()
    const historyDraftKey = historyId ? `history:${historyId}` : null
    const { loadHistoryEntry } = useHistory()
    const [historyRun, setHistoryRun] = useState<HistoryRun | null>(null)
    const [historyError, setHistoryError] = useState("")
    const requestToOpen = useLocation({
      select: (location) => location.state.requestToOpen,
    })
    const navigate = Route.useNavigate()
    const { collections, isLoadingCollections, addCollection } = useCollections()
    const {
      selection,
      selectedItem: collectionItem,
      selectRequest,
      clearSelection,
    } = useCollectionRequestSelection(collections, "request")
    const selectedItem = historyId ? null : collectionItem
    const documentation = selectedItem
      ? getRequestDetails(selectedItem).documentation
      : ""
    const restoredRequest = useRef("")
    const { collectionId, requestPath } = requestToOpen ?? selection ?? {}
    const [environmentReloadKey, setEnvironmentReloadKey] = useState(0)
    const {
      importCollectionFiles,
      isImporting,
      importMessage,
      importErrors,
    } = useImportPostmanCollection(addCollection)
    const {
      environments,
      hasLoaded,
      error: environmentError,
    } = useEnvironments({
      showToasts: false,
      reloadKey: environmentReloadKey,
    })
    const handleImportCollectionFiles = async (files: File[]) => {
      await importCollectionFiles(files)
      setEnvironmentReloadKey((previous) => previous + 1)
    }
    const [selectedCollectionId, setSelectedCollectionId] = useState("")
    const [selectedEnvironmentId, setSelectedEnvironmentId] = useState(() => {
      try {
        return localStorage.getItem(environmentStorageKey) ?? ""
      } catch {
        return ""
      }
    })
    const handleEnvironmentChange = (id: string) => {
      setSelectedEnvironmentId(id)
      try {
        if (id) localStorage.setItem(environmentStorageKey, id)
        else localStorage.removeItem(environmentStorageKey)
      } catch {
        // The current selection still works when browser storage is unavailable.
      }
    }
    const [requestName, setRequestName] = useState("")
    const collectionName =
      historyRun?.entry.collectionName ??
      collections.find(
        (collection) => collection.databaseId === selectedCollectionId,
      )?.info.name ?? ""
    const selectedEnvironment = environments.find(
      (environment) => environment.id === selectedEnvironmentId,
    )
    const variables = getRequestVariables(
      environments,
      selectedCollectionId,
      selectedEnvironment,
    )
    const environmentBearerToken = getEnvironmentBearerToken(selectedEnvironment)
    const [method, setMethod] = useState("GET")
    const [request, setRequest] = useState("")
    const [pathParamValues, setPathParamValues] = useState<Record<string, string>>(
      {},
    )
    const [pathParamOrder, setPathParamOrder] = useState<string[]>([])
    const [defaultBody, setDefaultBody] = useState(emptyRequestBody)
    const [requestBody, setRequestBody] = useState(emptyRequestBody.requestBody)
    const [bodyType, setBodyType] = useState(emptyRequestBody.bodyType)
    const [activeTab, setActiveTab] = useState("params")
    const [activeDraftKey, setActiveDraftKey] = useState<string | null>(null)
    const queryParamFields = useRequestFields()
    const headerFields = useRequestFields()
    const encodedBodyFields = useRequestFields()
    const formDataFields = useFormDataFields()
    const { fields: queryParams } = queryParamFields
    const { fields: headers } = headerFields
    const selectedUrl =
      typeof selectedItem?.request === "object"
        ? selectedItem.request?.url
        : undefined
    const pathParams = getRequestPathParameters(
      request,
      pathParamValues,
      typeof selectedUrl === "object" && Array.isArray(selectedUrl?.variable)
        ? selectedUrl.variable
        : undefined,
      pathParamOrder,
    )
    const { authType, setAuthType, auth, handleAuthChange, setAuth } =
      useRequestAuth()
    const tabCounts: Record<string, number> = {
      params: queryParams.filter((field) => field.key.trim()).length,
      headers: headers.filter((field) => field.key.trim()).length,
    }
    const bodyDraft = useMemo<RequestBodyDraft>(
      () => ({
        requestBody,
        bodyType,
        encodedBodyFields: encodedBodyFields.fields,
        formDataFields: formDataFields.fields,
      }),
      [requestBody, bodyType, encodedBodyFields.fields, formDataFields.fields],
    )
    const tabIndicators: Record<string, string | undefined> = {
      body: hasRequestBody(bodyDraft) ? "request body defined" : undefined,
      auth: authType !== "no auth" ? "authentication configured" : undefined,
    }
    const bodyChanged = hasBodyChanges(bodyDraft, defaultBody)
    const draft = useMemo<RequestDraft>(
      () => ({
        ...bodyDraft,
        method,
        request,
        queryParams,
        pathParamValues,
        pathParamOrder,
        headers,
        authType,
        auth,
        activeTab,
      }),
      [
        bodyDraft,
        method,
        request,
        queryParams,
        pathParamValues,
        pathParamOrder,
        headers,
        authType,
        auth,
        activeTab,
      ],
    )
    useRequestDraft(activeDraftKey, draft, bodyChanged ? bodyDraft : null)

    const applyBodyDraft = (body: RequestBodyDraft) => {
      setRequestBody(body.requestBody)
      setBodyType(body.bodyType)
      encodedBodyFields.setFields(body.encodedBodyFields)
      formDataFields.setFields(body.formDataFields)
    }

    const applyDraft = (saved: RequestDraft) => {
      setMethod(saved.method)
      setRequest(saved.request)
      setPathParamValues(saved.pathParamValues ?? {})
      setPathParamOrder(saved.pathParamOrder ?? [])
      applyBodyDraft(saved)
      queryParamFields.setFields(saved.queryParams)
      headerFields.setFields(saved.headers)
      setAuthType(saved.authType)
      setAuth(saved.auth)
      setActiveTab(saved.activeTab)
    }

    const openHistoryRequest = useEffectEvent((run: HistoryRun, key: string) => {
      const original = createHistoryRequestDraft(run)
      setHistoryRun(run)
      setDefaultBody(original)
      applyDraft(readRequestDraft(key) ?? original)
      setActiveDraftKey(key)
    })

    useEffect(() => {
      if (!historyId || !historyDraftKey) return

      let active = true
      void loadHistoryEntry(historyId).then(
        (run) => {
          if (!active) return
          if (run) openHistoryRequest(run, historyDraftKey)
          else setHistoryError("This history entry is no longer available.")
        },
        () => {
          if (active) setHistoryError("Unable to load this history entry.")
        },
      )
      return () => {
        active = false
      }
    }, [historyId, historyDraftKey, loadHistoryEntry])

    const {
      sendRequest,
      responseInfo,
      setResponseInfo,
      loading,
      submittedUrl,
      error: requestError,
      setError: setRequestError,
    } = useSendRequest({
      requestKey:
        historyDraftKey ??
        activeDraftKey ??
        (collectionId && requestPath !== undefined
          ? JSON.stringify([collectionId, requestPath])
          : "new"),
      method,
      request,
      requestBody,
      bodyType,
      encodedBodyFields: encodedBodyFields.fields,
      formDataFields: formDataFields.fields,
      queryParams,
      pathParams,
      headers,
      authType,
      auth,
      variables,
      variablesReady: hasLoaded,
      requestName: historyRun?.entry.name ?? requestName,
      collectionName,
      environmentBearerToken,
    })
    const showSavedResult = !loading && !submittedUrl && !requestError
    const savedResult = showSavedResult ? historyRun?.snapshot : undefined
    const savedResponseHeaders = savedResult?.responseHeaders ?? []
    const isLoadingHistory = Boolean(historyId && !historyRun && !historyError)

    const handleSelectRequest = (
      selectedRequest: PostmanRequest,
      item: PostmanItem,
      path: string,
      collection: PostmanCollection,
    ) => {
      const nextSelection = selectRequest(item, path, collection)
      if (historyId && nextSelection) {
        void navigate({ search: {}, state: { requestToOpen: nextSelection } })
        return
      }
      const key = nextSelection
        ? JSON.stringify([nextSelection.collectionId, nextSelection.requestPath])
        : null
      if (key) {
        restoredRequest.current = key
        if (key === activeDraftKey) return
      }
      if (activeDraftKey) saveRequestDraft(activeDraftKey, draft)
      setActiveDraftKey(key)
      setSelectedCollectionId(collection.databaseId ?? "")
      setRequestName(item.name ?? "")

      const toFields = (entries: PostmanHeader[]): RequestField[] =>
        entries.map((entry) => ({
          id: crypto.randomUUID(),
          key: entry.key,
          value: entry.value,
          description: entry.description ?? "",
          enabled: !entry.disabled,
        }))

      const url =
        typeof selectedRequest === "string"
          ? selectedRequest
          : selectedRequest.url

      const rawUrl = typeof url === "string" ? url : (url?.raw ?? "")

      const importedHeaders =
        typeof selectedRequest !== "string" &&
        Array.isArray(selectedRequest.header)
          ? selectedRequest.header
          : []

      const importedQuery =
        typeof url === "object" && url?.query
          ? url.query
          : Array.from(
              new URLSearchParams(rawUrl.match(/\?([^#]*)/)?.[1] ?? ""),
              ([key, value]) => ({ key, value }),
            )

      const body =
        typeof selectedRequest === "string" ? undefined : selectedRequest.body

      const contentType = importedHeaders.find(
        (header) =>
          !header.disabled && header.key.toLowerCase() === "content-type",
      )?.value

      let importedBodyType = "none"
      if (body?.mode === "formdata") importedBodyType = "formdata"
      else if (body?.mode === "urlencoded") importedBodyType = "encoded"
      else if (body?.mode === "raw") {
        importedBodyType = contentType?.toLowerCase().includes("json")
          ? "json"
          : "text"
      }

      const importedBody: RequestBodyDraft = {
        bodyType: importedBodyType,
        requestBody: body?.raw ?? "",
        encodedBodyFields: toFields(body?.urlencoded ?? []),
        formDataFields: (body?.formdata ?? []).map((field) => ({
          id: crypto.randomUUID(),
          key: field.key,
          value: field.value ?? "",
          description: field.description ?? "",
          enabled: !field.disabled,
          type: field.type === "file" ? "file" : "text",
          files: [],
        })),
      }
      setDefaultBody(importedBody)

      const saved = key ? readRequestDraft(key) : null
      if (saved) {
        applyDraft(saved)
        return
      }

      const savedBody = key ? readRequestBodyDraft(key) : null
      applyBodyDraft(savedBody ?? importedBody)
      setActiveTab(savedBody ? "body" : "params")

      const requestAuth =
        typeof selectedRequest === "string" ? undefined : selectedRequest.auth
      const importedAuth =
        !requestAuth || requestAuth.type === "inherit"
          ? collection.auth
          : requestAuth

      const bearerToken = importedAuth?.bearer?.find(
        (entry) => entry.key === "token",
      )?.value

      setMethod(
        typeof selectedRequest === "string"
          ? "GET"
          : (selectedRequest.method ?? "GET"),
      )

      // Query parameters are supplied separately through queryParamFields.
      setRequest(rawUrl.replace(/\?[^#]*/, ""))
      setPathParamValues({})
      setPathParamOrder([])

      headerFields.setFields(toFields(importedHeaders))
      queryParamFields.setFields(toFields(importedQuery))

      setAuthType(importedAuth?.type === "bearer" ? "bearer" : "no auth")
      setAuth({
        ...emptyRequestAuth,
        token: typeof bearerToken === "string" ? bearerToken : "",
      })

    }

    const openSelectedRequest = useEffectEvent(
      (collection: PostmanCollection, item: PostmanItem) => {
        if (item.request != null)
          handleSelectRequest(item.request, item, "", collection)
        else
          setRequestError(
            "This item is not a request. Select a request from the collection.",
          )
        if (requestToOpen)
          void navigate({
            state: (previous) => ({ ...previous, requestToOpen: undefined }),
            replace: true,
          })
      },
    )
    const reportMissingRequest = useEffectEvent(() => {
      if (
        selection?.collectionId === collectionId &&
        selection?.requestPath === requestPath
      ) {
        clearSelection()
      }
      if (requestToOpen)
        void navigate({
          state: (previous) => ({ ...previous, requestToOpen: undefined }),
          replace: true,
        })
      setRequestError(
        "This request is no longer available. Select a request from the collection.",
      )
    })
    const restoreNewRequest = useEffectEvent(() => {
      if (activeDraftKey) return
      const saved = readRequestDraft("new")
      if (saved) applyDraft(saved)
      else {
        const savedBody = readRequestBodyDraft("new")
        if (savedBody) {
          applyBodyDraft(savedBody)
          setActiveTab("body")
        }
      }
      setActiveDraftKey("new")
    })

    useEffect(() => {
      if (historyId || isLoadingCollections) return
      if (!collectionId || requestPath === undefined) {
        restoreNewRequest()
        return
      }
      const key = JSON.stringify([collectionId, requestPath])
      if (restoredRequest.current === key) return
      restoredRequest.current = key
      const collection = collections.find(
        (collection) => collection.databaseId === collectionId,
      )
      const item = collection
        ? getRequestAtPath(collection.item, requestPath)
        : undefined
      if (collection && item) openSelectedRequest(collection, item)
      else reportMissingRequest()
    }, [historyId, collections, isLoadingCollections, collectionId, requestPath])

    return (
      <CollectionImportDropZone
        className="h-full min-w-0 flex flex-col md:[--request-header-height:8rem]"
        onImport={handleImportCollectionFiles}
        disabled={isImporting || isLoadingCollections || !hasLoaded}
      >
        <div className="sticky top-15 z-20 -mx-4 -mt-4 flex shrink-0 flex-col gap-2 bg-canvas px-4 py-4 md:top-0 md:-mx-6 md:-mt-6 md:min-h-(--request-header-height) md:px-6 md:pt-6 md:pb-2">
          <div className="flex items-center justify-end gap-3 md:justify-between">
            <h1 className="hidden md:block text-color-primary font-semibold text-page-title">
              Request
            </h1>
            <EnvironmentSelect
              environments={environments}
              value={selectedEnvironment?.id ?? ""}
              onChange={handleEnvironmentChange}
              allowNone
              disabled={!hasLoaded}
              compact
            />
          </div>
          <RequestBar
            method={method}
            setMethod={setMethod}
            request={request}
            setRequest={setRequest}
            sendRequest={sendRequest}
            loading={loading}
            disabled={!hasLoaded || Boolean(historyId && !historyRun)}
            variables={variables}
          />
        </div>
        <CollectionImportFeedback message={importMessage} errors={importErrors} />
        <CollectionsSplitPanels
          collections={
            <Card className="h-112 xl:sticky xl:top-(--request-header-height) xl:h-[min(40rem,max(20rem,calc(100dvh-9.5rem)))] min-w-0 bg-surface py-0 ring-0 border border-border-subtle">
              <CardContent className="grid min-h-0 flex-1 p-0">
                <CollectionsPanel
                  actions={
                    <ImportCollectionsButton
                      compact
                      onImport={handleImportCollectionFiles}
                      isImporting={isImporting}
                      disabled={isLoadingCollections || !hasLoaded}
                    />
                  }
                  collections={collections}
                  isLoadingCollections={isLoadingCollections}
                  selectedRequest={selectedItem}
                  onSelectRequest={(request, item, path, collection) => {
                    handleSelectRequest(request, item, path, collection)
                    if (requestToOpen && !historyId)
                      void navigate({
                        state: (previous) => ({
                          ...previous,
                          requestToOpen: undefined,
                        }),
                        replace: true,
                      })
                  }}
                />
              </CardContent>
            </Card>
          }
        >
          <div className="flex flex-col gap-4 min-h-0 min-w-0">
            {/* Request configuration tabs */}
            <Tabs
              value={
                activeTab === "documentation" && !documentation
                  ? "params"
                  : activeTab
              }
              onValueChange={setActiveTab}
              className="min-w-0"
            >
              <TabsList
                variant="line"
                className="max-w-full flex-wrap justify-start gap-y-2 group-data-horizontal/tabs:h-auto"
              >
                {tabs.map((tab) => {
                  const count = tabCounts[tab.value] ?? 0
                  const indicator = tabIndicators[tab.value]
                  return (
                    <TabsTrigger
                      className="min-h-7 flex-none after:bg-action-primary"
                      key={tab.value}
                      value={tab.value}
                    >
                      {tab.label}
                      {count > 0 && (
                        <Badge
                          variant="secondary"
                          className="h-4 min-w-4 px-1 text-[10px] tabular-nums"
                        >
                          {count}
                        </Badge>
                      )}
                      {indicator && (
                        <>
                          <span
                            aria-hidden="true"
                            className="size-1.5 shrink-0 rounded-full bg-action-primary"
                          />
                          <span className="sr-only">{indicator}</span>
                        </>
                      )}
                    </TabsTrigger>
                  )
                })}
                {documentation && (
                  <TabsTrigger
                    className="min-h-7 flex-none after:bg-action-primary"
                    value="documentation"
                  >
                    Documentation
                  </TabsTrigger>
                )}
              </TabsList>

              {/* Params tab */}
              <TabsContent value="params">
                {pathParams.length > 0 && (
                  <RequestPathParameters
                    parameters={pathParams}
                    onReorder={setPathParamOrder}
                    onChange={(name, value) =>
                      setPathParamValues((previous) => ({
                        ...previous,
                        [name]: value,
                      }))
                    }
                  />
                )}
                <RequestFieldsCard
                  fields={queryParams}
                  title={pathParams.length > 0 ? "Query parameters" : "Params"}
                  addField={queryParamFields.addField}
                  removeField={queryParamFields.removeField}
                  setFields={queryParamFields.setFields}
                  updateField={queryParamFields.updateField}
                  addButtonLabel="Add parameter"
                />
              </TabsContent>

              {/* Headers tab */}
              <TabsContent value="headers">
                <RequestFieldsCard
                  fields={headers}
                  title="Headers"
                  addField={headerFields.addField}
                  removeField={headerFields.removeField}
                  setFields={headerFields.setFields}
                  updateField={headerFields.updateField}
                  addButtonLabel="Add header"
                />
              </TabsContent>

              {/* Body tab */}
              <TabsContent value="body" className="min-w-0">
                <RequestBodyCard
                  bodyType={bodyType}
                  setBodyType={setBodyType}
                  requestBody={requestBody}
                  setRequestBody={setRequestBody}
                  encodedBodyFields={encodedBodyFields}
                  formDataFields={formDataFields}
                  canReset={bodyChanged}
                  onReset={() => applyBodyDraft(defaultBody)}
                />
              </TabsContent>

              {/* Auth tab */}
              <TabsContent value="auth">
                <RequestAuthCard
                  authType={authType}
                  setAuthType={setAuthType}
                  auth={auth}
                  handleAuthChange={handleAuthChange}
                  environmentToken={getEnvironmentBearerToken(
                    selectedEnvironment,
                    true,
                  )}
                />
              </TabsContent>
              {documentation && (
                <TabsContent value="documentation" className="min-w-0">
                  <Card className="bg-surface mt-4 min-w-0">
                    <CardHeader>
                      <CardTitle className="text-section-title font-semibold">
                        Documentation
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="min-w-0">
                      <RequestDocumentationContent text={documentation} />
                    </CardContent>
                  </Card>
                </TabsContent>
              )}
            </Tabs>

            {environmentError && (
              <p
                role="alert"
                className="text-caption text-status-error-fg wrap-break-word"
              >
                {environmentError}
              </p>
            )}

            <ResponsePanel
              responseInfo={responseInfo ?? savedResult?.response ?? null}
              setResponseInfo={setResponseInfo}
              loading={loading}
              error={requestError || savedResult?.error || historyError}
            />
            {savedResponseHeaders.length > 0 && (
              <details className="rounded-lg border border-border-subtle bg-surface p-3">
                <summary className="cursor-pointer text-label">
                  Response headers
                </summary>
                <div className="mt-3">
                  <RequestFieldsTable
                    fields={savedResponseHeaders}
                    wrapValues
                  />
                </div>
              </details>
            )}
            {isLoadingHistory && (
              <p role="status" className="text-caption text-color-secondary">
                Loading saved request...
              </p>
            )}
            {showSavedResult && historyRun && !historyRun.snapshot && (
              <p className="text-caption text-color-secondary">
                {historyRun.entry.statusLabel} · {historyRun.entry.duration} ms.{" "}
                Response content was not saved for this run.
              </p>
            )}
          </div>
        </CollectionsSplitPanels>
      </CollectionImportDropZone>
    )
  },
})
