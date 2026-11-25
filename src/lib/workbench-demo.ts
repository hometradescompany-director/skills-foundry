import { addIdentity, addProvenance, addRelation, createHIR, validateHIR } from "./holonata/hir";
import type { Artifact } from "./foundry";

export function createWorkbenchRelationshipDraft(source: Artifact, dependency: Artifact) {
  if (
    source.entry.artifactClass !== "skill" ||
    dependency.entry.artifactClass !== "skill" ||
    source.entry.name === dependency.entry.name ||
    !source.entry.dependencies.some((candidate) => candidate.name === dependency.entry.name)
  ) {
    return {
      success: false as const,
      error: new Error("The selected skill relationship is not declared in the catalog."),
    };
  }

  const sourceRef = `artifact:${encodeURIComponent(source.entry.name)}`;
  const dependencyRef = `artifact:${encodeURIComponent(dependency.entry.name)}`;
  const relationId = `relationship:${encodeURIComponent(source.entry.name)}:depends-on:${encodeURIComponent(dependency.entry.name)}`;
  const locator = `catalog/${source.entry.name}.json`;
  let document = createHIR(`sample-workbench:${encodeURIComponent(source.entry.name)}`);

  document = addIdentity(document, {
    id: sourceRef,
    kind: "skill",
    label: source.entry.displayName,
  });
  document = addIdentity(document, {
    id: dependencyRef,
    kind: "skill",
    label: dependency.entry.displayName,
  });
  document = addRelation(document, {
    id: relationId,
    from: sourceRef,
    type: "depends-on",
    to: dependencyRef,
    standing: "hypothesis",
  });
  document = addProvenance(document, {
    id: `provenance:${relationId}`,
    target: relationId,
    source: locator,
    locator,
    standing: "declared",
  });
  document = {
    ...document,
    metadata: {
      mode: "sample",
      persisted: false,
      authorityGranted: false,
      executionGranted: false,
    },
  };

  const validation = validateHIR(document);
  return validation.ok
    ? { success: true as const, data: document, validation }
    : {
        success: false as const,
        error: new Error(
          `HIR semantic validation failed: ${validation.issues
            .map((issue) => `${issue.path}:${issue.code}`)
            .join(", ")}`,
        ),
        validation,
      };
}
