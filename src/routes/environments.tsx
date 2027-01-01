import { CreateEnvironmentDialog } from "@/components/CreateEnvironmentDialog"
import EnvironmentSelect from "@/components/EnvironmentSelect"
import EnvironmentVariableValue from "@/components/EnvironmentVariableValue"
import { ManageEnvironmentsDialog } from "@/components/ManageEnvironmentsDialog"
import PlaceholderState from "@/components/PlaceholderState"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sortable,
  SortableContent,
  SortableItem,
  SortableItemHandle,
} from "@/components/ui/sortable"
import { useEnvironments } from "@/hooks/useEnvironments"
import { createFileRoute } from "@tanstack/react-router"
import {
  Copy,
  FilePlus2,
  GripVertical,
  Plus,
  Search,
  SearchX,
  Settings2,
  Trash2,
} from "lucide-react"
import { useState } from "react"

export const Route = createFileRoute("/environments")({
  component: function EnvironmentsPage() {
    const [createDialogOpen, setCreateDialogOpen] = useState(false)
    const [manageDialogOpen, setManageDialogOpen] = useState(false)
    const [search, setSearch] = useState("")
    const { environments, setEnvironments, isLoadingEnvironments, hasLoaded } =
      useEnvironments()
    const activeEnvironment = environments.find(
      (environment) => environment.active,
    )
    const activeEnvironmentId = activeEnvironment?.id ?? ""
    const variables = activeEnvironment?.variables ?? []
    const userEnvironments = environments.filter(
      (environment) => environment.kind !== "collection",
    )

    const setActiveEnvironmentId = (id: string) => {
      setEnvironments((previous) =>
        previous.map((environment) => ({
          ...environment,
          active: environment.id === id,
        })),
      )
    }

    const setVariables = (
      update: (previous: EnvironmentVariable[]) => EnvironmentVariable[],
    ) => {
      setEnvironments((previous) =>
        previous.map((environment) =>
          environment.id === activeEnvironmentId
            ? { ...environment, variables: update(environment.variables) }
            : environment,
        ),
      )
    }

    const addVariable = () => {
      setSearch("")
      setVariables((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          enabled: false,
          key: "",
          type: "text",
          value: "",
          description: "",
        },
      ])
    }

    const updateVariable = <K extends keyof Omit<EnvironmentVariable, "id">>(
      id: string,
      field: K,
      value: EnvironmentVariable[K],
    ) => {
      setVariables((previous) => {
        const selectedVariable = previous.find((variable) => variable.id === id)
        if (!selectedVariable) return previous

        const updatedVariable = { ...selectedVariable, [field]: value }
        const key = updatedVariable.key.trim()
        const shouldDisableDuplicates =
          updatedVariable.enabled &&
          key &&
          (field === "key" || field === "enabled")

        return previous.map((variable) => {
          if (variable.id === id) return updatedVariable
          const sameKey = variable.key.trim() === key
          const bothTokens = /token/i.test(key) && /token/i.test(variable.key)
          if (shouldDisableDuplicates && (sameKey || bothTokens)) {
            return { ...variable, enabled: false }
          }
          return variable
        })
      })
    }

    const duplicateVariable = (id: string) => {
      const copyId = crypto.randomUUID()
      setVariables((previous) => {
        const index = previous.findIndex((variable) => variable.id === id)
        if (index === -1) return previous

        const copy = { ...previous[index], id: copyId, enabled: false }
        return previous.toSpliced(index + 1, 0, copy)
      })
    }

    const removeVariable = (id: string) => {
      setVariables((previous) =>
        previous.filter((variable) => variable.id !== id),
      )
    }

    const reorderVariables = (orderedVariables: EnvironmentVariable[]) => {
      const orderedIds = orderedVariables.map((variable) => variable.id)
      const visibleIds = new Set(orderedIds)
      setVariables((previous) => {
        const byId = new Map(previous.map((variable) => [variable.id, variable]))
        const reordered = orderedIds
          .map((id) => byId.get(id))
          .filter((variable) => variable !== undefined)
        let index = 0
        return previous.map((variable) =>
          visibleIds.has(variable.id) ? (reordered[index++] ?? variable) : variable,
        )
      })
    }

    const filteredVariables = variables.filter((variable) =>
      variable.key.toLowerCase().includes(search.trim().toLowerCase()),
    )

    const handleCreateEnvironment = (name: string) => {
      const newEnvironment: Environment = {
        id: crypto.randomUUID(),
        name,
        kind: "environment",
        active: true,
        variables: [],
      }

      setEnvironments((previous) => [
        ...previous.map((environment) => ({ ...environment, active: false })),
        newEnvironment,
      ])
    }

    const handleRenameEnvironment = (id: string, name: string) => {
      setEnvironments((previous) =>
        previous.map((environment) =>
          environment.id === id ? { ...environment, name } : environment,
        ),
      )
    }

    const handleDeleteEnvironment = (id: string) => {
      const remaining = environments.filter(
        (environment) => environment.id !== id,
      )

      // Switch selection if the active environment was deleted.
      if (activeEnvironmentId === id) {
        setEnvironments(
          remaining.map((environment, index) => ({
            ...environment,
            active: index === 0,
          })),
        )
      } else {
        setEnvironments(remaining)
      }
    }

    return (
      <div
        className="relative h-full min-w-0 flex flex-col lg:h-[calc(100dvh-3rem)] lg:min-h-96 lg:overflow-hidden"
      >
        <div className="flex shrink-0 flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="hidden md:block text-color-primary font-semibold text-page-title">
              Environments
            </h1>
            <p className="text-color-secondary text-body mt-1">
              Reusable values for your API requests.
            </p>
          </div>

          <CreateEnvironmentDialog
            open={createDialogOpen}
            onOpenChange={setCreateDialogOpen}
            onCreate={handleCreateEnvironment}
          />
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3 my-4">
          <EnvironmentSelect
            environments={environments}
            value={activeEnvironmentId}
            onChange={setActiveEnvironmentId}
            disabled={environments.length === 0}
          />

          <Button
            variant="softOutline"
            size="icon"
            aria-label="Manage environments"
            title="Manage environments"
            onClick={() => setManageDialogOpen(true)}
            disabled={!hasLoaded}
          >
            <Settings2 className="size-4" />
          </Button>

          <Button
            className="ml-auto"
            onClick={() => setCreateDialogOpen(true)}
            disabled={!hasLoaded}
          >
            <Plus className="size-4" />
            New environment
          </Button>

          <ManageEnvironmentsDialog
            open={manageDialogOpen}
            onOpenChange={setManageDialogOpen}
            environments={userEnvironments}
            activeEnvironmentId={activeEnvironmentId}
            onRename={handleRenameEnvironment}
            onDelete={handleDeleteEnvironment}
          />
        </div>

        <Card className="flex min-h-0 flex-1 flex-col overflow-hidden gap-0 bg-surface py-0">
          <CardHeader className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 border-b border-border-subtle p-4 shrink-0">
            <div className="flex items-center gap-3">
              <h2 className="text-section-title text-color-primary">
                {activeEnvironment?.kind === "collection"
                  ? "Collection variables"
                  : "Variables"}
              </h2>
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              <InputGroup className="h-11 w-full sm:h-8 sm:w-48 border-border">
                <InputGroupInput
                  aria-label="Search variables"
                  placeholder="Search variables"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <InputGroupAddon align="inline-start">
                  <Search />
                </InputGroupAddon>
              </InputGroup>
              <Button
                className="h-11 w-full sm:h-9 sm:w-auto"
                variant="secondary"
                size="lg"
                onClick={addVariable}
                disabled={!activeEnvironment}
              >
                <Plus className="size-4" />
                Add variable
              </Button>
            </div>
          </CardHeader>

          <CardContent className="flex min-h-80 lg:min-h-0 flex-1 flex-col p-4">
            <div className="flex min-h-0 flex-1 flex-col">
              {isLoadingEnvironments ? (
                <p className="text-color-secondary">Loading environments...</p>
              ) : !hasLoaded ? (
                <p className="text-color-secondary">
                  Unable to load environments. Refresh to try again.
                </p>
              ) : filteredVariables.length === 0 ? (
                <PlaceholderState
                  variant="inline"
                  showBorder={false}
                  icon={search.trim() ? SearchX : FilePlus2}
                  title={
                    !activeEnvironment
                      ? "No environment selected"
                      : search.trim()
                        ? "No matching variables"
                        : "No variables yet"
                  }
                  description={
                    !activeEnvironment
                      ? "Create an environment to add variables."
                      : search.trim()
                        ? "Try a different search term."
                        : "Click Add variable to create your first variable."
                  }
                />
              ) : (
                <Sortable
                  key={activeEnvironmentId}
                  value={filteredVariables}
                  getItemValue={(variable) => variable.id}
                  getItemLabel={(variable) => variable.key || "unnamed variable"}
                  onValueChange={reorderVariables}
                  orientation="vertical"
                >
                  <div className="hidden shrink-0 md:flex gap-2 items-center px-2 pb-2 text-caption text-color-muted">
                    <div className="w-15 shrink-0" />
                    <div className="min-w-0 flex-1">Variable</div>
                    <div className="w-30 shrink-0">Type</div>
                    <div className="min-w-0 flex-1">Value</div>
                    <div className="min-w-0 flex-1">Description</div>
                    <div className="w-18 shrink-0" />
                  </div>
                  <SortableContent
                    className="relative space-y-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-2"
                    role="region"
                    aria-label="Environment variables"
                    tabIndex={0}
                  >
                    {filteredVariables.map((variable) => (
                      <SortableItem
                        key={variable.id}
                        value={variable.id}
                        className="relative grid grid-cols-2 md:flex md:items-center gap-3 md:gap-2 p-3 md:p-2 bg-surface-subtle border border-border-subtle rounded-md data-dragging:z-10 data-dragging:border-ring data-dragging:shadow-md"
                      >
                        <div className="flex h-11 shrink-0 items-center gap-2 md:h-auto md:w-15">
                          <SortableItemHandle
                            asChild
                            disabled={filteredVariables.length < 2}
                          >
                            <Button
                              variant="ghost"
                              size="icon"
                              className="touch-none text-color-muted"
                              aria-label={
                                variable.key
                                  ? `Reorder ${variable.key}`
                                  : "Reorder variable"
                              }
                              title="Reorder variable"
                            >
                              <GripVertical />
                            </Button>
                          </SortableItemHandle>
                          <label className="flex items-center gap-2 md:w-5">
                            <Checkbox
                              className="size-5 md:size-4"
                              aria-label="Enable variable"
                              checked={variable.enabled}
                              onCheckedChange={(checked) =>
                                updateVariable(
                                  variable.id,
                                  "enabled",
                                  checked === true,
                                )
                              }
                            />
                            <span className="text-caption text-color-muted md:sr-only">
                              Enabled
                            </span>
                          </label>
                        </div>
                        <label className="col-span-2 min-w-0 md:flex-1">
                          <span className="mb-1 block text-caption text-color-muted md:hidden">
                            Variable
                          </span>
                          <Input
                            aria-label="Variable name"
                            className="h-11 md:h-8 font-mono"
                            placeholder="baseUrl"
                            value={variable.key}
                            onChange={(event) =>
                              updateVariable(
                                variable.id,
                                "key",
                                event.target.value,
                              )
                            }
                          />
                        </label>
                        <div className="col-span-2 min-w-0 md:w-30 md:shrink-0">
                          <span className="mb-1 block text-caption text-color-muted md:hidden">
                            Type
                          </span>
                          <Select
                            value={variable.type}
                            onValueChange={(value: "text" | "secret") =>
                              updateVariable(variable.id, "type", value)
                            }
                          >
                            <SelectTrigger
                              aria-label="Variable type"
                              className="w-full h-11 md:h-8"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent position="popper">
                              <SelectItem value="text">Text</SelectItem>
                              <SelectItem value="secret">Secret</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <EnvironmentVariableValue
                          key={variable.type}
                          variable={variable}
                          onChange={(value) =>
                            updateVariable(variable.id, "value", value)
                          }
                        />
                        <label className="col-span-2 min-w-0 md:flex-1">
                          <span className="mb-1 block text-caption text-color-muted md:hidden">
                            Description
                          </span>
                          <Input
                            className="h-11 md:h-8"
                            aria-label="Variable description"
                            placeholder="Description"
                            value={variable.description}
                            onChange={(event) =>
                              updateVariable(
                                variable.id,
                                "description",
                                event.target.value,
                              )
                            }
                          />
                        </label>
                        <div className="col-start-2 row-start-1 justify-self-end flex items-center gap-1 md:w-18 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-11 w-11 hover:bg-status-info-fg/12 md:h-8 md:w-8 dark:hover:bg-status-info-fg/18"
                            aria-label="Duplicate variable"
                            title="Duplicate variable"
                            onClick={() => duplicateVariable(variable.id)}
                          >
                            <Copy />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-11 w-11 hover:bg-destructive/12 md:h-8 md:w-8 dark:hover:bg-destructive/18"
                            aria-label="Delete variable"
                            onClick={() => removeVariable(variable.id)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </SortableItem>
                    ))}
                  </SortableContent>
                </Sortable>
              )}
            </div>
          </CardContent>

          <CardFooter className="justify-end gap-2 border-border-subtle shrink-0">
            <p className="text-caption text-color-muted">
              {hasLoaded ? "Changes are saved automatically." : ""}
            </p>
          </CardFooter>
        </Card>
      </div>
    )
  },
})
