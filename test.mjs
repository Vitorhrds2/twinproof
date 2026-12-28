import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reconcile } from './match.mjs';
const data = JSON.parse(
  readFileSync(new URL('./sample.json', import.meta.url)),
);
const {
  spec,
  transactions: [a, b],
} = data;
const both = () => reconcile(spec, [a, b]);
test('same payer, amount, recipient and hash still settle two different orders', () => {
  const once = reconcile({ ...spec, hashes: [a.tx.hash] }, [a]);
  assert.equal(Number(spec.invoices[0].id), Number(spec.invoices[1].id));
  assert.deepEqual(once.matches, ['audio', 'captions']);
  assert.deepEqual(once.open, ['thumbnail']);
  assert.deepEqual(
    once.events.map((e) => e.decision),
    ['match', 'match', 'unassigned', 'amount_mismatch'],
  );
});
test('a second real payment is reviewable, not a replay', () => {
  const r = both();
  assert.deepEqual(r.matches, ['audio', 'captions', 'thumbnail']);
  assert.deepEqual(r.open, []);
  assert.deepEqual(
    r.events.map((e) => e.decision),
    [
      'match',
      'match',
      'unassigned',
      'amount_mismatch',
      'extra_payment',
      'match',
    ],
  );
});
test('out of order batches and identical repeated evidence', () => {
  assert.deepEqual(reconcile(spec, [b, a]), both());
  const r = reconcile(spec, [b, a, b, a]);
  assert.deepEqual(r.matches, both().matches);
  assert.equal(r.events.filter((e) => e.decision === 'replay').length, 6);
});
for (const [reason, modify] of Object.entries({
  'wrong network': (d) => (d.spec.network = 'public'),
  'failed transaction': (d) => (d.transactions[0].tx.successful = false),
  'partial page': (d) => d.transactions[0].ops.pop(),
  'unbound hash': (d) =>
    (d.transactions[0].ops[1].transaction_hash = b.tx.hash),
  'operation failed': (d) =>
    (d.transactions[0].ops[1].transaction_successful = false),
  'rounded numeric reference': (d) =>
    (d.spec.invoices[0].id = Number(d.spec.invoices[0].id)),
  'conflicting recipient': (d) =>
    (d.spec.invoices[0].address = spec.invoices[1].address),
  'duplicate reference': (d) => d.spec.invoices.push(d.spec.invoices[0]),
  'unlisted transaction': (d) => d.spec.hashes.pop(),
  'missing receipt': (d) => d.transactions.pop(),
  'different contents on repeat': (d) => {
    d.transactions.push(structuredClone(b));
    d.transactions[2].ops[0].amount = '2.5000001';
  },
}))
  test(reason, () => {
    const d = structuredClone(data);
    modify(d);
    assert.throws(() => reconcile(d.spec, d.transactions));
  });
for (const [key, value] of Object.entries({
  from: spec.merchant,
  to: spec.payer,
  asset_type: 'credit_alphanum4',
  amount: '2.5000001',
  to_muxed_id: spec.invoices[1].id,
  to_muxed: spec.invoices[1].address,
})) {
  test('mismatched ' + key + ' cannot release audio', () => {
    const tx = structuredClone(a);
    tx.ops[1][key] = value;
    assert.deepEqual(
      reconcile({ ...spec, hashes: [a.tx.hash] }, [tx]).matches,
      ['captions'],
    );
  });
}
