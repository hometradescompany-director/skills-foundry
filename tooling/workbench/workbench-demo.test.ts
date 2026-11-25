import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import type { Artifact, CatalogEntry } from "../../src/lib/foundry";
import { createWorkbenchRelationshipDraft } from "../../src/lib/workbench-demo";

const demoSource = readFileSync(
  new URL("../../src/components/WorkbenchDemo.tsx", import.meta.url),
  "utf8",
);
const motionStyles = readFileSync(new URL("../../src/styles.css", import.meta.url), "utf8");

const makeArtifact = (name: string, dependencies: CatalogEntry["dependencies"] = []): Artifact => ({
  entry: {
    name,
    displayName: name,
    artifactClass: "skill",
    version: "1.0.0",
    lifecycleStatus: "tested",
    source: {
      project: "Skills Foundry",
      projectId: "skills-foundry",
      snapshotOrCommit: "commit:sample",
      paths: [`catalog/${name}.json`],
      harvestedAt: "2026-11-25",
      evidenceStatus: "declared",
    },
    lineage: {
      predecessor: { state: "unknown" },
      supersedes: [],
      supersededBy: { state: "unknown" },
    },
    compatibility: { targets: ["generic"], runtimeRequirements: [] },
    dependencies,
    tests: { status: "passing", lastVerified: "2026-11-25" },
    release: {
      contentHash: { state: "pending_export" },
      generatedArtifact: { state: "pending_export" },
    },
    consumers: { state: "not_searched" },
    transformationNotes: "Sample catalog entry.",
  },
  document: "---\nname: " + name + "\ndescription: Sample\n---\n",
  description: "Sample",
  files: ["SKILL.md", "agents/openai.yaml"],
  openaiYaml: "display_name: Sample",
});

describe("catalog workbench relationship preview", () => {
  test("validates a non-persisted dependency hypothesis with catalog provenance", () => {
    const dependency = makeArtifact("dependency");
    const source = makeArtifact("source", [
      { kind: "skill", name: "dependency", standing: "required" },
    ]);

    const result = createWorkbenchRelationshipDraft(source, dependency);

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.relations).toEqual([
      {
        id: "relationship:source:depends-on:dependency",
        from: "artifact:source",
        type: "depends-on",
        to: "artifact:dependency",
        standing: "hypothesis",
      },
    ]);
    expect(result.data.provenance).toEqual([
      {
        id: "provenance:relationship:source:depends-on:dependency",
        target: "relationship:source:depends-on:dependency",
        source: "catalog/source.json",
        locator: "catalog/source.json",
        standing: "declared",
      },
    ]);
    expect(result.data.authority).toEqual([]);
    expect(result.data.metadata).toMatchObject({
      mode: "sample",
      persisted: false,
      authorityGranted: false,
      executionGranted: false,
    });
  });

  test("refuses to compose a relationship absent from the source catalog entry", () => {
    const result = createWorkbenchRelationshipDraft(
      makeArtifact("source"),
      makeArtifact("unlisted"),
    );

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.message).toContain("not declared in the catalog");
  });

  test("does not compose relationships between the same artifact or non-skills", () => {
    const skill = makeArtifact("same");
    const sameArtifact = createWorkbenchRelationshipDraft(skill, skill);
    const tooling = makeArtifact("tooling");
    tooling.entry.artifactClass = "tooling";
    const nonSkill = createWorkbenchRelationshipDraft(skill, tooling);

    expect(sameArtifact.success).toBe(false);
    expect(nonSkill.success).toBe(false);
  });

  test("keeps the sample keyboard-addressable and reduced-motion aware", () => {
    expect(demoSource).toContain('htmlFor="workbench-skill"');
    expect(demoSource).toContain('htmlFor="workbench-dependency"');
    expect(demoSource).toContain('htmlFor="workbench-target"');
    expect(demoSource).toContain('aria-live="polite"');
    expect(demoSource).toContain("focus-visible:ring-2");
    expect(demoSource).toContain("Repository catalog snapshot");
    expect(demoSource).toContain("Sample draft · not saved");
    expect(motionStyles).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
    expect(motionStyles).toContain("transition-duration: 0.01ms");
  });
});
