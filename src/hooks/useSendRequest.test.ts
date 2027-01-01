import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { expect, it, vi } from "vitest"

import { useSendRequest } from "@/hooks/useSendRequest"

const { saveHistoryToIndexedDB } = vi.hoisted(() => ({
  saveHistoryToIndexedDB: vi.fn().mockResolvedValue(undefined),
}))

vi.mock("@/hooks/useHistory", () => ({
  useHistory: () => ({ saveHistoryToIndexedDB }),
}))

vi.mock("@/hooks/useRequestResult", () => ({
  useRequestResult: () => ({
    setResponseInfo: vi.fn(),
    setLoading: vi.fn(),
    setSubmittedUrl: vi.fn(),
    setRequestSummary: vi.fn(),
    setError: vi.fn(),
  }),
}))

it("saves the submitted request and its response together in History", async () => {
  const fetchRequest = vi.fn().mockResolvedValue(
    new Response('{"saved":true}', {
      status: 201,
      headers: { "Content-Type": "application/json" },
    }),
  )
  vi.stubGlobal("fetch", fetchRequest)

  try {
    const body = '{"name":"example"}'
    const captureSend = vi.fn<(send: () => Promise<void>) => void>()

    function Request() {
      const { sendRequest } = useSendRequest({
        requestKey: "history-snapshot-test",
        method: "POST",
        request: "http://localhost/items?limit=2",
        requestBody: body,
        bodyType: "json",
        encodedBodyFields: [],
        formDataFields: [],
        queryParams: [],
        pathParams: [],
        headers: [],
        authType: "no auth",
        auth: {
          token: "",
          username: "",
          password: "",
          apiKeyName: "",
          apiKeyValue: "",
          apiKeyLocation: "header",
        },
        variables: [],
        variablesReady: true,
        requestName: "Create item",
        collectionName: "Items",
      })
      captureSend(sendRequest)
      return null
    }

    renderToString(createElement(Request))
    await captureSend.mock.calls[0][0]()

    expect(fetchRequest).toHaveBeenCalledTimes(1)
    expect(saveHistoryToIndexedDB).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ method: "POST", statusCode: 201 }),
      {
        request: {
          url: "http://localhost/items?limit=2",
          headers: [{ key: "content-type", value: "application/json" }],
          body: { text: body },
          authLabel: "No auth",
        },
        response: expect.objectContaining({
          statusCode: 201,
          body: '{"saved":true}',
        }),
        responseHeaders: [{ key: "content-type", value: "application/json" }],
        error: "",
      },
    )
  } finally {
    vi.unstubAllGlobals()
  }
})
