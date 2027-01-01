import { useState } from "react"

export interface RequestAuth {
  token: string
  username: string
  password: string
  apiKeyName: string
  apiKeyValue: string
  apiKeyLocation: "header" | "query-params"
}

export const emptyRequestAuth: RequestAuth = {
  token: "",
  username: "",
  password: "",
  apiKeyName: "",
  apiKeyValue: "",
  apiKeyLocation: "header",
}

export function useRequestAuth() {
  const [authType, setAuthType] = useState("no auth")
  const [auth, setAuth] = useState(emptyRequestAuth)

  const handleAuthChange = <K extends keyof typeof auth>(
    field: K,
    value: (typeof auth)[K],
  ) => {
    setAuth((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  return { authType, setAuthType, auth, setAuth, handleAuthChange }
}
