import { describe, expect, test } from 'bun:test';
import {
  hashReceipt,
  receiptFindings,
  type ContinuityReceipt,
} from '../../src/lib/holonata/receipt-chain';

const first: ContinuityReceipt = {
  id: 'receipt:first',
  payloadHash: 'payload:first',
  actorRef: 'actor:one',
  at: '2026-09-20T08:00:00+10:00',
};

describe('Holoñata continuity receipt chain', () => {
  test('links ordered receipts by a browser-safe digest of the predecessor', async () => {
    const second: ContinuityReceipt = {
      id: 'receipt:second',
      previousHash: await hashReceipt(first),
      payloadHash: 'payload:second',
      actorRef: 'actor:two',
      at: '2026-09-20T00:01:00Z',
    };

    expect(await receiptFindings([first, second], await hashReceipt(second))).toEqual([]);
    expect(await hashReceipt(first)).toMatch(/^[a-f0-9]{64}$/);
  });

  test('detects changed predecessor content and missing links', async () => {
    const second: ContinuityReceipt = {
      id: 'receipt:second',
      previousHash: await hashReceipt(first),
      payloadHash: 'payload:second',
      actorRef: 'actor:two',
      at: '2026-09-20T00:01:00Z',
    };

    expect(
      await receiptFindings(
        [{ ...first, payloadHash: 'payload:changed' }, second],
        await hashReceipt(second),
      ),
    ).toContain('receipt:second: broken receipt chain');
    expect(
      await receiptFindings(
        [first, { ...second, previousHash: undefined }],
        await hashReceipt(second),
      ),
    ).toContain('receipt:second: previousHash is required');
  });

  test('detects mutation of the final receipt using an independently retained head hash', async () => {
    const second: ContinuityReceipt = {
      id: 'receipt:second',
      previousHash: await hashReceipt(first),
      payloadHash: 'payload:second',
      actorRef: 'actor:two',
      at: '2026-09-20T00:01:00Z',
    };

    expect(
      await receiptFindings(
        [first, { ...second, actorRef: 'actor:changed' }],
        await hashReceipt(second),
      ),
    ).toContain('receipt head does not match expected hash');
    expect(await receiptFindings([first, second])).toContain(
      'expected head hash is required',
    );
  });

  test('requires a complete chain origin and valid receipt timestamps', async () => {
    expect(
      await receiptFindings([
        { ...first, previousHash: 'outside-window' },
        {
          id: 'receipt:invalid',
          payloadHash: 'payload:invalid',
          actorRef: 'actor:three',
          at: 'not-a-time',
        },
      ], 'trusted-head'),
    ).toEqual([
      'receipt:first: first receipt cannot name a predecessor',
      'receipt:invalid: receipt at must be a valid timestamp',
      'receipt:invalid: previousHash is required',
      'expected head hash must be a SHA-256 digest',
    ]);
  });
});
