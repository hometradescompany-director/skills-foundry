/**
 * Build-time Foundry data layer.
 *
 * Reads the authored filesystem — `.agents/skills`, `catalog`, `targets`, `tooling`
 * — through Vite glob imports. No backend, no database, no runtime fetching.
 *
 * The viewer is a *projection*. Nothing here is a source of truth: it renders what
 * the repository already contains.
 */

export type TypedState =
  | "known"
  | "unknown"
  | "not_searched"
  | "searched_no_match"
  | "inaccessible"
  | "superseded"
  | "contradictory"
  | "provenance_lost"
  | "pending_export";

export type Maybe<T> = T | { state: TypedState; note?: string };

export type ArtifactClass = "skill" | "tooling" | "plugin";

export interface CatalogEntry {
  name: string;
  displayName: string;
  artifactClass: ArtifactClass;
  version: string;
  lifecycleStatus: "draft" | "tested" | "released" | "superseded" | "retired";
  source: {
    project: string;
    projectId: string;
    snapshotOrCommit: Maybe<string>;
    paths: string[];
    harvestedAt: string;
    evidenceStatus: string;
    note?: string;
  };
  lineage: {
    predecessor: Maybe<{ name: string; location: string; note?: string }>;
    supersedes: string[];
    supersededBy: Maybe<string>;
  };
  compatibility: { targets: string[]; runtimeRequirements: string[] };
  dependencies: Array<{ kind: string; name: string; standing: string; note?: string }>;
  tests: { status: string; lastVerified: string };
  release: { contentHash: Maybe<string>; generatedArtifact: Maybe<string> };
  consumers: Maybe<string[]>;
  transformationNotes: string;
}

export interface TargetProfile {
  id: string;
  displayName: string;
  summary: string;
  activationRules?: string[];
  [key: string]: unknown;
}

export interface Artifact {
  entry: CatalogEntry;
  /** Raw SKILL.md, or the tooling README, for artifacts that have one. */
  document: string | null;
  /** Description lifted from SKILL.md frontmatter, where present. */
  description: string;
  /** Paths bundled inside the artifact, relative to its directory. */
  files: string[];
  /** Human UI metadata from agents/openai.yaml, unparsed. */
  openaiYaml: string | null;
}

const catalogModules = import.meta.glob<CatalogEntry>("../../catalog/*.json", {
  eager: true,
  import: "default",
});

// Private Causality Gundam skill bodies are served only through the authenticated /mcp
// endpoint; they are excluded here so they never reach browser bundles. Vite requires
// literal glob patterns, so the exclusions are inlined.
const skillDocs = import.meta.glob<string>(
  ["../../.agents/skills/*/SKILL.md", "!../../.agents/skills/atlas-*/**", "!../../.agents/skills/semantic-gravity/**"],
  { eager: true, query: "?raw", import: "default" },
);

const skillFiles = import.meta.glob<string>(
  ["../../.agents/skills/*/**/*.{md,yaml,mjs}", "!../../.agents/skills/atlas-*/**", "!../../.agents/skills/semantic-gravity/**"],
  { eager: true, query: "?raw", import: "default" },
);

const toolingDocs = import.meta.glob<string>("../../tooling/*/README.md", {
  eager: true,
  query: "?raw",
  import: "default",
});

const targetModules = import.meta.glob<TargetProfile>("../../targets/*/profile.json", {
  eager: true,
  import: "default",
});

function nameFromPath(path: string, marker: string): string {
  const after = path.split(marker)[1] ?? "";
  return after.split("/")[0] ?? "";
}

function frontmatterDescription(md: string): string {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(md);
  if (!block?.[1]) return "";
  const line = /^description:\s*(.+)$/m.exec(block[1]);
  return line?.[1] ? line[1].trim() : "";
}

export function stripFrontmatter(md: string): string {
  return md.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
}

export const targets: TargetProfile[] = Object.entries(targetModules)
  .map(([, profile]) => profile)
  .sort((a, b) => a.displayName.localeCompare(b.displayName));

export const artifacts: Artifact[] = Object.entries(catalogModules)
  .map(([path, entry]) => {
    const name = (path.split("/").pop() ?? "").replace(/\.json$/, "");
    if (name === "README") return null;

    const skillDocPath = Object.keys(skillDocs).find(
      (p) => nameFromPath(p, ".agents/skills/") === name,
    );
    const toolingDocPath = Object.keys(toolingDocs).find(
      (p) => nameFromPath(p, "tooling/") === name,
    );
    const document: string | null = skillDocPath
      ? (skillDocs[skillDocPath] ?? null)
      : toolingDocPath
        ? (toolingDocs[toolingDocPath] ?? null)
        : null;

    const prefix = `../../.agents/skills/${name}/`;
    const files = [
      ...(skillDocPath ? ["SKILL.md"] : []),
      ...Object.keys(skillFiles)
        .filter((p) => p.startsWith(prefix))
        .map((p) => p.slice(prefix.length)),
    ]
      .filter((f, i, all) => all.indexOf(f) === i)
      .sort();

    const yamlPath = `${prefix}agents/openai.yaml`;

    return {
      entry,
      document,
      description: document ? frontmatterDescription(document) : "",
      files,
      openaiYaml: yamlPath in skillFiles ? (skillFiles[yamlPath] as string) : null,
    } satisfies Artifact;
  })
  .filter((a): a is Artifact => a !== null)
  .sort((a, b) => a.entry.displayName.localeCompare(b.entry.displayName));

export function artifactByName(name: string): Artifact | undefined {
  return artifacts.find((a) => a.entry.name === name);
}

/** Renders a typed-absence value as readable text without inventing a value. */
export function describeMaybe(value: unknown): { text: string; typed: boolean } {
  if (value == null) return { text: "unknown", typed: true };
  if (typeof value === "string") return { text: value, typed: false };
  if (Array.isArray(value)) {
    return value.length
      ? { text: value.join(", "), typed: false }
      : { text: "none recorded", typed: true };
  }
  if (typeof value === "object" && "state" in (value as Record<string, unknown>)) {
    const v = value as { state: string; note?: string };
    return { text: v.note ? `${v.state} — ${v.note}` : v.state, typed: true };
  }
  return { text: JSON.stringify(value), typed: false };
}

export const TYPED_STATES: TypedState[] = [
  "known",
  "unknown",
  "not_searched",
  "searched_no_match",
  "inaccessible",
  "superseded",
  "contradictory",
  "provenance_lost",
];
