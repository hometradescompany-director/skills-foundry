const VIEW_NAMES = [
  'structure',
  'flow',
  'correspondence',
  'function',
  'boundary',
  'transformation',
  'cycle',
];

const ABSENCE_STATES = new Set([
  'known',
  'unknown',
  'not_searched',
  'searched_no_match',
  'inaccessible',
  'superseded',
  'contradictory',
  'provenance_lost',
]);

function hasReason(value) {
  return typeof value?.reason === 'string' && value.reason.trim().length > 0;
}

export function compareVariantAssertions(left, right) {
  if (
    !left?.id ||
    !right?.id ||
    left.id === right.id ||
    typeof left.subject !== 'string' ||
    typeof right.subject !== 'string' ||
    typeof left.predicate !== 'string' ||
    typeof right.predicate !== 'string' ||
    typeof left.object !== 'string' ||
    typeof right.object !== 'string'
  ) {
    throw new Error('variant comparison requires ids and subject/predicate/object strings');
  }

  const sameSubjectAndPredicate =
    left.subject === right.subject && left.predicate === right.predicate;
  const state = !sameSubjectAndPredicate
    ? 'distinct'
    : left.object === right.object
      ? 'equivalent'
      : 'contradictory';

  return {
    claimIds: [left.id, right.id],
    state,
    resolution: state === 'contradictory' ? 'unresolved' : 'not_applicable',
    selectsWinner: false,
  };
}

export function corpusPacketFindings(packet) {
  const findings = [];
  const fail = (message) => findings.push(message);
  if (packet?.packetType !== 'CorpusEvidencePacket' || packet?.version !== '1') {
    fail('packetType/version must be CorpusEvidencePacket/v1');
  }

  const sourceIds = new Set();
  for (const source of packet?.sources ?? []) {
    if (!source.id || sourceIds.has(source.id)) fail(`invalid or duplicate source id: ${source.id}`);
    sourceIds.add(source.id);
  }

  const transformationIds = new Set((packet?.transformations ?? []).map((item) => item.id));
  const claims = packet?.claims ?? [];
  const claimIds = new Set();
  for (const claim of claims) {
    if (!claim.id || claimIds.has(claim.id)) fail(`invalid or duplicate claim id: ${claim.id}`);
    claimIds.add(claim.id);
    if (!sourceIds.has(claim.sourceRef)) fail(`${claim.id}: unknown sourceRef ${claim.sourceRef}`);
    if (claim.reportedArtifactRef && !sourceIds.has(claim.reportedArtifactRef)) {
      fail(`${claim.id}: unknown reportedArtifactRef ${claim.reportedArtifactRef}`);
    }
    if (!transformationIds.has(claim.transformationRef)) {
      fail(`${claim.id}: unknown transformationRef ${claim.transformationRef}`);
    }
    if (!['source_reported', 'translation_annotation', 'architectural_inference', 'outside_research'].includes(claim.layer)) {
      fail(`${claim.id}: invalid evidence layer`);
    }
    if (!['verified', 'asserted', 'inferred', 'unverified', 'contradicted', 'unknown'].includes(claim.standing)) {
      fail(`${claim.id}: invalid claim standing`);
    }
    if (!claim.assertion || !Array.isArray(claim.termsFromHandoff)) {
      fail(`${claim.id}: assertion and termsFromHandoff are required`);
    }
    if (claim.locator?.state !== 'known' && !hasReason(claim.locator)) {
      fail(`${claim.id}: a non-known locator needs a reason`);
    }
    if (
      !claim.translationAnnotationStatus ||
      (claim.translationAnnotationStatus.state !== 'known' && !hasReason(claim.translationAnnotationStatus))
    ) {
      fail(`${claim.id}: translation/annotation status needs a typed state and reason`);
    }
    if (
      claim.confidence?.state === 'known' &&
      (!Number.isFinite(claim.confidence.value) || claim.confidence.value < 0 || claim.confidence.value > 1)
    ) {
      fail(`${claim.id}: known confidence must be between 0 and 1`);
    }
    if (claim.confidence?.state !== 'known' && !hasReason(claim.confidence)) {
      fail(`${claim.id}: non-known confidence needs a reason`);
    }
  }

  const graph = packet?.graph;
  const nodeIds = new Set();
  for (const node of graph?.nodes ?? []) {
    if (!node.id || nodeIds.has(node.id)) fail(`invalid or duplicate node id: ${node.id}`);
    nodeIds.add(node.id);
    if (!node.claimRefs?.length) fail(`${node.id}: node needs claimRefs`);
    for (const ref of node.claimRefs ?? []) if (!claimIds.has(ref)) fail(`${node.id}: unknown claimRef ${ref}`);
    if (typeof node.label !== 'string' && !hasReason(node.label)) {
      fail(`${node.id}: non-string label needs a typed reason`);
    }
  }

  const edgeIds = new Set();
  for (const edge of graph?.edges ?? []) {
    if (!edge.id || edgeIds.has(edge.id)) fail(`invalid or duplicate edge id: ${edge.id}`);
    edgeIds.add(edge.id);
    if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) fail(`${edge.id}: edge endpoint is unknown`);
    if (!['directed', 'undirected'].includes(edge.direction)) fail(`${edge.id}: invalid direction`);
    if (
      edge.layer &&
      !['source_reported', 'translation_annotation', 'architectural_inference', 'outside_research'].includes(edge.layer)
    ) {
      fail(`${edge.id}: invalid edge evidence layer`);
    }
    if (
      edge.relationType === 'candidate_association' &&
      (edge.layer !== 'architectural_inference' || edge.standing !== 'inferred')
    ) {
      fail(`${edge.id}: candidate association must remain an inferred architectural edge`);
    }
    if (!edge.relationType || !edge.views?.length || !edge.claimRefs?.length) {
      fail(`${edge.id}: relationType, views, and claimRefs are required`);
    }
    for (const view of edge.views ?? []) if (!VIEW_NAMES.includes(view)) fail(`${edge.id}: unknown view ${view}`);
    for (const ref of edge.claimRefs ?? []) if (!claimIds.has(ref)) fail(`${edge.id}: unknown claimRef ${ref}`);
    for (const field of ['cardinality', 'flow', 'boundary', 'transitionImplication']) {
      const value = edge[field];
      if (!value || !ABSENCE_STATES.has(value.state)) fail(`${edge.id}: ${field} needs a typed state`);
      else if (value.state !== 'known' && !hasReason(value)) fail(`${edge.id}: ${field} non-known state needs a reason`);
    }
    if (!Array.isArray(edge.correspondences)) fail(`${edge.id}: correspondences must be an array`);
  }

  for (const view of VIEW_NAMES) {
    const projectedIds = graph?.projections?.[view];
    if (!Array.isArray(projectedIds)) {
      fail(`missing projection ${view}`);
      continue;
    }
    for (const edgeId of projectedIds) {
      const edge = (graph.edges ?? []).find((candidate) => candidate.id === edgeId);
      if (!edge || !edge.views.includes(view)) fail(`${view}: invalid projected edge ${edgeId}`);
    }
  }

  for (const group of graph?.cardinalityGroups ?? []) {
    if (!claimIds.has(group.claimRef)) fail(`${group.id}: unknown claimRef ${group.claimRef}`);
    if (!Number.isInteger(group.expectedCount) || group.expectedCount < 0) {
      fail(`${group.id}: expectedCount must be a non-negative integer`);
    }
    if (group.memberNodeIds) {
      if (group.membersNotEnumerated !== true && group.memberNodeIds.length !== group.expectedCount) {
        fail(`${group.id}: member count does not match expectedCount`);
      }
      for (const id of group.memberNodeIds) if (!nodeIds.has(id)) fail(`${group.id}: unknown member node ${id}`);
    } else if (group.membersNotEnumerated !== true) {
      fail(`${group.id}: enumerate memberNodeIds or mark membersNotEnumerated`);
    }
    if (group.cycleEdgeIds) {
      if (group.cycleEdgeIds.length !== group.expectedCount) {
        fail(`${group.id}: cycle edge count does not match expectedCount`);
      }
      const members = group.memberNodeIds ?? [];
      for (let i = 0; i < group.cycleEdgeIds.length; i += 1) {
        const edge = (graph.edges ?? []).find((candidate) => candidate.id === group.cycleEdgeIds[i]);
        const expectedFrom = members[i];
        const expectedTo = members[(i + 1) % members.length];
        if (!edge || edge.direction !== 'directed' || edge.from !== expectedFrom || edge.to !== expectedTo) {
          fail(`${group.id}: cycle edge ${group.cycleEdgeIds[i]} violates declared direction/order`);
        }
      }
    }
  }

  for (const candidate of packet?.transformationCandidates ?? []) {
    if (!candidate.id || !candidate.claimRefs?.length) fail('transformation candidate needs id and claimRefs');
    for (const ref of candidate.claimRefs ?? []) if (!claimIds.has(ref)) fail(`${candidate.id}: unknown claimRef ${ref}`);
    if (candidate.layer !== 'architectural_inference') fail(`${candidate.id}: candidate must remain architectural_inference`);
    if (candidate.literalCapabilityClaim !== false) fail(`${candidate.id}: literalCapabilityClaim must be false`);
    if (candidate.enablingConstraints?.state !== 'known' && !hasReason(candidate.enablingConstraints)) {
      fail(`${candidate.id}: non-known enabling constraints need a reason`);
    }
  }

  const variants = packet?.variantComparisons;
  if (Array.isArray(variants)) {
    for (const comparison of variants) {
      if (!comparison.claimIds?.every((id) => claimIds.has(id))) fail('variant comparison references unknown claims');
      if (comparison.state === 'contradictory' && comparison.resolution !== 'unresolved') {
        fail('contradictory variants must remain unresolved');
      }
      if (comparison.resolution === 'resolved' || comparison.selectsWinner !== false) {
        fail('variant comparison may not silently resolve a contradiction');
      }
    }
  } else if (!variants || !ABSENCE_STATES.has(variants.state) || !hasReason(variants)) {
    fail('variantComparisons must be comparisons or a typed state with reason');
  }

  return findings;
}
