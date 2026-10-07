import { absenceClaimBoundary } from "./typed-absence";
import { safeParseHIRDocument } from "./schema";
import type { HIRDocument, IdentityRef } from "./types";

export const GEOMETRY_CATALOGUE_CONTRACT = "geometry-catalogue/v0.1" as const;
export const HIR_MATH_SHELF_SOURCE_CONTRACT = "HIR/0.1" as const;

export const MATH_SHELF_IDS = Object.freeze([
  "math/geometry/point-vector-frame",
  "math/geometry/line-segment-ray",
  "math/geometry/circle-disk",
  "math/geometry/conics",
  "math/geometry/regular-polygons",
  "math/geometry/simple-polygons",
  "math/geometry/star-polygons",
  "math/geometry/compounds-cell-matrices",
  "math/geometry/convex-polyhedra",
  "math/geometry/prisms-pyramids",
  "math/geometry/boundary-meshes",
  "math/geometry/polylines",
  "math/geometry/bezier-splines",
  "math/geometry/planar-spirals",
  "math/geometry/helices",
  "math/geometry/paired-helices",
  "math/geometry/periodic-curves",
  "math/geometry/parametric-surfaces",
  "math/geometry/sphere-ellipsoid",
  "math/geometry/cylinder-cone",
  "math/geometry/ruled-swept-surfaces",
  "math/geometry/torus",
  "math/geometry/knots-links",
  "math/topology/graphs",
  "math/topology/hypergraphs",
  "math/topology/cell-complexes",
  "math/topology/boundary-quotient",
  "math/trigonometry/circular-phase",
  "math/trigonometry/sine-cosine",
  "math/trigonometry/tangent",
  "math/calculus/derivatives",
  "math/calculus/integrals",
  "math/calculus/vector-fields",
  "math/dynamics/transformations",
  "math/dynamics/deformation-rewiring",
  "math/dynamics/morphology",
] as const);

export type MathShelfId = (typeof MATH_SHELF_IDS)[number];
export type MathShelfMappingKind = "structural" | "symbolic" | "unresolved";

export interface MathShelfDeclaration {
  sourceIdentityId: string;
  shelfIds: readonly string[];
  mappingKind: Exclude<MathShelfMappingKind, "unresolved">;
  rationale: string;
  requiredEvidence: readonly string[];
  assumptions: readonly string[];
}

export interface MathShelfCorrespondence {
  sourceRecordIdentity: {
    documentId: string;
    identityId: string;
  };
  sourceContractIdentity: typeof HIR_MATH_SHELF_SOURCE_CONTRACT;
  shelfIds: readonly string[];
  mappingKind: MathShelfMappingKind;
  rationale: string;
  requiredEvidence: readonly string[];
  assumptions: readonly string[];
  unresolvedReason: string | null;
  unresolvedBoundary: ReturnType<typeof absenceClaimBoundary> | null;
}

export interface MathShelfIdentityProjection {
  sourceIdentity: IdentityRef;
  correspondences: readonly MathShelfCorrespondence[];
  status: "declared" | "unresolved";
}

export interface MathShelfProjection {
  contract: typeof GEOMETRY_CATALOGUE_CONTRACT;
  sourceDocumentId: string;
  records: readonly MathShelfIdentityProjection[];
  coverage: {
    denominator: number;
    projectedRecordCount: number;
    declaredCorrespondenceIdentityCount: number;
    unresolved: readonly { identityId: string; reason: string }[];
  };
}

const MAX_INPUT_BYTES = 100_000;
const MAX_IDENTITIES = 2_000;
const MAX_DECLARATIONS = 2_000;
const MAX_SHELF_IDS_PER_DECLARATION = MATH_SHELF_IDS.length;
const MAX_TEXT_LENGTH = 1_000;
const SHELF_ID_SET = new Set<string>(MATH_SHELF_IDS);
const compareText = (left: string, right: string): number =>
  left < right ? -1 : left > right ? 1 : 0;

const SHELF_CUES: ReadonlyArray<{
  shelfId: MathShelfId;
  cues: readonly (readonly string[])[];
}> = [
  { shelfId: "math/geometry/point-vector-frame", cues: [["point"], ["vector"], ["frame"]] },
  { shelfId: "math/geometry/line-segment-ray", cues: [["line"], ["segment"], ["ray"]] },
  { shelfId: "math/geometry/circle-disk", cues: [["circle"], ["disk"]] },
  { shelfId: "math/geometry/conics", cues: [["conic"], ["ellipse"], ["parabola"], ["hyperbola"]] },
  { shelfId: "math/geometry/regular-polygons", cues: [["regular", "polygon"]] },
  { shelfId: "math/geometry/simple-polygons", cues: [["simple", "polygon"]] },
  { shelfId: "math/geometry/star-polygons", cues: [["star", "polygon"], ["pentagram"]] },
  {
    shelfId: "math/geometry/compounds-cell-matrices",
    cues: [["hexagram"], ["cell", "matrix"], ["compound", "cell"]],
  },
  {
    shelfId: "math/geometry/convex-polyhedra",
    cues: [
      ["convex", "polyhedron"],
      ["convex", "polyhedra"],
    ],
  },
  { shelfId: "math/geometry/prisms-pyramids", cues: [["prism"], ["pyramid"]] },
  {
    shelfId: "math/geometry/boundary-meshes",
    cues: [
      ["boundary", "mesh"],
      ["boundary", "meshes"],
    ],
  },
  { shelfId: "math/geometry/polylines", cues: [["polyline"], ["polylines"]] },
  { shelfId: "math/geometry/bezier-splines", cues: [["bezier"], ["spline"], ["splines"]] },
  {
    shelfId: "math/geometry/planar-spirals",
    cues: [
      ["planar", "spiral"],
      ["planar", "spirals"],
    ],
  },
  { shelfId: "math/geometry/helices", cues: [["helix"], ["helices"]] },
  {
    shelfId: "math/geometry/paired-helices",
    cues: [["paired", "helix"], ["paired", "helices"], ["paired", "strand"], ["caduceus"]],
  },
  {
    shelfId: "math/geometry/periodic-curves",
    cues: [
      ["periodic", "curve"],
      ["periodic", "curves"],
    ],
  },
  {
    shelfId: "math/geometry/parametric-surfaces",
    cues: [
      ["parametric", "surface"],
      ["parametric", "surfaces"],
    ],
  },
  { shelfId: "math/geometry/sphere-ellipsoid", cues: [["sphere"], ["ellipsoid"]] },
  { shelfId: "math/geometry/cylinder-cone", cues: [["cylinder"], ["cone"]] },
  {
    shelfId: "math/geometry/ruled-swept-surfaces",
    cues: [
      ["ruled", "surface"],
      ["swept", "surface"],
    ],
  },
  { shelfId: "math/geometry/torus", cues: [["torus"]] },
  { shelfId: "math/geometry/knots-links", cues: [["knot"], ["knots"], ["link"], ["links"]] },
  { shelfId: "math/topology/graphs", cues: [["graph"], ["graphs"]] },
  { shelfId: "math/topology/hypergraphs", cues: [["hypergraph"], ["hypergraphs"]] },
  {
    shelfId: "math/topology/cell-complexes",
    cues: [
      ["cell", "complex"],
      ["cell", "complexes"],
    ],
  },
  { shelfId: "math/topology/boundary-quotient", cues: [["boundary", "quotient"]] },
  { shelfId: "math/trigonometry/circular-phase", cues: [["circular", "phase"]] },
  { shelfId: "math/trigonometry/sine-cosine", cues: [["sine"], ["cosine"]] },
  { shelfId: "math/trigonometry/tangent", cues: [["tangent"]] },
  { shelfId: "math/calculus/derivatives", cues: [["derivative"], ["derivatives"]] },
  { shelfId: "math/calculus/integrals", cues: [["integral"], ["integrals"]] },
  {
    shelfId: "math/calculus/vector-fields",
    cues: [
      ["vector", "field"],
      ["vector", "fields"],
    ],
  },
  { shelfId: "math/dynamics/transformations", cues: [["transformation"], ["transformations"]] },
  { shelfId: "math/dynamics/deformation-rewiring", cues: [["deformation"], ["rewiring"]] },
  { shelfId: "math/dynamics/morphology", cues: [["morphology"], ["morphological"]] },
];

const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" &&
  value !== null &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

const assertJsonData = (
  value: unknown,
  active: WeakSet<object> = new WeakSet(),
  depth = 0,
  budget = { nodes: 0 },
): void => {
  budget.nodes += 1;
  if (budget.nodes > 30_000 || depth > 40) {
    throw new Error("Mathematics shelf input exceeds structural limits.");
  }
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value))
  )
    return;
  if (typeof value !== "object") throw new Error("Mathematics shelf input must be JSON data.");
  if (active.has(value)) throw new Error("Mathematics shelf input must not contain cycles.");
  if (Array.isArray(value)) {
    if (Object.getPrototypeOf(value) !== Array.prototype) {
      throw new Error("Mathematics shelf arrays must be plain JSON arrays.");
    }
    const keys = Reflect.ownKeys(value);
    if (
      keys.length !== value.length + 1 ||
      keys.some(
        (key) => typeof key === "symbol" || (key !== "length" && !/^(0|[1-9]\d*)$/.test(key)),
      )
    ) {
      throw new Error("Mathematics shelf arrays must not contain sparse or custom properties.");
    }
    active.add(value);
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
        throw new Error("Mathematics shelf input must contain plain JSON data properties.");
      }
      assertJsonData(descriptor.value, active, depth + 1, budget);
    }
    active.delete(value);
    return;
  }
  if (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) {
    throw new Error("Mathematics shelf objects must be plain JSON objects.");
  }
  active.add(value);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string")
      throw new Error("Mathematics shelf input must not contain symbol keys.");
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new Error("Mathematics shelf input must contain plain JSON data properties.");
    }
    assertJsonData(descriptor.value, active, depth + 1, budget);
  }
  active.delete(value);
};

const boundedJsonString = (value: unknown): string => {
  try {
    assertJsonData(value);
    const serialized = JSON.stringify(value);
    if (
      serialized === undefined ||
      new TextEncoder().encode(serialized).byteLength > MAX_INPUT_BYTES
    ) {
      throw new Error(`Mathematics shelf input exceeds ${MAX_INPUT_BYTES} bytes.`);
    }
    return serialized;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Mathematics shelf input")) throw error;
    throw new Error("Mathematics shelf input must be bounded JSON data.");
  }
};

const requireText = (value: unknown, field: string): string => {
  if (typeof value !== "string" || !value.trim() || value.length > MAX_TEXT_LENGTH) {
    throw new Error(`${field} must be non-empty text of at most ${MAX_TEXT_LENGTH} characters.`);
  }
  return value;
};

const requireTextList = (value: unknown, field: string): string[] => {
  if (!Array.isArray(value) || value.length > 100) {
    throw new Error(`${field} must be a bounded text list.`);
  }
  return value.map((item, index) => requireText(item, `${field}[${index}]`));
};

const normalizeVocabulary = (value: string): Set<string> =>
  new Set(
    value
      .toLocaleLowerCase("en")
      .split(/[^a-z0-9]+/)
      .filter(Boolean),
  );

const candidateShelfIds = (identity: IdentityRef, document: HIRDocument): MathShelfId[] => {
  const stateFields = document.states
    .filter((state) => state.subject === identity.id)
    .flatMap((state) => Object.keys(state.values));
  const vocabulary = normalizeVocabulary(
    [identity.kind ?? "", identity.label ?? "", ...stateFields].join(" "),
  );

  return SHELF_CUES.filter(({ cues }) =>
    cues.some((cue) => cue.every((word) => vocabulary.has(word))),
  ).map(({ shelfId }) => shelfId);
};

const validateDeclarations = (
  declarations: readonly MathShelfDeclaration[],
  identities: readonly IdentityRef[],
): MathShelfDeclaration[] => {
  if (!Array.isArray(declarations) || declarations.length > MAX_DECLARATIONS) {
    throw new Error(`Mathematics shelf declarations must not exceed ${MAX_DECLARATIONS}.`);
  }
  const knownIdentityIds = new Set(identities.map(({ id }) => id));
  const usedShelfIds = new Set<string>();

  const normalized = declarations.map((declaration, index) => {
    if (!isPlainRecord(declaration)) throw new Error(`declarations[${index}] must be an object.`);
    const keys = Object.keys(declaration).sort();
    const expectedKeys = [
      "assumptions",
      "mappingKind",
      "rationale",
      "requiredEvidence",
      "shelfIds",
      "sourceIdentityId",
    ];
    if (
      keys.length !== expectedKeys.length ||
      keys.some((key, keyIndex) => key !== expectedKeys[keyIndex])
    ) {
      throw new Error(`declarations[${index}] has an invalid shape.`);
    }

    const sourceIdentityId = requireText(
      declaration["sourceIdentityId"],
      `declarations[${index}].sourceIdentityId`,
    );
    if (!knownIdentityIds.has(sourceIdentityId)) {
      throw new Error(`Unknown source identity: ${sourceIdentityId}`);
    }
    const mappingKind = declaration["mappingKind"];
    if (mappingKind !== "structural" && mappingKind !== "symbolic") {
      throw new Error(`declarations[${index}].mappingKind must be structural or symbolic.`);
    }
    const declaredMappingKind: MathShelfDeclaration["mappingKind"] = mappingKind;
    const declaredShelfIds = declaration["shelfIds"];
    if (
      !Array.isArray(declaredShelfIds) ||
      declaredShelfIds.length === 0 ||
      declaredShelfIds.length > MAX_SHELF_IDS_PER_DECLARATION
    ) {
      throw new Error(`declarations[${index}].shelfIds must contain known shelf IDs.`);
    }
    const shelfIds = declaredShelfIds
      .map((shelfId, shelfIndex) => {
        const id = requireText(shelfId, `declarations[${index}].shelfIds[${shelfIndex}]`);
        if (!SHELF_ID_SET.has(id)) throw new Error(`Unknown mathematics shelf ID: ${id}`);
        const uniqueKey = `${sourceIdentityId}\u0000${id}`;
        if (usedShelfIds.has(uniqueKey))
          throw new Error(`Duplicate mathematics shelf reference: ${id}`);
        usedShelfIds.add(uniqueKey);
        return id;
      })
      .sort();
    const requiredEvidence = requireTextList(
      declaration["requiredEvidence"],
      `declarations[${index}].requiredEvidence`,
    );
    if (requiredEvidence.length === 0) {
      throw new Error(
        `declarations[${index}].requiredEvidence must name at least one requirement.`,
      );
    }

    return {
      sourceIdentityId,
      shelfIds,
      mappingKind: declaredMappingKind,
      rationale: requireText(declaration["rationale"], `declarations[${index}].rationale`),
      requiredEvidence,
      assumptions: requireTextList(
        declaration["assumptions"],
        `declarations[${index}].assumptions`,
      ),
    };
  });

  return normalized.sort(
    (left, right) =>
      compareText(left.sourceIdentityId, right.sourceIdentityId) ||
      compareText(left.shelfIds.join("\u0000"), right.shelfIds.join("\u0000")) ||
      compareText(left.mappingKind, right.mappingKind) ||
      compareText(left.rationale, right.rationale),
  );
};

const unresolvedCorrespondence = (
  documentId: string,
  identityId: string,
  shelfIds: readonly string[],
  reason: string,
): MathShelfCorrespondence => ({
  sourceRecordIdentity: { documentId, identityId },
  sourceContractIdentity: HIR_MATH_SHELF_SOURCE_CONTRACT,
  shelfIds,
  mappingKind: "unresolved",
  rationale:
    shelfIds.length > 0
      ? "Declared identity or field vocabulary suggests a lookup only; no sourced correspondence was declared."
      : "No recognized mathematics-shelf vocabulary was declared for this identity.",
  requiredEvidence: [
    "Source-backed definition and domain-specific evidence establishing the proposed correspondence.",
  ],
  assumptions: [
    "Identity labels and field names are descriptive cues, not measurements or causal claims.",
  ],
  unresolvedReason:
    shelfIds.length > 0 ? reason : "No recognized shelf vocabulary matched this identity.",
  unresolvedBoundary: absenceClaimBoundary("searched-no-adequate-match"),
});

export function projectMathShelves(
  input: HIRDocument,
  declarations: readonly MathShelfDeclaration[] = [],
): MathShelfProjection {
  boundedJsonString({ input, declarations });
  const parsed = safeParseHIRDocument(input);
  if (!parsed.success)
    throw new Error(`Invalid HIR mathematics shelf input: ${parsed.error.message}`);
  const document = parsed.data;
  if (document.identities.length > MAX_IDENTITIES) {
    throw new Error(`HIR identity count must not exceed ${MAX_IDENTITIES}.`);
  }
  const normalizedDeclarations = validateDeclarations(declarations, document.identities);
  const declarationsByIdentity = new Map<string, MathShelfDeclaration[]>();
  for (const declaration of normalizedDeclarations) {
    const matching = declarationsByIdentity.get(declaration.sourceIdentityId) ?? [];
    matching.push(declaration);
    declarationsByIdentity.set(declaration.sourceIdentityId, matching);
  }

  const records = [...document.identities]
    .sort((left, right) => compareText(left.id, right.id))
    .map((identity): MathShelfIdentityProjection => {
      const declared = declarationsByIdentity.get(identity.id) ?? [];
      const correspondences =
        declared.length > 0
          ? declared.map((declaration): MathShelfCorrespondence => ({
              sourceRecordIdentity: { documentId: document.id, identityId: identity.id },
              sourceContractIdentity: HIR_MATH_SHELF_SOURCE_CONTRACT,
              shelfIds: declaration.shelfIds,
              mappingKind: declaration.mappingKind,
              rationale: declaration.rationale,
              requiredEvidence: declaration.requiredEvidence,
              assumptions: declaration.assumptions,
              unresolvedReason: null,
              unresolvedBoundary: null,
            }))
          : [
              unresolvedCorrespondence(
                document.id,
                identity.id,
                candidateShelfIds(identity, document),
                "Vocabulary cues suggest candidates, but no sourced structural or symbolic correspondence was declared.",
              ),
            ];

      return {
        sourceIdentity: identity,
        correspondences,
        status: declared.length > 0 ? "declared" : "unresolved",
      };
    });

  const unresolved = records
    .filter((record) => record.status === "unresolved")
    .map((record) => ({
      identityId: record.sourceIdentity.id,
      reason: record.correspondences[0]?.unresolvedReason ?? "No correspondence was declared.",
    }));

  return {
    contract: GEOMETRY_CATALOGUE_CONTRACT,
    sourceDocumentId: document.id,
    records,
    coverage: {
      denominator: document.identities.length,
      projectedRecordCount: records.length,
      declaredCorrespondenceIdentityCount: records.filter((record) => record.status === "declared")
        .length,
      unresolved,
    },
  };
}
