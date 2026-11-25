import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspectPrincipalLink, CONTRACT } from './principal-link.mjs';
import { resolveIdentity } from '../../src/lib/holonata/identity-registry.ts';
import {
  evaluateAuthority,
  compareAuthorityToOccurrence,
} from '../../src/lib/holonata/authority-receipts.ts';

// Reserved synthetic issuer; no real account, token, credential or recovery code.
const query = () => ({
  issuer: 'https://identity.example.invalid',
  subject: 'fixture:subject:a',
  tenantId: 'fixture:tenant:a',
});
const principal = () => ({
  id: 'fixture:principal:a',
  tenantId: 'fixture:tenant:a',
  status: 'active',
});
const link = () => ({
  ...query(),
  principalId: principal().id,
  status: 'active',
  evidenceRef: 'fixture:evidence:explicit-binding',
});
const inspect = (q = query(), p = [principal()], l = [link()]) =>
  inspectPrincipalLink(q, p, l);

function expectStanding(value, standing, principalId = null,
  tenantId = principalId === null ? null : query().tenantId) {
  assert.deepEqual(value, {
    contract: CONTRACT,
    standing,
    principalId,
    tenantId,
    authenticationGranted: false,
    authorityGranted: false,
    sessionIssued: false,
  });
}

test('an explicit exact link resolves data without authenticating or granting authority', () => {
  expectStanding(inspect(), 'link-resolved', principal().id);
});

test('resolution does not create, merge or mutate source records', () => {
  const inputs = [query(), [principal()], [link()]];
  const before = structuredClone(inputs);
  inspectPrincipalLink(...inputs);
  assert.deepEqual(inputs, before);
  const value = inspect();
  assert.ok(Object.isFrozen(value));
  assert.throws(() => { value.authorityGranted = true; }, TypeError);
});

test('missing explicit link remains typed absence', () => {
  expectStanding(inspect(query(), [principal()], []), 'link-absent');
});

for (const [key, replacement] of [
  ['issuer', 'https://other.example.invalid'],
  ['subject', 'fixture:subject:b'],
  ['tenantId', 'fixture:tenant:b'],
]) {
  test(`a different ${key} cannot reuse a link`, () => {
    expectStanding(inspect({ ...query(), [key]: replacement }), 'link-absent');
  });
}

test('the same issuer and subject resolve independently in different tenants', () => {
  const qB = { ...query(), tenantId: 'fixture:tenant:b' };
  const pB = { ...principal(), id: 'fixture:principal:b', tenantId: qB.tenantId };
  const lB = { ...link(), ...qB, principalId: pB.id };
  const principals = [principal(), pB];
  const links = [link(), lB];
  expectStanding(inspect(query(), principals, links), 'link-resolved', principal().id);
  expectStanding(inspect(qB, principals, links), 'link-resolved', pB.id, qB.tenantId);
});

test('a shared principal ID never erases the resolved tenant context', () => {
  const qB = { ...query(), tenantId: 'fixture:tenant:b' };
  const principals = [principal(), { ...principal(), tenantId: qB.tenantId }];
  const links = [link(), { ...link(), ...qB }];
  expectStanding(inspect(query(), principals, links), 'link-resolved', principal().id);
  expectStanding(inspect(qB, principals, links), 'link-resolved', principal().id, qB.tenantId);
});

test('a link cannot resolve its owner from another tenant', () => {
  expectStanding(inspect(query(), [
    { ...principal(), tenantId: 'fixture:tenant:b' },
  ]), 'principal-absent');
});

test('issuer and subject are exact; no case-folding or URL normalization links accounts', () => {
  expectStanding(inspect({ ...query(), issuer: `${query().issuer}/` }), 'link-absent');
  expectStanding(inspect({ ...query(), subject: query().subject.toUpperCase() }), 'link-absent');
});

test('semantic alias resolution cannot substitute for an explicit account binding', () => {
  const semantic = [{
    id: principal().id,
    kind: 'human',
    aliases: [{
      value: 'fixture:display-name', namespace: 'name', version: '1',
      evidenceRef: 'fixture:evidence:alias',
    }],
  }];
  assert.equal(resolveIdentity('fixture:display-name', semantic)?.id, principal().id);
  expectStanding(inspect({ ...query(), subject: 'fixture:display-name' }, [principal()], []), 'link-absent');
  expectStanding(inspect(query(), [principal()], [
    { ...link(), principalId: 'fixture:display-name' },
  ]), 'principal-absent');
});

test('a revoked link stays revoked', () => {
  expectStanding(inspect(query(), [principal()], [
    { ...link(), status: 'revoked' },
  ]), 'link-revoked');
});

for (const second of [
  ['duplicate', () => link()],
  ['different principal', () => ({ ...link(), principalId: 'fixture:principal:b' })],
  ['active plus revoked', () => ({ ...link(), status: 'revoked' })],
]) {
  test(`${second[0]} bindings fail closed regardless of order`, () => {
    const links = [link(), second[1]()];
    expectStanding(inspect(query(), [principal()], links), 'link-conflicted');
    expectStanding(inspect(query(), [principal()], links.toReversed()), 'link-conflicted');
  });
}

test('missing principal remains absence without auto-creation', () => {
  expectStanding(inspect(query(), []), 'principal-absent');
});

test('duplicate principal records fail closed', () => {
  expectStanding(inspect(query(), [principal(), principal()]), 'principal-conflicted');
});

for (const status of ['suspended', 'closed']) {
  test(`${status} principal cannot resolve as active`, () => {
    expectStanding(inspect(query(), [{ ...principal(), status }]), 'principal-inactive');
  });
}

for (const [name, makeInputs] of [
  ['missing query', () => [null, [], []]],
  ['missing scope', () => [{ issuer: query().issuer, subject: query().subject }, [], []]],
  ['blank scope', () => [{ ...query(), tenantId: '' }, [], []]],
  ['padded subject', () => [{ ...query(), subject: ' padded ' }, [], []]],
  ['non-string subject', () => [{ ...query(), subject: 123 }, [], []]],
  ['malformed principals', () => [query(), null, [link()]]],
  ['malformed links', () => [query(), [principal()], null]],
  ['unknown principal status', () => [query(), [{ ...principal(), status: 'founder' }], [link()]]],
  ['unknown link status', () => [query(), [principal()], [{ ...link(), status: 'approved' }]]],
  ['blank stable ID', () => [query(), [{ ...principal(), id: '' }], [link()]]],
  ['missing provenance', () => [query(), [principal()], [{ ...link(), evidenceRef: '' }]]],
  ['null principal', () => [query(), [null], [link()]]],
  ['null link', () => [query(), [principal()], [null]]],
]) {
  test(`${name} is invalid and grants nothing`, () => {
    expectStanding(inspectPrincipalLink(...makeInputs()), 'invalid-input');
  });
}

test('email, founder, role and asserted verification fields cannot invent a link', () => {
  expectStanding(inspect({
    ...query(), email: 'same-name@example.invalid', founder: true, role: 'admin',
    verified: true, principalId: principal().id,
  }, [principal()], []), 'link-absent');
});

test('witness assertions cannot grant authentication or repair a revoked link', () => {
  const witness = { outcome: 'allowed', authorityGranted: true, verified: true };
  expectStanding(inspect({ ...query(), witness }), 'link-resolved', principal().id);
  expectStanding(inspect({ ...query(), witness }, [principal()], [
    { ...link(), status: 'revoked', witness },
  ]), 'link-revoked');
});

test('observing a resolved link cannot rewrite the existing authority receipt', () => {
  const resolution = inspect();
  const request = {
    id: 'fixture:request:a', actorId: resolution.principalId,
    capability: 'fixture:write', resourceId: 'fixture:artifact:a',
    at: '2026-11-25T00:00:00.000Z',
  };
  const receipt = evaluateAuthority([], request);
  const before = structuredClone(receipt);
  assert.equal(receipt.standing, 'absent');
  assert.equal(receipt.authorityGranted, false);
  assert.equal(compareAuthorityToOccurrence(receipt, true).relation, 'observed-without-authority');
  assert.deepEqual(receipt, before);
  expectStanding(resolution, 'link-resolved', principal().id);
});
