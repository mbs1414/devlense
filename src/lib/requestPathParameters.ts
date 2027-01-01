const pathParameterPattern = /(^|\/):([\w.-]+)(?=\/|$)/g

export interface RequestPathParameter {
  name: string
  value: string
  description: string
}

function getPathBounds(url: string) {
  const start = url.match(/^(?:[^/?#]+:)?\/\/[^/?#]*/)?.[0].length ?? 0
  const path = url.slice(start).split(/[?#]/, 1)[0]
  return { path, start, end: start + path.length }
}

export function getRequestPathParameters(
  url: string,
  values: Record<string, string>,
  importedVariables?: PostmanVariable[],
  preferredOrder: string[] = [],
): RequestPathParameter[] {
  const { path } = getPathBounds(url)
  const names = new Set(
    Array.from(path.matchAll(pathParameterPattern), (match) => match[2]),
  )

  const orderedNames = [
    ...preferredOrder.filter((name) => names.delete(name)),
    ...names,
  ]

  return orderedNames.map((name) => {
    const variable = importedVariables?.find(
      (entry) => entry?.key === name && !entry.disabled,
    )
    const { value, description } = variable ?? {}
    const defaultValue =
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
        ? String(value)
        : ""
    return {
      name,
      value: Object.hasOwn(values, name) ? values[name] : defaultValue,
      description:
        typeof description === "string"
          ? description
          : (description?.content ?? ""),
    }
  })
}

export function resolveRequestPathParameters(
  url: string,
  parameters: RequestPathParameter[],
  resolve: (value: string) => string,
): string {
  const { path, start, end } = getPathBounds(url)
  const resolvedPath = path.replace(
    pathParameterPattern,
    (_match, prefix, name: string) => {
      const parameter = parameters.find((entry) => entry.name === name)
      const value = resolve(parameter?.value ?? "")
      if (!value.trim())
        throw new Error(`Enter a value for path parameter "${name}".`)
      if (value === "." || value === "..") {
        throw new Error(`Path parameter "${name}" cannot be "." or "..".`)
      }
      return prefix + encodeURIComponent(value)
    },
  )
  return url.slice(0, start) + resolvedPath + url.slice(end)
}
