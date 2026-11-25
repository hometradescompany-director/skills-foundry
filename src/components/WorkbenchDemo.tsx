import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { artifacts, targets, describeMaybe } from "@/lib/foundry";
import { createWorkbenchRelationshipDraft } from "@/lib/workbench-demo";

const publicSkills = artifacts.filter(
  (artifact) =>
    artifact.entry.artifactClass === "skill" &&
    artifact.document !== null &&
    artifact.openaiYaml !== null,
);
const publicSkillsByName = new Map(publicSkills.map((artifact) => [artifact.entry.name, artifact]));
const sourceSkills = publicSkills
  .filter((artifact) =>
    artifact.entry.dependencies.some((dependency) => publicSkillsByName.has(dependency.name)),
  )
  .sort((a, b) => a.entry.displayName.localeCompare(b.entry.displayName));

const DEFAULT_SKILL = "acedia-rest-policy";

function WorkbenchDemo() {
  const defaultSkill =
    sourceSkills.find((artifact) => artifact.entry.name === DEFAULT_SKILL) ?? sourceSkills[0];
  const [skillName, setSkillName] = useState(defaultSkill?.entry.name ?? "");
  const [dependencyName, setDependencyName] = useState(
    defaultSkill?.entry.dependencies.find((dependency) => publicSkillsByName.has(dependency.name))
      ?.name ?? "",
  );
  const [targetId, setTargetId] = useState(
    defaultSkill?.entry.compatibility.targets.includes("generic")
      ? "generic"
      : (defaultSkill?.entry.compatibility.targets[0] ?? ""),
  );
  const [previewed, setPreviewed] = useState(false);

  const skill = sourceSkills.find((artifact) => artifact.entry.name === skillName);
  const dependencyOptions = useMemo(
    () =>
      (skill?.entry.dependencies ?? [])
        .map((dependency) => publicSkillsByName.get(dependency.name))
        .filter((artifact) => artifact !== undefined),
    [skill],
  );
  const dependency =
    dependencyOptions.find((artifact) => artifact.entry.name === dependencyName) ??
    dependencyOptions[0];
  const targetOptions = targets.filter((target) =>
    skill?.entry.compatibility.targets.includes(target.id),
  );
  const target = targetOptions.find((profile) => profile.id === targetId) ?? targetOptions[0];
  const draft =
    previewed && skill && dependency ? createWorkbenchRelationshipDraft(skill, dependency) : null;
  const snapshot = skill ? describeMaybe(skill.entry.source.snapshotOrCommit) : null;

  const updateSkill = (name: string) => {
    const nextSkill = sourceSkills.find((artifact) => artifact.entry.name === name);
    setSkillName(name);
    setDependencyName(
      nextSkill?.entry.dependencies.find((item) => publicSkillsByName.has(item.name))?.name ?? "",
    );
    setTargetId(
      nextSkill?.entry.compatibility.targets.includes("generic")
        ? "generic"
        : (nextSkill?.entry.compatibility.targets[0] ?? ""),
    );
    setPreviewed(false);
  };

  return (
    <section aria-labelledby="workbench-title" className="mx-auto max-w-6xl px-6 py-12">
      <div className="overflow-hidden rounded-3xl border border-primary/20 bg-[radial-gradient(circle_at_100%_0%,color-mix(in_oklch,var(--primary)_12%,transparent),transparent_26rem)] p-5 shadow-xl shadow-primary/5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-primary">
              Workbench · bounded demonstration
            </p>
            <h2
              id="workbench-title"
              className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              Shape a capability relationship. Keep its receipt.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Choose a public catalog skill, inspect its provenance and target compatibility, then
              preview a typed relationship and the evidence an export would require.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wide text-primary">
              Repository catalog snapshot
            </span>
            <span className="rounded-full border border-border bg-background/70 px-3 py-1 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
              Sample draft · not saved
            </span>
          </div>
        </div>

        {skill && dependency && target ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
            <div className="space-y-5 rounded-2xl border border-border bg-background/80 p-4 sm:p-6">
              <div>
                <label htmlFor="workbench-skill" className="text-xs font-semibold text-foreground">
                  1. Select a public skill
                </label>
                <select
                  id="workbench-skill"
                  value={skill.entry.name}
                  onChange={(event) => updateSkill(event.target.value)}
                  className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {sourceSkills.map((artifact) => (
                    <option key={artifact.entry.name} value={artifact.entry.name}>
                      {artifact.entry.displayName} · {artifact.entry.lifecycleStatus}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Catalog snapshot: {skill.entry.name}, v{skill.entry.version} ·{" "}
                  {skill.entry.lifecycleStatus}
                </p>
              </div>

              <dl className="grid gap-3 border-y border-border py-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="font-medium text-foreground">Source project</dt>
                  <dd className="mt-1 text-muted-foreground">{skill.entry.source.project}</dd>
                </div>
                <div>
                  <dt className="font-medium text-foreground">Source snapshot</dt>
                  <dd className="mt-1 break-all font-mono text-[11px] text-muted-foreground">
                    {snapshot?.text}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-medium text-foreground">Source paths</dt>
                  <dd className="mt-1 break-words font-mono text-[11px] text-muted-foreground">
                    {skill.entry.source.paths.join(" · ")}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-medium text-foreground">Catalog-compatible targets</dt>
                  <dd className="mt-1 text-muted-foreground">
                    {skill.entry.compatibility.targets
                      .map((id) => targets.find((profile) => profile.id === id)?.displayName ?? id)
                      .join(", ") || "none recorded"}
                  </dd>
                </div>
              </dl>

              <div>
                <label
                  htmlFor="workbench-dependency"
                  className="text-xs font-semibold text-foreground"
                >
                  2. Compose a dependency relationship
                </label>
                <select
                  id="workbench-dependency"
                  value={dependency.entry.name}
                  onChange={(event) => {
                    setDependencyName(event.target.value);
                    setPreviewed(false);
                  }}
                  className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {dependencyOptions.map((artifact) => (
                    <option key={artifact.entry.name} value={artifact.entry.name}>
                      {artifact.entry.displayName}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-muted-foreground">
                  Relationship type: <span className="font-mono">depends-on</span>. Its sample
                  standing is <span className="font-mono">hypothesis</span>; catalog dependency
                  evidence remains separately attributed.
                </p>
              </div>

              <div>
                <label htmlFor="workbench-target" className="text-xs font-semibold text-foreground">
                  3. Inspect export target requirements
                </label>
                <select
                  id="workbench-target"
                  value={target.id}
                  onChange={(event) => setTargetId(event.target.value)}
                  className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {targetOptions.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.displayName}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {target.summary}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPreviewed(true)}
                className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Preview semantic validation
              </button>
            </div>

            <div className="space-y-5">
              <section
                aria-labelledby="draft-title"
                className="rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 id="draft-title" className="text-sm font-semibold text-foreground">
                    Draft relationship
                  </h3>
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide text-amber-700 dark:text-amber-300">
                    Sample only
                  </span>
                </div>
                <p className="mt-3 text-sm text-foreground">
                  {skill.entry.displayName}{" "}
                  <span className="font-mono text-primary">depends-on</span>{" "}
                  {dependency.entry.displayName}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  No catalog records are changed. This candidate is not an authorization,
                  activation, or execution.
                </p>
                <div
                  aria-live="polite"
                  className="mt-4 rounded-lg border border-border bg-muted/40 p-3 text-xs"
                >
                  {!previewed ? (
                    <p className="text-muted-foreground">
                      Preview has not been run. Select the button to validate this sample with the
                      existing HIR contract.
                    </p>
                  ) : draft?.success ? (
                    <p className="font-medium text-emerald-700 dark:text-emerald-300">
                      Valid sample · HIR 0.1 · 1 relation · 1 provenance receipt · no authority or
                      execution granted
                    </p>
                  ) : (
                    <p className="font-medium text-destructive">
                      Draft did not validate:{" "}
                      {draft?.success === false
                        ? draft.error.message
                        : "a public catalog dependency is unavailable"}
                    </p>
                  )}
                </div>
                {previewed && draft?.success && (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-xs font-medium text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      Inspect validated HIR sample
                    </summary>
                    <pre className="mt-3 max-h-64 overflow-auto rounded-lg border border-border bg-background p-3 font-mono text-[10px] leading-relaxed text-muted-foreground">
                      <code>{JSON.stringify(draft.data, null, 2)}</code>
                    </pre>
                  </details>
                )}
              </section>

              <section
                aria-labelledby="export-title"
                className="rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 id="export-title" className="text-sm font-semibold text-foreground">
                    Export requirements
                  </h3>
                  <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                    Preview · not exported
                  </span>
                </div>
                <ul className="mt-3 space-y-2 text-xs">
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-primary">
                      ✓
                    </span>
                    <span>
                      <span className="font-medium text-foreground">SKILL.md</span>
                      <span className="text-muted-foreground">
                        {" "}
                        is present in the public viewer projection
                      </span>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-primary">
                      ✓
                    </span>
                    <span>
                      <span className="font-medium text-foreground">agents/openai.yaml</span>
                      <span className="text-muted-foreground">
                        {" "}
                        is present in the public viewer projection
                      </span>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-primary">
                      ✓
                    </span>
                    <span>
                      Catalog sidecar is loaded;{" "}
                      <span className="font-medium text-foreground">{target.displayName}</span> is
                      declared compatible
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-primary">
                      •
                    </span>
                    <span className="text-muted-foreground">
                      Runtime requirements:{" "}
                      {skill.entry.compatibility.runtimeRequirements.length
                        ? skill.entry.compatibility.runtimeRequirements.join("; ")
                        : "none declared in the catalog"}
                    </span>
                  </li>
                </ul>
                <p className="mt-4 border-t border-border pt-3 text-[11px] leading-relaxed text-muted-foreground">
                  The actual exporter also checks frontmatter, referenced files, sidecar validity,
                  compatibility, and target runtime conditions. This demonstration does not run or
                  write an export.{" "}
                  <Link
                    to="/artifact/$name"
                    params={{ name: skill.entry.name }}
                    className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Inspect the full catalog record
                  </Link>
                  .
                </p>
              </section>
            </div>
          </div>
        ) : (
          <p className="mt-8 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
            No public catalog skill with a visible declared dependency is available for this sample.
          </p>
        )}
      </div>
    </section>
  );
}

export { WorkbenchDemo };
