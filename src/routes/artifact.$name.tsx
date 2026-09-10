import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Markdown } from "@/components/Markdown";
import { artifactByName, describeMaybe, stripFrontmatter, targets } from "@/lib/foundry";

export const Route = createFileRoute("/artifact/$name")({
  loader: ({ params }) => {
    const artifact = artifactByName(params.name);
    if (!artifact) throw notFound();
    return artifact;
  },
  head: ({ loaderData }) => {
    const title = loaderData
      ? `${loaderData.entry.displayName} — Skills Foundry`
      : "Skills Foundry";
    const description =
      loaderData?.description ||
      loaderData?.entry.transformationNotes ||
      "A Skills Foundry artifact with its provenance, compatibility and release lineage.";
    return {
      meta: [
        { title },
        { name: "description", content: description.slice(0, 155) },
        { property: "og:title", content: title },
        { property: "og:description", content: description.slice(0, 155) },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ArtifactDetail,
});

function Row({
  label,
  value,
  typed = false,
}: {
  label: string;
  value: React.ReactNode;
  typed?: boolean;
}) {
  return (
    <div className="grid grid-cols-[10rem_1fr] gap-3 border-b border-border py-2.5 text-sm last:border-b-0">
      <dt className="font-medium text-foreground">{label}</dt>
      <dd className={typed ? "italic text-muted-foreground" : "text-muted-foreground"}>
        {value}
      </dd>
    </div>
  );
}

function ArtifactDetail() {
  const { entry, document, files, openaiYaml } = Route.useLoaderData();

  const snapshot = describeMaybe(entry.source.snapshotOrCommit);
  const predecessor = describeMaybe(entry.lineage.predecessor as unknown);
  const supersededBy = describeMaybe(entry.lineage.supersededBy);
  const consumers = describeMaybe(entry.consumers);
  const hash = describeMaybe(entry.release.contentHash);

  const predecessorText =
    typeof entry.lineage.predecessor === "object" &&
    entry.lineage.predecessor !== null &&
    "name" in entry.lineage.predecessor
      ? `${entry.lineage.predecessor.name} (${entry.lineage.predecessor.location})${
          entry.lineage.predecessor.note ? ` — ${entry.lineage.predecessor.note}` : ""
        }`
      : predecessor.text;

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-6 py-10">
        <Link
          to="/"
          className="font-mono text-xs text-muted-foreground underline-offset-4 hover:underline"
        >
          ← all artifacts
        </Link>

        <header className="mt-6 border-b border-border pb-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
              {entry.artifactClass}
            </span>
            <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
              v{entry.version}
            </span>
            <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
              {entry.lifecycleStatus}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground">
            {entry.displayName}
          </h1>
          <p className="mt-1 font-mono text-xs text-muted-foreground">{entry.name}</p>
          {Route.useLoaderData().description && (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {Route.useLoaderData().description}
            </p>
          )}
        </header>

        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">
            Provenance
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Derived procedure. The source project remains authoritative for its own
            doctrine; nothing here governs it.
          </p>
          <dl className="mt-4 rounded-xl border border-border bg-card px-5 py-1">
            <Row label="Source project" value={entry.source.project} />
            <Row label="Snapshot" value={snapshot.text} typed={snapshot.typed} />
            <Row
              label="Source paths"
              value={
                <ul className="space-y-0.5 font-mono text-xs">
                  {entry.source.paths.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              }
            />
            <Row label="Harvested" value={entry.source.harvestedAt} />
            <Row label="Evidence standing" value={entry.source.evidenceStatus} />
            {entry.source.note && <Row label="Note" value={entry.source.note} />}
            <Row label="Predecessor" value={predecessorText} typed={predecessor.typed} />
            <Row
              label="Supersedes"
              value={entry.lineage.supersedes.length ? entry.lineage.supersedes.join(", ") : "nothing"}
              typed={entry.lineage.supersedes.length === 0}
            />
            <Row label="Superseded by" value={supersededBy.text} typed={supersededBy.typed} />
          </dl>
        </section>

        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">
            Compatibility and state
          </h2>
          <dl className="mt-4 rounded-xl border border-border bg-card px-5 py-1">
            <Row
              label="Compatible targets"
              value={
                <div className="flex flex-wrap gap-1.5">
                  {entry.compatibility.targets.map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-border px-2 py-0.5 text-[11px]"
                    >
                      {targets.find((p) => p.id === t)?.displayName ?? t}
                    </span>
                  ))}
                </div>
              }
            />
            <Row
              label="Runtime needs"
              value={
                entry.compatibility.runtimeRequirements.length
                  ? entry.compatibility.runtimeRequirements.join("; ")
                  : "none declared"
              }
              typed={entry.compatibility.runtimeRequirements.length === 0}
            />
            <Row
              label="Dependencies"
              value={
                entry.dependencies.length ? (
                  <ul className="space-y-1">
                    {entry.dependencies.map((d) => (
                      <li key={d.name}>
                        <span className="text-foreground">{d.name}</span> — {d.standing}
                        {d.note ? ` · ${d.note}` : ""}
                      </li>
                    ))}
                  </ul>
                ) : (
                  "none"
                )
              }
              typed={entry.dependencies.length === 0}
            />
            <Row label="Tests" value={`${entry.tests.status} (last verified ${entry.tests.lastVerified})`} />
            <Row label="Content hash" value={hash.text} typed={hash.typed} />
            <Row label="Consumers" value={consumers.text} typed={consumers.typed} />
            <Row label="Transformation" value={entry.transformationNotes} />
          </dl>
        </section>

        {files.length > 0 && (
          <section className="mt-8">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">
              Files in the artifact
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {files.map((f) => (
                <li
                  key={f}
                  className="rounded-md border border-border bg-muted/40 px-2 py-1 font-mono text-[11px] text-muted-foreground"
                >
                  {f}
                </li>
              ))}
            </ul>
          </section>
        )}

        {openaiYaml && (
          <section className="mt-8">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">
              Agent metadata
            </h2>
            <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-muted/50 p-4 font-mono text-xs text-foreground">
              <code>{openaiYaml}</code>
            </pre>
          </section>
        )}

        {document && (
          <section className="mt-10 border-t border-border pt-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">
              {entry.artifactClass === "skill" ? "SKILL.md" : "README.md"}
            </h2>
            <article className="mt-2">
              <Markdown source={stripFrontmatter(document)} />
            </article>
          </section>
        )}
      </div>
    </main>
  );
}
