import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { artifacts, targets, describeMaybe } from "@/lib/foundry";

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

const formSchema = z.object({
  fullName: z.string().min(2, "Please enter your full name."),
  email: z.string().email("Enter a valid email address."),
  company: z.string().min(2, "Please add your company or organisation."),
  project: z.string().min(2, "Tell us which project or use case you have in mind."),
  goals: z.string().min(20, "Share a few more details so we can understand your goals."),
  target: z.string().min(1, "Choose a target profile."),
});

function FoundryIndex() {
  const [filter, setFilter] = useState<FilterId>("all");
  const [submitted, setSubmitted] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: "",
      email: "",
      company: "",
      project: "",
      goals: "",
      target: "generic",
    },
  });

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
      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-muted-foreground">
            Skills Foundry
          </p>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
            Reusable capability, distilled from working systems — without owning their
            truth.
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Source system → evidence → harvested competency → authored skill →
            validation → versioned release → target activation. Every artifact below
            carries where it came from, what it depends on, and what has actually been
            verified.
          </p>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 font-mono text-xs text-muted-foreground">
            <span>
              <strong className="text-foreground">{counts.skills}</strong> skills
            </span>
            <span>
              <strong className="text-foreground">{counts.tooling}</strong> tools
            </span>
            <span>
              <strong className="text-foreground">{counts.plugins}</strong> plugins
            </span>
            <span>
              <strong className="text-foreground">{targets.length}</strong> target
              profiles
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-10">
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
                    className="flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/50"
                  >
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

        <section className="mt-16 rounded-xl border border-border bg-muted/30 p-6">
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

        <section className="mt-16">
          <Card className="overflow-hidden border-border bg-card shadow-sm">
            <CardHeader className="border-b border-border bg-muted/30">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                    Build your form
                  </p>
                  <CardTitle className="mt-2 text-2xl">Design the next capability brief</CardTitle>
                </div>
                <Pill tone="accent">Capability intake</Pill>
              </div>
              <CardDescription className="mt-3 max-w-2xl text-sm leading-relaxed">
                Share the project context, desired outcomes, and target environment so the
                correct skill shape can be matched to the right operating context.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 md:p-8">
              <Form {...form}>
                <form
                  className="space-y-6"
                  onSubmit={form.handleSubmit(() => {
                    setSubmitted(true);
                  })}
                >
                  <div className="grid gap-6 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full name</FormLabel>
                          <FormControl>
                            <Input placeholder="Jordan Lee" {...field} />
                          </FormControl>
                          <FormDescription>Who is leading the implementation?</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="jordan@company.com" {...field} />
                          </FormControl>
                          <FormDescription>We will send the brief and follow-up notes here.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="company"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company</FormLabel>
                          <FormControl>
                            <Input placeholder="Northwind Labs" {...field} />
                          </FormControl>
                          <FormDescription>Which organisation is commissioning the build?</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="target"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Target profile</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a target profile" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {targets.map((targetEntry) => (
                                <SelectItem key={targetEntry.id} value={targetEntry.id}>
                                  {targetEntry.displayName}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>Where will this capability be activated?</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="project"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel>Project or use case</FormLabel>
                          <FormControl>
                            <Input placeholder="Customer onboarding orchestration" {...field} />
                          </FormControl>
                          <FormDescription>Give us the operational context behind the work.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="goals"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel>Goals and constraints</FormLabel>
                          <FormControl>
                            <Textarea
                              className="min-h-32 resize-y"
                              placeholder="We need a workflow that reduces manual review, integrates with our existing stack, and keeps provenance visible for each decision."
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Describe what success looks like, the guardrails, and the constraints.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-sm text-muted-foreground">
                      {submitted
                        ? "Submission captured — we will use these details to shape the next capability brief."
                        : "No data leaves this page yet; this is a local intake draft."}
                    </div>
                    <Button type="submit" className="sm:min-w-40">
                      Submit brief
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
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
