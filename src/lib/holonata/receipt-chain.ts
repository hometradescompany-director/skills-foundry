export interface ContinuityReceipt {
  id: string;
  previousHash?: string;
  payloadHash: string;
  actorRef: string;
  at: string;
}

const normalizedTime = (value: string): string => {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) {
    throw new Error('receipt at must be a valid timestamp');
  }
  return new Date(parsed).toISOString();
};

const receiptBytes = (receipt: ContinuityReceipt) =>
  new TextEncoder().encode(
    JSON.stringify([
      receipt.id,
      receipt.previousHash ?? null,
      receipt.payloadHash,
      receipt.actorRef,
      normalizedTime(receipt.at),
    ]),
  );

export async function hashReceipt(
  receipt: ContinuityReceipt,
): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    receiptBytes(receipt),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

export async function receiptFindings(
  receipts: readonly ContinuityReceipt[],
  expectedHeadHash?: string,
): Promise<string[]> {
  const findings: string[] = [];
  const ids = new Set<string>();
  let previousAt = Number.NEGATIVE_INFINITY;

  if (receipts.length === 0) {
    findings.push('receipt chain requires at least one receipt');
    return findings;
  }

  for (let index = 0; index < receipts.length; index += 1) {
    const receipt = receipts[index]!;
    if (!receipt.id) findings.push('receipt id is required');
    if (ids.has(receipt.id)) {
      findings.push(`duplicate receipt id: ${receipt.id}`);
    }
    ids.add(receipt.id);

    if (!receipt.payloadHash) {
      findings.push(`${receipt.id}: payloadHash is required`);
    }
    if (!receipt.actorRef) {
      findings.push(`${receipt.id}: actorRef is required`);
    }

    let validTime = true;
    try {
      normalizedTime(receipt.at);
    } catch {
      validTime = false;
      findings.push(`${receipt.id}: receipt at must be a valid timestamp`);
    }
    const currentAt = Date.parse(receipt.at);
    if (validTime) {
      if (currentAt < previousAt) {
        findings.push(`${receipt.id}: receipt chain is not append-ordered`);
      }
      previousAt = currentAt;
    }

    if (index === 0) {
      if (receipt.previousHash !== undefined) {
        findings.push(`${receipt.id}: first receipt cannot name a predecessor`);
      }
      continue;
    }

    const previous = receipts[index - 1]!;
    if (!receipt.previousHash) {
      findings.push(`${receipt.id}: previousHash is required`);
      continue;
    }
    if (!previous.payloadHash || !previous.actorRef || !previous.id || !validTime) {
      findings.push(`${receipt.id}: predecessor receipt is incomplete`);
      continue;
    }

    let expectedPreviousHash: string;
    try {
      expectedPreviousHash = await hashReceipt(previous);
    } catch {
      findings.push(`${receipt.id}: predecessor receipt is incomplete`);
      continue;
    }
    if (receipt.previousHash !== expectedPreviousHash) {
      findings.push(`${receipt.id}: broken receipt chain`);
    }
  }

  if (!expectedHeadHash) {
    findings.push('expected head hash is required');
  } else if (!/^[a-f0-9]{64}$/.test(expectedHeadHash)) {
    findings.push('expected head hash must be a SHA-256 digest');
  } else {
    try {
      if (expectedHeadHash !== (await hashReceipt(receipts.at(-1)!))) {
        findings.push('receipt head does not match expected hash');
      }
    } catch {
      findings.push('receipt head is incomplete');
    }
  }

  return findings;
}
