import { describe, expect, test } from "bun:test";
import { createHIR } from "../../src/lib/holonata/hir";
import {
  MATH_SHELF_IDS,
  projectMathShelves,
  type MathShelfDeclaration,
} from "../../src/lib/holonata/math-shelves";
import { projectCausalHypothesis } from "../../src/lib/holonata/causal-hypotheses";
import type { HIRDocument } from "../../src/lib/holonata/types";

const documentWithIdentities = (...identities: HIRDocument["identities"]): HIRDocument => ({
  ...createHIR("atlas-render"),
  identities,
});

const declaration = (
  sourceIdentityId: string,
  shelfIds: string[],
  mappingKind: MathShelfDeclaration["mappingKind"] = "structural",
): MathShelfDeclaration => ({
  sourceIdentityId,
  shelfIds,
  mappingKind,
  rationale: "Explicit candidate correspondence for a searchable shelf.",
  requiredEvidence: ["Source-backed definition and relevant domain measurements."],
  assumptions: ["The correspondence is a revisable projection, not a causal claim."],
});

describe("Holonata mathematics shelves", () => {
  test("projects one identity through several explicit shelves without asserting equivalence", () => {
    const input = documentWithIdentities({ id: "identity:strand", kind: "strand" });
    const before = structuredClone(input);
    const projected = projectMathShelves(input, [
      declaration(
        "identity:strand",
        ["math/geometry/paired-helices", "math/topology/graphs"],
        "symbolic",
      ),
    ]);

    expect(projected.records).toHaveLength(1);
    expect(projected.records[0]?.correspondences[0]?.shelfIds).toEqual([
      "math/geometry/paired-helices",
      "math/topology/graphs",
    ]);
    expect(projected.records[0]?.correspondences[0]?.sourceRecordIdentity).toEqual({
      documentId: "atlas-render",
      identityId: "identity:strand",
    });
    expect(projected.records[0]?.correspondences[0]?.sourceContractIdentity).toBe("HIR/0.1");
    expect(projected.records[0]?.correspondences[0]?.mappingKind).toBe("symbolic");
    expect(input).toEqual(before);
  });

  test("reports every unresolved identity and coverage denominator", () => {
    const projected = projectMathShelves(
      documentWithIdentities(
        { id: "identity:unknown-a", label: "unclassified source" },
        { id: "identity:unknown-b" },
      ),
    );

    expect(projected.coverage).toEqual({
      denominator: 2,
      projectedRecordCount: 2,
      declaredCorrespondenceIdentityCount: 0,
      unresolved: [
        {
          identityId: "identity:unknown-a",
          reason: "No recognized shelf vocabulary matched this identity.",
        },
        {
          identityId: "identity:unknown-b",
          reason: "No recognized shelf vocabulary matched this identity.",
        },
      ],
    });
    expect(projected.records.every((record) => record.status === "unresolved")).toBe(true);
  });

  test("orders records and declarations deterministically when inputs are permuted", () => {
    const first = documentWithIdentities(
      { id: "identity:z", kind: "circle" },
      { id: "identity:a", kind: "vector" },
    );
    const second = documentWithIdentities(...[...first.identities].reverse());
    const declarations = [
      declaration("identity:z", ["math/geometry/circle-disk"]),
      declaration("identity:a", ["math/geometry/point-vector-frame"]),
    ];

    expect(projectMathShelves(first, declarations).records).toEqual(
      projectMathShelves(second, [...declarations].reverse()).records,
    );
  });

  test("recognized vocabulary suggests a shelf without promoting the suggestion to a mapping", () => {
    const projected = projectMathShelves(
      documentWithIdentities({
        id: "identity:hexagram",
        label: "hexagram matrix",
      }),
    );
    const correspondence = projected.records[0]?.correspondences[0];

    expect(correspondence?.shelfIds).toEqual(["math/geometry/compounds-cell-matrices"]);
    expect(correspondence?.mappingKind).toBe("unresolved");
    expect(correspondence?.unresolvedBoundary?.kind).toBe("searched-no-adequate-match");
    expect(correspondence?.unresolvedBoundary?.mayClaimNeverExisted).toBe(false);
  });

  test("keeps causal hypotheses as hypotheses rather than shelf proof", () => {
    const hypothesis = {
      id: "hypothesis:strand",
      causeRef: "identity:strand",
      effectRef: "identity:render",
      proposedAt: "2026-10-07T00:00:00Z",
      proposedBy: "researcher:1",
      provenanceRef: "provenance:hypothesis",
    };
    const projected = projectMathShelves(
      documentWithIdentities({ id: "identity:strand", kind: "paired strands" }),
      [declaration("identity:strand", ["math/geometry/paired-helices"], "symbolic")],
    );
    const causalProjection = projectCausalHypothesis(hypothesis, [], []);

    expect(projected.records[0]?.correspondences[0]?.mappingKind).toBe("symbolic");
    expect(causalProjection.standing).toBe("candidate");
    expect(causalProjection.causalProofClaimed).toBe(false);
  });

  test("rejects duplicate shelf references", () => {
    expect(() =>
      projectMathShelves(documentWithIdentities({ id: "identity:circle" }), [
        declaration("identity:circle", ["math/geometry/circle-disk"]),
        declaration("identity:circle", ["math/geometry/circle-disk"]),
      ]),
    ).toThrow("Duplicate mathematics shelf reference");
    expect(() =>
      projectMathShelves(
        documentWithIdentities({ id: "identity:duplicate" }, { id: "identity:duplicate" }),
      ),
    ).toThrow("Invalid HIR mathematics shelf input");
  });

  test("rejects unknown shelf and source identity references", () => {
    const input = documentWithIdentities({ id: "identity:circle" });

    expect(() =>
      projectMathShelves(input, [declaration("identity:circle", ["math/geometry/not-a-shelf"])]),
    ).toThrow("Unknown mathematics shelf ID");
    expect(() =>
      projectMathShelves(input, [declaration("identity:missing", ["math/geometry/circle-disk"])]),
    ).toThrow("Unknown source identity");
  });

  test("rejects malformed HIR and malformed declarations", () => {
    expect(() => projectMathShelves({ hir: "0.2" } as unknown as HIRDocument)).toThrow(
      "Invalid HIR mathematics shelf input",
    );
    expect(() =>
      projectMathShelves(documentWithIdentities({ id: "identity:circle" }), [
        {
          ...declaration("identity:circle", ["math/geometry/circle-disk"]),
          extra: true,
        } as MathShelfDeclaration,
      ]),
    ).toThrow("invalid shape");
  });

  test("rejects executable object properties without invoking them", () => {
    let invoked = false;
    const input = {
      ...documentWithIdentities({ id: "identity:circle" }),
      toJSON: () => {
        invoked = true;
        return {};
      },
    } as unknown as HIRDocument;

    expect(() => projectMathShelves(input)).toThrow("JSON data");
    expect(invoked).toBe(false);
  });

  test("rejects oversized inputs and catalogue remains a bounded explicit shelf set", () => {
    const large = documentWithIdentities({
      id: "identity:large",
      label: "x".repeat(100_001),
    });
    expect(() => projectMathShelves(large)).toThrow("exceeds 100000 bytes");
    expect(MATH_SHELF_IDS).toHaveLength(36);
  });

  test("unknown vocabulary stays unresolved with a typed search-miss boundary", () => {
    const projected = projectMathShelves(
      documentWithIdentities({
        id: "identity:codus",
        label: "Modeling Quintessential Memetic Somantic Codus for Rendering",
      }),
    );
    const correspondence = projected.records[0]?.correspondences[0];

    expect(correspondence?.shelfIds).toEqual([]);
    expect(correspondence?.mappingKind).toBe("unresolved");
    expect(correspondence?.unresolvedBoundary?.claim).toBe("search-miss-only");
    expect(projected.coverage.unresolved[0]?.identityId).toBe("identity:codus");
    expect(projected.records[0]?.sourceIdentity.label).toBe(
      "Modeling Quintessential Memetic Somantic Codus for Rendering",
    );
  });
});
