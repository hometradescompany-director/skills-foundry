import { Fragment, type ReactNode } from "react";

/**
 * Minimal markdown renderer for authored Foundry documents.
 *
 * Deliberately small: headings, paragraphs, lists, tables, fenced code, block
 * quotes and inline emphasis. Adding a markdown dependency to render files that
 * already live in source control would be plumbing this project does not need.
 */

function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*]+\*)|(\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    const key = `${keyPrefix}-${i++}`;
    if (token.startsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**")) {
      nodes.push(
        <strong key={key} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /\[([^\]]+)\]\(([^)]+)\)/.exec(token);
      nodes.push(
        <span key={key} className="underline decoration-dotted underline-offset-2">
          {linkMatch?.[1] ?? token}
        </span>,
      );
    } else {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function cells(row: string): string[] {
  return row
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());
}

export function Markdown({ source }: { source: string }) {
  const lines = source.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  const heading: Record<number, string> = {
    1: "mt-10 mb-4 text-2xl font-semibold tracking-tight text-foreground",
    2: "mt-10 mb-3 border-b border-border pb-2 text-xl font-semibold tracking-tight text-foreground",
    3: "mt-8 mb-2 text-base font-semibold text-foreground",
    4: "mt-6 mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground",
  };

  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (line.startsWith("```")) {
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? "").startsWith("```")) {
        body.push(lines[i] ?? "");
        i += 1;
      }
      i += 1;
      blocks.push(
        <pre
          key={key++}
          className="my-4 overflow-x-auto rounded-lg border border-border bg-muted/50 p-4 font-mono text-xs leading-relaxed text-foreground"
        >
          <code>{body.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1]?.length ?? 1;
      const Tag = (["h1", "h2", "h3", "h4"][level - 1] ?? "h4") as "h1";
      blocks.push(
        <Tag key={key++} className={heading[level]}>
          {inline(h[2] ?? "", `h${key}`)}
        </Tag>,
      );
      i += 1;
      continue;
    }

    if (line.trim().startsWith("|") && (lines[i + 1] ?? "").includes("---")) {
      const header = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("|")) {
        rows.push(cells(lines[i] ?? ""));
        i += 1;
      }
      blocks.push(
        <div key={key++} className="my-5 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/60">
              <tr>
                {header.map((c, ci) => (
                  <th key={ci} className="px-3 py-2 font-semibold text-foreground">
                    {inline(c, `th${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} className="border-t border-border align-top">
                  {r.map((c, ci) => (
                    <td key={ci} className="px-3 py-2 text-muted-foreground">
                      {inline(c, `td${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (/^\s*[-*]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items: string[] = [];
      while (
        i < lines.length &&
        (/^\s*[-*]\s+/.test(lines[i] ?? "") ||
          /^\s*\d+\.\s+/.test(lines[i] ?? "") ||
          /^\s{2,}\S/.test(lines[i] ?? ""))
      ) {
        const current = lines[i] ?? "";
        if (/^\s*(?:[-*]|\d+\.)\s+/.test(current)) {
          items.push(current.replace(/^\s*(?:[-*]|\d+\.)\s+/, ""));
        } else if (items.length) {
          items[items.length - 1] += ` ${current.trim()}`;
        }
        i += 1;
      }
      const ListTag = ordered ? "ol" : "ul";
      blocks.push(
        <ListTag
          key={key++}
          className={`my-4 space-y-1.5 pl-5 text-sm text-muted-foreground ${
            ordered ? "list-decimal" : "list-disc"
          }`}
        >
          {items.map((item, ii) => (
            <li key={ii} className="leading-relaxed">
              {inline(item, `li${ii}`)}
            </li>
          ))}
        </ListTag>,
      );
      continue;
    }

    if (line.startsWith(">")) {
      const body: string[] = [];
      while (i < lines.length && (lines[i] ?? "").startsWith(">")) {
        body.push((lines[i] ?? "").replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={key++}
          className="my-4 border-l-2 border-primary/60 pl-4 text-sm italic text-muted-foreground"
        >
          {inline(body.join(" "), `bq${key}`)}
        </blockquote>,
      );
      continue;
    }

    const para: string[] = [];
    while (
      i < lines.length &&
      (lines[i] ?? "").trim() &&
      !/^(#{1,4}\s|```|>|\s*[-*]\s|\s*\d+\.\s|\|)/.test(lines[i] ?? "")
    ) {
      para.push(lines[i] ?? "");
      i += 1;
    }
    blocks.push(
      <p key={key++} className="my-3 text-sm leading-relaxed text-muted-foreground">
        {inline(para.join(" "), `p${key}`)}
      </p>,
    );
  }

  return <Fragment>{blocks}</Fragment>;
}
