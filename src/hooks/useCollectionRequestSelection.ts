import { useState } from "react"
import { findRequestPath, getRequestAtPath } from "@/lib/collectionRequestPath"

interface Selection {
  collectionId: string
  requestPath: string
  path: string
}

function readSelection(
  storageKey: string,
  storage: "sessionStorage" | "localStorage",
): Selection | null {
  try {
    const saved = JSON.parse(window[storage].getItem(storageKey) ?? "null")
    if (
      saved &&
      typeof saved.collectionId === "string" &&
      typeof saved.requestPath === "string" &&
      /^\d+(\.\d+)*$/.test(saved.requestPath) &&
      typeof saved.path === "string"
    ) {
      return saved
    }
  } catch {
    // Keep selection working when browser storage is unavailable.
  }
  return null
}

export function useCollectionRequestSelection(
  collections: PostmanCollection[],
  page: "request" | "collections",
) {
  const storageKey = `devlens-${page}-selected-request`
  const [selection, setSelection] = useState(
    () =>
      readSelection(storageKey, "sessionStorage") ??
      (page === "request" ? readSelection(storageKey, "localStorage") : null),
  )
  const selectedCollection = collections.find(
    (collection) => collection.databaseId === selection?.collectionId,
  )
  const item =
    selectedCollection && selection
      ? getRequestAtPath(selectedCollection.item, selection.requestPath)
      : undefined
  const selectedItem = item?.request != null ? item : null

  const updateSelection = (next: Selection | null) => {
    setSelection(next)
    const storageNames =
      page === "request"
        ? (["sessionStorage", "localStorage"] as const)
        : (["sessionStorage"] as const)
    for (const storage of storageNames) {
      try {
        if (next) window[storage].setItem(storageKey, JSON.stringify(next))
        else window[storage].removeItem(storageKey)
      } catch {
        // Keep selection working when browser storage is unavailable.
      }
    }
  }

  const selectRequest = (
    item: PostmanItem,
    path: string,
    collection: PostmanCollection,
  ) => {
    const originalCollection = collections.find(
      (entry) => entry.databaseId === collection.databaseId,
    )
    const requestPath = originalCollection
      ? findRequestPath(originalCollection.item, item)
      : null
    if (!collection.databaseId || requestPath === null) return
    const next = { collectionId: collection.databaseId, requestPath, path }
    updateSelection(next)
    return next
  }

  return {
    selection,
    selectedItem,
    selectedCollection,
    selectRequest,
    clearSelection: () => updateSelection(null),
  }
}
