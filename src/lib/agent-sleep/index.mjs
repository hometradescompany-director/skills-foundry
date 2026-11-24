/**
 * Agent-bound sleep reference contract. Pure decisions, no I/O or background work.
 * The host owns authentication, atomic persistence, checkpoint verification and
 * memory promotion. Never expose caller-supplied authority/state as a wire API.
 */
export const FEATURE = 'agent-bound-sleep/v1';
export const FACETS = Object.freeze({
  acedia: 'acedia-rest-policy',
  hypnos: 'hypnos-sleep-lifecycle',
  morpheus: 'morpheus-dream-consolidator',
});

const PHASES = new Set(['awake', 'preparing', 'resting', 'dreaming', 'waking', 'recovery']);
const PERMISSIONS = Object.freeze({
  'request-rest': 'rest', 'save-checkpoint': 'rest',
  'start-dream': 'dream', 'replay-step': 'dream', 'finish-dream': 'dream',
  'request-wake': 'wake', 'confirm-wake': 'wake',
  interrupt: 'recover', recover: 'recover',
});
const BINDING_KEYS = ['tenantId', 'agentId', 'cycleId'];
const STATE_KEYS = new Set(['kind', 'binding', 'policy', 'phase', 'revision', 'lastAt', 'wakeAt',
  'checkpoint', 'candidates', 'dreamSteps', 'dreamStarted', 'recoveryAttempted', 'completed', 'seenRequests']);
const record = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const id = (v) => typeof v === 'string' && v.length > 0 && v.length <= 128 && v.trim() === v && !/[\u0000-\u001f]/.test(v);
const clock = (v) => Number.isSafeInteger(v) && v >= 0;
const bindingValid = (v) => record(v) && BINDING_KEYS.every((k) => id(v[k]));
const sameBinding = (a, b) => bindingValid(a) && bindingValid(b) && BINDING_KEYS.every((k) => a[k] === b[k]);
const copyBinding = (v) => Object.fromEntries(BINDING_KEYS.map((k) => [k, v[k]]));
const finiteBudget = (v, max) => Number.isSafeInteger(v) && v > 0 && v <= max;
const policyValid = (p) => record(p) && finiteBudget(p.maxRestMs, Number.MAX_SAFE_INTEGER)
  && finiteBudget(p.maxDreamSteps, 1024) && finiteBudget(p.maxCandidates, 64) && typeof p.allowDreaming === 'boolean';
const checkpointValid = (p) => bindingValid(p) && id(p.ref) && typeof p.digest === 'string' && /^sha256:[a-f0-9]{64}$/.test(p.digest);

function freeze(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

function cycleValid(s) {
  if (!record(s) || Object.keys(s).some((k) => !STATE_KEYS.has(k)) || s.kind !== FEATURE
    || !bindingValid(s.binding) || !policyValid(s.policy) || !PHASES.has(s.phase)
    || !clock(s.lastAt) || !clock(s.revision) || typeof s.completed !== 'boolean'
    || typeof s.dreamStarted !== 'boolean' || typeof s.recoveryAttempted !== 'boolean'
    || !clock(s.dreamSteps) || s.dreamSteps > s.policy.maxDreamSteps
    || !Array.isArray(s.seenRequests) || s.seenRequests.length !== s.revision
    || !s.seenRequests.every(id) || new Set(s.seenRequests).size !== s.seenRequests.length
    || !Array.isArray(s.candidates) || s.candidates.length > s.policy.maxCandidates) return false;
  if (s.wakeAt !== null && !clock(s.wakeAt)) return false;
  if (s.checkpoint !== null && (!checkpointValid(s.checkpoint) || !sameBinding(s.binding, s.checkpoint))) return false;
  if (['resting', 'dreaming', 'waking'].includes(s.phase) && s.checkpoint === null) return false;
  return s.candidates.every((c) => record(c) && sameBinding(c, s.binding) && id(c.id)
    && c.standing === 'candidate' && c.promotion === 'review-required'
    && c.snapshotRef === s.checkpoint?.ref && c.snapshotDigest === s.checkpoint?.digest
    && typeof c.text === 'string' && Array.isArray(c.evidenceRefs) && c.evidenceRefs.includes(c.snapshotRef));
}

export function createSleepCycle(binding, policy, at) {
  if (!bindingValid(binding)) throw new TypeError('tenantId, agentId and cycleId are required');
  if (!policyValid(policy)) throw new TypeError('explicit finite sleep policy is required');
  if (!clock(at)) throw new TypeError('an explicit nonnegative integer clock is required');
  return freeze({
    kind: FEATURE, binding: copyBinding(binding),
    policy: { maxRestMs: policy.maxRestMs, maxDreamSteps: policy.maxDreamSteps,
      maxCandidates: policy.maxCandidates, allowDreaming: policy.allowDreaming },
    phase: 'awake', revision: 0, lastAt: at, wakeAt: null, checkpoint: null,
    candidates: [], dreamSteps: 0, dreamStarted: false,
    recoveryAttempted: false, completed: false, seenRequests: [],
  });
}

export function transitionSleep(state, command, authority, at) {
  const refuse = (reason) => ({ ok: false, reason, state });
  if (!cycleValid(state)) return refuse('invalid-cycle');
  if (!record(command) || !sameBinding(state.binding, command.binding)) return refuse('binding-mismatch');
  if (typeof command.type !== 'string' || !Object.hasOwn(PERMISSIONS, command.type)) return refuse('unknown-command');
  if (state.completed) return refuse('cycle-completed');
  if (!id(command.requestId)) return refuse('invalid-request-id');
  if (command.expectedRevision !== state.revision) return refuse('stale-revision');
  if (state.seenRequests.includes(command.requestId)) return refuse('duplicate-request');
  if (!clock(at) || at < state.lastAt) return refuse('invalid-clock');
  if (!record(authority) || !sameBinding(state.binding, authority)) return refuse('authority-scope-mismatch');
  if (!id(authority.actorId) || !Array.isArray(authority.permissions)
    || !authority.permissions.includes(PERMISSIONS[command.type])) return refuse('permission-denied');

  const next = structuredClone(state);
  let outcome = 'transition';
  const inPhase = (...phases) => phases.includes(state.phase);
  const checkpointMatches = (p) => checkpointValid(p) && sameBinding(state.binding, p);

  switch (command.type) {
    case 'request-rest':
      if (!inPhase('awake')) return refuse('invalid-transition');
      if (command.consent !== true) return refuse('consent-required');
      if (!clock(command.wakeAt) || command.wakeAt <= at || command.wakeAt - at > state.policy.maxRestMs)
        return refuse('invalid-rest-deadline');
      next.phase = 'preparing';
      next.wakeAt = command.wakeAt;
      break;
    case 'save-checkpoint':
      if (!inPhase('preparing')) return refuse('invalid-transition');
      if (!checkpointValid(command.checkpoint)) return refuse('invalid-checkpoint');
      if (!checkpointMatches(command.checkpoint)) return refuse('checkpoint-binding-mismatch');
      if (at >= state.wakeAt) return refuse('wake-due');
      next.checkpoint = { ...copyBinding(command.checkpoint), ref: command.checkpoint.ref, digest: command.checkpoint.digest };
      next.phase = 'resting';
      break;
    case 'start-dream':
      if (!inPhase('resting')) return refuse('invalid-transition');
      if (!state.policy.allowDreaming) return refuse('dreaming-disabled');
      if (state.dreamStarted) return refuse('already-dreamed');
      if (at >= state.wakeAt) return refuse('wake-due');
      next.phase = 'dreaming';
      next.dreamStarted = true;
      break;
    case 'replay-step': {
      if (!inPhase('dreaming')) return refuse('invalid-transition');
      if (at >= state.wakeAt) return refuse('wake-due');
      if (state.dreamSteps >= state.policy.maxDreamSteps) return refuse('dream-step-budget-exhausted');
      const c = command.candidate;
      if (c !== undefined) {
        if (!record(c) || !id(c.id) || typeof c.text !== 'string' || !c.text.trim() || c.text.length > 8192)
          return refuse('invalid-candidate');
        if ((c.standing !== undefined && c.standing !== 'candidate')
          || (c.promotion !== undefined && c.promotion !== 'review-required')
          || c.authorityGranted === true || c.memoryPromoted === true) return refuse('candidate-promotion-refused');
        if (BINDING_KEYS.some((k) => c[k] !== undefined && c[k] !== state.binding[k])) return refuse('candidate-binding-mismatch');
        if (!Array.isArray(c.evidenceRefs) || c.evidenceRefs.length > 16 || !c.evidenceRefs.every(id)
          || !c.evidenceRefs.includes(state.checkpoint.ref)) return refuse('candidate-provenance-required');
        if (state.candidates.some((existing) => existing.id === c.id)) return refuse('duplicate-candidate');
        if (state.candidates.length >= state.policy.maxCandidates) return refuse('candidate-budget-exhausted');
        next.candidates.push({
          ...copyBinding(state.binding), id: c.id, text: c.text, evidenceRefs: [...c.evidenceRefs],
          snapshotRef: state.checkpoint.ref, snapshotDigest: state.checkpoint.digest,
          standing: 'candidate', promotion: 'review-required',
        });
        outcome = 'candidate-quarantined';
      } else outcome = 'replay-step';
      next.dreamSteps += 1;
      break;
    }
    case 'finish-dream':
      if (!inPhase('dreaming')) return refuse('invalid-transition');
      next.phase = 'resting';
      break;
    case 'request-wake':
      if (inPhase('preparing')) {
        next.phase = 'awake';
        next.completed = true;
        outcome = 'aborted-before-checkpoint';
      } else if (inPhase('resting', 'dreaming')) next.phase = 'waking';
      else return refuse('invalid-transition');
      break;
    case 'confirm-wake':
      if (!inPhase('waking')) return refuse('invalid-transition');
      if (!checkpointMatches(command.checkpoint) || command.checkpoint.ref !== state.checkpoint.ref
        || command.checkpoint.digest !== state.checkpoint.digest) return refuse('restore-mismatch');
      next.phase = 'awake';
      next.completed = true;
      outcome = 'host-attested-restore';
      break;
    case 'interrupt':
      if (!inPhase('preparing', 'resting', 'dreaming', 'waking')) return refuse('invalid-transition');
      if (!['interrupted', 'timeout', 'checkpoint-failure'].includes(command.reason)) return refuse('invalid-interruption');
      if (command.reason === 'timeout' && (state.wakeAt === null || at < state.wakeAt)) return refuse('timeout-not-due');
      next.phase = 'recovery';
      outcome = command.reason;
      break;
    case 'recover':
      if (!inPhase('recovery')) return refuse('invalid-transition');
      if (state.recoveryAttempted) return refuse('recovery-already-attempted');
      next.recoveryAttempted = true;
      if (state.checkpoint === null) {
        next.phase = 'awake';
        next.completed = true;
        outcome = 'aborted-before-checkpoint';
      } else {
        next.phase = 'waking';
        outcome = 'recovery-requested';
      }
      break;
  }

  next.revision += 1;
  next.lastAt = at;
  next.seenRequests.push(command.requestId);
  const receipt = {
    kind: FEATURE, binding: copyBinding(state.binding), actorId: authority.actorId,
    requestId: command.requestId, command: command.type,
    previousRevision: state.revision, revision: next.revision, at,
    from: state.phase, to: next.phase, outcome,
    checkpointRef: next.checkpoint?.ref ?? null,
    authorityGranted: false, memoryPromoted: false,
  };
  return freeze({ ok: true, state: next, receipt });
}
