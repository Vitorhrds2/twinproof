import { network, evidence } from './horizon.mjs';
import { reconcile } from './match.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const spec = JSON.parse(readFileSync(process.argv[2] + '/spec.json'));
await network();
const transactions = await Promise.all(spec.hashes.map(evidence));
const r = reconcile(spec, transactions);
console.log(
  r.matches,
  r.open,
  r.events.map((e) => e.decision),
);
writeFileSync(
  process.argv[2] + '/sample.json',
  JSON.stringify({ spec, transactions }, null, 2) + '\n',
);
