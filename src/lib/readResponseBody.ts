const textTypes = new Set([
  "application/graphql",
  "application/javascript",
  "application/json-seq",
  "application/ndjson",
  "application/sql",
  "application/toml",
  "application/x-javascript",
  "application/x-ndjson",
  "application/x-www-form-urlencoded",
  "application/x-yaml",
  "application/yaml",
])

const fileExtensions = new Map(Object.entries({
  "application/gzip": "gz",
  "application/pdf": "pdf",
  "application/protobuf": "pbf",
  "application/vnd.mapbox-vector-tile": "mvt",
  "application/x-protobuf": "pbf",
  "application/x-7z-compressed": "7z",
  "application/zip": "zip",
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/svg+xml": "svg",
  "image/webp": "webp",
}))

function decodeFilename(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return ""
  }
}

function safeFilename(value: string): string {
  return (value.split(/[/\\]/).pop() ?? "")
    .replace(/[<>:"|?*]|\p{Cc}/gu, "_")
    .replace(/^[.\s]+|[.\s]+$/g, "")
}

function getFilename(disposition: string, url: URL, contentType: string) {
  const parameters = new Map<string, string>()
  for (const [, name, quoted, unquoted] of disposition.matchAll(
    /;\s*([^=;\s]+)\s*=\s*(?:"((?:\\.|[^"\\])*)"|([^;]*))/g,
  )) {
    parameters.set(
      name.toLowerCase(),
      quoted?.replace(/\\(["\\])/g, "$1") ?? unquoted.trim(),
    )
  }

  const encoded = /^utf-8'[^']*'(.*)$/i.exec(parameters.get("filename*") ?? "")
  const attachmentName = safeFilename(
    (encoded && decodeFilename(encoded[1])) || parameters.get("filename") || "",
  )
  if (attachmentName) return attachmentName

  const segment = url.pathname.split("/").filter(Boolean).pop() ?? ""
  const basename = safeFilename(decodeFilename(segment)) || "response"
  return /\.[a-z0-9]{1,10}$/i.test(basename)
    ? basename
    : `${basename}.${fileExtensions.get(contentType) ?? "bin"}`
}

async function looksBinary(blob: Blob): Promise<boolean> {
  const sample = new Uint8Array(await blob.slice(0, 4096).arrayBuffer())
  return sample.some(
    (byte) => byte < 9 || byte === 11 || (byte > 13 && byte < 32),
  )
}

function readImage(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () =>
      reject(reader.error ?? new Error("Unable to read response image"))
    reader.readAsDataURL(blob)
  })
}

export async function readResponseBody(
  response: Response,
  blob: Blob,
  requestUrl: URL,
): Promise<Pick<ResponseInfo, "body" | "imageUrl" | "file">> {
  const contentType = blob.type.split(";")[0].trim()
  const disposition = response.headers.get("Content-Disposition") ?? ""
  const attachment = /^\s*attachment\s*(?:;|$)/i.test(disposition)
  const isImage = blob.size > 0 && contentType.startsWith("image/")
  const isTextType =
    !contentType ||
    contentType.startsWith("text/") ||
    /[/+](json|xml)$/.test(contentType) ||
    textTypes.has(contentType)

  if (
    !attachment &&
    (blob.size === 0 || (!isImage && isTextType && !(await looksBinary(blob))))
  ) {
    return { body: await blob.text(), imageUrl: null }
  }

  return {
    body: "",
    imageUrl: isImage ? await readImage(blob) : null,
    file: {
      name: getFilename(
        disposition,
        response.url ? new URL(response.url) : requestUrl,
        contentType,
      ),
      contentType: contentType || "application/octet-stream",
      blob,
    },
  }
}
