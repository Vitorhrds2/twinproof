import { Account, MuxedAccount, StrKey } from '@stellar/stellar-sdk';
const uint = (v) => typeof v === 'string' && /^[1-9]\d*$/.test(v);
function requireThat(ok, why) {
  if (!ok) throw Error(why);
}
export function reconcile(spec, observations) {
  requireThat(
    spec.network === 'stellar-testnet' &&
      StrKey.isValidEd25519PublicKey(spec.payer) &&
      StrKey.isValidEd25519PublicKey(spec.merchant) &&
      spec.payer !== spec.merchant,
    'Check parties/network',
  );
  const orders = new Map(),
    labels = new Set(),
    accepted = new Set(),
    attempts = new Map(),
    seen = new Set(),
    events = [];
  for (const inv of spec.invoices) {
    requireThat(
      uint(inv.id) &&
        BigInt(inv.id) < 1n << 64n &&
        !orders.has(inv.id) &&
        typeof inv.ref === 'string' &&
        inv.ref &&
        !labels.has(inv.ref),
      'Invoice collision or invalid ID',
    );
    requireThat(
      inv.address ===
        new MuxedAccount(new Account(spec.merchant, '0'), inv.id).accountId(),
      'Destination mismatch',
    );
    requireThat(
      typeof inv.amount === 'string' &&
        /^(0|[1-9]\d*)\.\d{7}$/.test(inv.amount) &&
        inv.amount !== '0.0000000',
      'Invalid price',
    );
    orders.set(inv.id, inv);
    labels.add(inv.ref);
  }
  const items = [],
    hashes = new Set(spec.hashes);
  requireThat(
    hashes.size > 0 && hashes.size === spec.hashes.length,
    'Bad manifest',
  );
  for (const { tx, ops } of observations) {
    requireThat(
      /^[a-f0-9]{64}$/.test(tx.hash) &&
        hashes.has(tx.hash) &&
        tx.successful === true &&
        tx.source_account === spec.payer &&
        Number.isSafeInteger(tx.ledger) &&
        tx.ledger > 0 &&
        tx.operation_count === ops.length &&
        ops.length > 0,
      'Batch unverifiable',
    );
    const ids = new Set();
    for (const op of ops) {
      requireThat(
        uint(op.id) &&
          !ids.has(op.id) &&
          tx.hash === op.transaction_hash &&
          op.transaction_successful === true,
        'Invalid operation proof',
      );
      ids.add(op.id);
      const row = JSON.stringify(
        Object.keys(op)
          .sort()
          .map((k) => [k, op[k]]),
      );
      requireThat(
        !attempts.has(op.id) || attempts.get(op.id) === row,
        'Conflicting operation',
      );
      attempts.set(op.id, row);
      items.push(op);
    }
  }
  for (const hash of hashes)
    requireThat(
      observations.some((x) => x.tx.hash === hash),
      'Missing receipt',
    );
  items.sort((a, b) =>
    BigInt(a.id) < BigInt(b.id) ? -1 : a.id === b.id ? 0 : 1,
  );
  for (const op of items) {
    if (op.type !== 'payment') continue;
    const inv = orders.get(op.to_muxed_id);
    let decision = 'match';
    if (seen.has(op.id)) decision = 'replay';
    else if (
      op.from !== spec.payer ||
      op.from_muxed ||
      op.to !== spec.merchant ||
      op.asset_type !== 'native'
    )
      decision = 'wrong_route';
    else if (!inv || op.to_muxed !== inv.address) decision = 'unassigned';
    else if (op.amount !== inv.amount) decision = 'amount_mismatch';
    else if (accepted.has(inv.id)) decision = 'extra_payment';
    else accepted.add(inv.id);
    seen.add(op.id);
    events.push({
      id: op.id,
      hash: op.transaction_hash,
      ref: inv?.ref ?? null,
      amount: op.amount,
      decision,
    });
  }
  return {
    matches: [...accepted].map((id) => orders.get(id).ref),
    open: spec.invoices.filter((i) => !accepted.has(i.id)).map((i) => i.ref),
    events,
  };
}
