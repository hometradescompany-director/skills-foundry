import { describe, expect, test } from 'bun:test';
import type { CascadeRule, CascadeSignal } from '../../src/lib/holonata/cascade';
import type { CascadeScenario } from '../../src/lib/holonata/fixed-point-basins';
import {
  compareCounterfactualBranches,
  findMinimalInterventionCuts,
  reconcileObserverBranchMemory,
  type CounterfactualAnchor,
  type CounterfactualIntervention,
  type InterventionVariant,
} from '../../src/lib/holonata/counterfactual-interventions';

const signal = (
  id: string,
  actorRef: string,
  standing: 'observed' | 'derived' = 'derived',
): CascadeSignal => ({
  id,
  kind: standing === 'observed' ? 'source-event' : 'model-signal',
  actorRef,
  standing,
  sourceRef: 'source:' + id,
  provenanceRef: 'prov:' + id,
});

const rule = (
  id: string,
  inputSignalId: string,
  outputSignal: CascadeSignal,
): CascadeRule => ({
  id,
  inputSignalId,
  outputSignal,
  provenanceRef: 'prov:' + id,
});

const baseline = (): CascadeScenario => ({
  id: 'scenario:baseline',
  seeds: [signal('signal:breakfast-plan', 'actor:jarrod', 'observed')],
  rules: [
    rule(
      'rule:plan-call',
      'signal:breakfast-plan',
      signal('signal:call-friend', 'actor:jarrod'),
    ),
    rule(
      'rule:call-offer',
      'signal:call-friend',
      signal('signal:food-offer', 'actor:friend'),
    ),
    rule(
      'rule:offer-breakfast',
      'signal:food-offer',
      signal('signal:breakfast', 'actor:jarrod'),
    ),
  ],
  budget: { maxDepth: 8, maxSignals: 20 },
});

const counterfactual = (): CascadeScenario => ({
  id: 'scenario:counterfactual',
  seeds: [signal('signal:breakfast-plan', 'actor:jarrod', 'observed')],
  rules: [
    rule(
      'rule:plan-walk',
      'signal:breakfast-plan',
      signal('signal:walk-route', 'actor:jarrod'),
    ),
    rule(
      'rule:walk-cafe',
      'signal:walk-route',
      signal('signal:cafe-contact', 'actor:cafe'),
    ),
    rule(
      'rule:cafe-breakfast',
      'signal:cafe-contact',
      signal('signal:breakfast', 'actor:jarrod'),
    ),
  ],
  budget: { maxDepth: 8, maxSignals: 20 },
});

const anchor: CounterfactualAnchor = {
  id: 'anchor:breakfast-plan',
  eventRef: 'event:breakfast-plan',
  evidenceRefs: ['evidence:plan'],
  observerRef: 'actor:jarrod',
  standing: 'declared',
  provenanceRef: 'prov:anchor',
};

const intervention: CounterfactualIntervention = {
  id: 'intervention:route-change',
  anchorRef: 'anchor:breakfast-plan',
  baselineScenarioId: 'scenario:baseline',
  counterfactualScenarioId: 'scenario:counterfactual',
  changedRefs: ['rule:plan-call', 'rule:plan-walk'],
  standing: 'declared',
  provenanceRef: 'prov:intervention',
};

describe('HOLNAANATA counterfactual intervention field', () => {
  test('small intervention produces an inspectable branch divergence without causal proof', () => {
    const receipt = compareCounterfactualBranches(
      anchor,
      intervention,
      baseline(),
      counterfactual(),
    );

    expect(receipt.firstDivergenceDepth).toBe(1);
    expect(receipt.basinRelation).toBe('same-terminal-basin');
    expect(receipt.terminalClosureSimilarity.exactMatch).toBe(true);
    expect(receipt.surfaceArea.changedSignalCount).toBeGreaterThan(0);
    expect(receipt.surfaceArea.affectedActorRefs).toContain('actor:friend');
    expect(receipt.surfaceArea.affectedActorRefs).toContain('actor:cafe');
    expect(receipt.amplification.declaredPerturbationCount).toBe(2);
    expect(receipt.amplification.lyapunovExponentClaimed).toBe(false);
    expect(receipt.amplification.causalEffectClaimed).toBe(false);
    expect(receipt.causalProofClaimed).toBe(false);
    expect(receipt.inevitabilityClaimed).toBe(false);
  });

  test('observer memory can preserve branch-foreign receipts without making them current truth', () => {
    const memory = reconcileObserverBranchMemory(
      {
        id: 'memory:old-branch',
        observerRef: 'actor:jarrod',
        rememberedScenarioId: 'scenario:baseline',
        memoryRefs: ['signal:call-friend', 'signal:breakfast'],
        acquiredAt: '2026-09-20T09:30:00Z',
        provenanceRef: 'prov:memory',
      },
      'scenario:counterfactual',
      ['signal:breakfast-plan', 'signal:walk-route', 'signal:cafe-contact', 'signal:breakfast'],
    );

    expect(memory.crossBranchMemory).toBe(true);
    expect(memory.compatibleMemoryRefs).toEqual(['signal:breakfast']);
    expect(memory.branchForeignMemoryRefs).toEqual(['signal:call-friend']);
    expect(memory.memoryTruthClaimed).toBe(false);
    expect(memory.authorityGranted).toBe(false);
  });

  test('minimal cut search is explicitly limited to supplied variants', () => {
    const goodOne: InterventionVariant = {
      id: 'variant:one-change',
      interventionRefs: ['intervention:a'],
      scenario: counterfactual(),
      provenanceRef: 'prov:variant-one',
    };
    const goodTwo: InterventionVariant = {
      id: 'variant:two-change',
      interventionRefs: ['intervention:a', 'intervention:b'],
      scenario: counterfactual(),
      provenanceRef: 'prov:variant-two',
    };
    const bad: InterventionVariant = {
      id: 'variant:no-breakfast',
      interventionRefs: ['intervention:c'],
      scenario: {
        id: 'scenario:no-breakfast',
        seeds: [signal('signal:breakfast-plan', 'actor:jarrod', 'observed')],
        rules: [
          rule(
            'rule:plan-nothing',
            'signal:breakfast-plan',
            signal('signal:no-contact', 'actor:jarrod'),
          ),
        ],
        budget: { maxDepth: 8, maxSignals: 20 },
      },
      provenanceRef: 'prov:variant-bad',
    };

    const receipt = findMinimalInterventionCuts(
      baseline(),
      [goodTwo, bad, goodOne],
      { requireTerminalSignalIds: ['signal:breakfast'] },
    );

    expect(receipt.minimalCardinality).toBe(1);
    expect(receipt.minimalVariantIds).toEqual(['variant:one-change']);
    expect(receipt.satisfyingVariantIds).toEqual([
      'variant:one-change',
      'variant:two-change',
    ]);
    expect(receipt.suppliedVariantSpaceOnly).toBe(true);
    expect(receipt.globalMinimalityClaimed).toBe(false);
    expect(receipt.causalProofClaimed).toBe(false);
  });
});
