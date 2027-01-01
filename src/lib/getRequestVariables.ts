export function getRequestVariables(
  environments: Environment[],
  collectionId: string,
  selectedEnvironment?: Environment,
): EnvironmentVariable[] {
  const collectionEnvironment = environments.find(
    (environment) =>
      environment.kind === "collection" &&
      environment.collectionId === collectionId &&
      environment.id !== selectedEnvironment?.id,
  )
  return [
    ...(collectionEnvironment?.variables ?? []),
    ...(selectedEnvironment?.variables ?? []),
  ]
}
