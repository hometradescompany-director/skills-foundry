import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { artifacts, targets, describeMaybe } from "@/lib/foundry";
import { WorkbenchDemo } from "@/components/WorkbenchDemo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Skills Foundry — reusable capability, with its provenance" },
      {
        name: "description",
        content:
          "Twelve harvested skills and two deterministic tools, each with source provenance, compatibility, test state and release lineage.",
      },
      { property: "og:title", content: "Skills Foundry" },
      {
        property: "og:description",
        content:
          "Reusable craft distilled from working systems — harvested, validated, versioned and released without owning anyone else's truth.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FoundryIndex,
});

type FilterId =
  | "all"
  | "skill"
  | "tooling"
  | "plugin"
  | "draft"
  | "tested"
  | "released"
  | "atlas-specific"
  | "generic";

const FILTERS: Array<{ id: FilterId; label: string; group: string }> = [
  { id: "all", label: "Everything", group: "" },
  { id: "skill", label: "Skills", group: "Class" },
  { id: "tooling", label: "Tooling", group: "Class" },
  { id: "plugin", label: "Plugins", group: "Class" },
  { id: "draft", label: "Draft", group: "Lifecycle" },
  { id: "tested", label: "Tested", group: "Lifecycle" },
  { id: "released", label: "Released", group: "Lifecycle" },
  { id: "generic", label: "Generic", group: "Reach" },
  { id: "atlas-specific", label: "Atlas-specific", group: "Reach" },
];

function Pill({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "accent" | "muted" | "warn";
}) {
  const tones = {
    neutral: "border-border bg-muted/60 text-foreground",
    accent: "border-primary/40 bg-primary/10 text-primary",
    muted: "border-border bg-transparent text-muted-foreground",
    warn: "border-destructive/40 bg-destructive/10 text-destructive",
  } as const;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-wide ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

function Metric({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-xl border border-border bg-card/70 p-3">
      <div className="text-2xl font-semibold tracking-tight text-foreground">{value}</div>
      <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">{label}</div>
    </div>
  );
}

function FoundryLineage() {
  const stages = [
    ["01", "Source system", "working truth"],
    ["02", "Evidence", "what happened"],
    ["03", "Harvest", "portable craft"],
    ["04", "Validate", "what survives"],
    ["05", "Release", "versioned skill"],
    ["06", "Activate", "target-bound use"],
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-xl shadow-primary/5">
      <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full border border-primary/10" />
      <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full border border-dashed border-primary/15" />
      <div className="relative">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">Transformation path</p>
            <h2 className="mt-2 text-lg font-semibold text-foreground">Nothing arrives here provenance-free.</h2>
          </div>
          <span className="rounded-full border border-primary/25 bg-primary/5 px-3 py-1 font-mono text-[9px] uppercase tracking-wider text-primary">append-only lineage</span>
        </div>
        <div className="mt-7 grid gap-2">
          {stages.map(([n, title, note], index) => (
            <div key={title} className="grid grid-cols-[34px_1fr_auto] items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-full border border-border bg-background font-mono text-[9px] text-primary">{n}</span>
              <div className="rounded-lg border border-border/70 bg-background/60 px-3 py-2">
                <div className="text-xs font-medium text-foreground">{title}</div>
                <div className="mt-0.5 text-[10px] text-muted-foreground">{note}</div>
              </div>
              <span className={`font-mono text-[9px] ${index === stages.length - 1 ? "text-primary" : "text-muted-foreground"}`}>
                {index === stages.length - 1 ? "ready" : "→"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FoundryIndex() {
  const [filter, setFilter] = useState<FilterId>("all");

  const visible = useMemo(() => {
    return artifacts.filter(({ entry }) => {
      switch (filter) {
        case "all":
          return true;
        case "skill":
        case "tooling":
        case "plugin":
          return entry.artifactClass === filter;
        case "draft":
        case "tested":
        case "released":
          return entry.lifecycleStatus === filter;
        case "generic":
          return entry.compatibility.targets.includes("generic");
        case "atlas-specific":
          return !entry.compatibility.targets.includes("generic");
        default:
          return true;
      }
    });
  }, [filter]);

  const counts = {
    skills: artifacts.filter((a) => a.entry.artifactClass === "skill").length,
    tooling: artifacts.filter((a) => a.entry.artifactClass === "tooling").length,
    plugins: artifacts.filter((a) => a.entry.artifactClass === "plugin").length,
  };

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-[radial-gradient(circle_at_78%_18%,color-mix(in_oklch,var(--primary)_9%,transparent),transparent_28rem)]">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:py-20">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
              Skills Foundry · capability lineage
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-[1.02] tracking-[-0.04em] text-foreground sm:text-5xl">
              Capability should leave a receipt when it becomes reusable.
            </h1>
            <p className="mt-6 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Working systems produce craft. The Foundry harvests that craft, preserves
              where it came from, validates what actually survives extraction, and
              releases the smallest reusable capability that still tells the truth.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Metric value={counts.skills} label="skills" />
              <Metric value={counts.tooling} label="tools" />
              <Metric value={counts.plugins} label="plugins" />
              <Metric value={targets.length} label="target profiles" />
            </div>
          </div>
          <FoundryLineage />
        </div>
      </header>

      <WorkbenchDemo />

      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-5 flex items-end justify-between gap-5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Artifact floor</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">Inspect what has actually been forged.</h2>
          </div>
          <p className="hidden max-w-sm text-right text-xs leading-relaxed text-muted-foreground md:block">
            Filter by class, lifecycle, or reach. Empty shelves remain explicit absences.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === f.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:bg-muted"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <p className="mt-12 rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No artifacts in this class. That is a recorded absence, not an omission —
            see <span className="font-mono">plugins/README.md</span> for why the
            plugin shelf is deliberately empty.
          </p>
        ) : (
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {visible.map(({ entry, description }) => {
              const consumers = describeMaybe(entry.consumers);
              return (
                <li key={entry.name}>
                  <Link
                    to="/artifact/$name"
                    params={{ name: entry.name }}
                    className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-lg hover:shadow-primary/5"
                  >
                    <div className="mb-1 h-1 w-10 rounded-full bg-primary/20 transition-all group-hover:w-16 group-hover:bg-primary/45" />
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-base font-semibold text-foreground">
                        {entry.displayName}
                      </h2>
                      <Pill tone={entry.artifactClass === "skill" ? "accent" : "neutral"}>
                        {entry.artifactClass}
                      </Pill>
                    </div>
                    <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                      {entry.name}
                    </p>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {description || entry.transformationNotes}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      <Pill tone="muted">v{entry.version}</Pill>
                      <Pill tone="muted">{entry.lifecycleStatus}</Pill>
                      <Pill tone="muted">from {entry.source.project}</Pill>
                      {entry.dependencies.length > 0 && (
                        <Pill tone="warn">
                          {entry.dependencies.length} dependency
                          {entry.dependencies.length > 1 ? "ies" : ""}
                        </Pill>
                      )}
                    </div>
                    <dl className="mt-4 space-y-1 border-t border-border pt-3 text-[11px] text-muted-foreground">
                      <div className="flex gap-2">
                        <dt className="w-24 shrink-0 font-medium">Targets</dt>
                        <dd>{entry.compatibility.targets.join(", ")}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="w-24 shrink-0 font-medium">Tests</dt>
                        <dd>{entry.tests.status}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="w-24 shrink-0 font-medium">Consumers</dt>
                        <dd className={consumers.typed ? "italic" : ""}>
                          {consumers.text}
                        </dd>
                      </div>
                    </dl>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <section className="mt-16 rounded-2xl border border-border bg-muted/30 p-6 md:p-8">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">
            Target profiles
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            A skill is configured per project, never forked per project.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {targets.map((t) => (
              <li key={t.id} className="rounded-lg border border-border bg-background p-4">
                <p className="text-sm font-semibold text-foreground">{t.displayName}</p>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">{t.id}</p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {t.summary}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <footer className="mt-16 border-t border-border pt-6 text-xs leading-relaxed text-muted-foreground">
          <p>
            This page is a projection of the repository, read at build time. It is not
            a source of truth, and neither is any release it links to. Source systems
            remain authoritative for their own doctrine.
          </p>
        </footer>
      </div>
    </main>
  );
}
