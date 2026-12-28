import { readFileSync } from 'node:fs';
import { network, evidence } from './horizon.mjs';
import { reconcile } from './match.mjs';
const arg = process.argv[2];
if (!arg)
  throw Error(
    'Pass a trusted testnet invoice manifest, e.g. node check.mjs sample.json',
  );
const input = JSON.parse(readFileSync(arg, 'utf8'));
const spec = input.spec ?? input;
if (
  !Array.isArray(spec.hashes) ||
  spec.hashes.length > 20 ||
  spec.network !== 'stellar-testnet'
)
  throw Error(
    'Use a Stellar testnet manifest with at most 20 transaction hashes',
  );
await network();
const records = [];
for (const hash of spec.hashes) records.push(await evidence(hash));
console.log(JSON.stringify(reconcile(spec, records), null, 2));
