import { readFileSync, writeFileSync } from 'node:fs';
import { network, evidence } from './horizon.mjs';
import { reconcile } from './match.mjs';
import { isDeepStrictEqual } from 'node:util';
const sample = JSON.parse(
  readFileSync(new URL('./sample.json', import.meta.url)),
);
const { spec } = sample;
let { transactions } = sample;
if (!process.argv.includes('--offline')) {
  await network();
  transactions = await Promise.all(spec.hashes.map(evidence));
  if (!isDeepStrictEqual(sample.transactions, transactions))
    throw Error(
      'Live records differ from the bundled evidence. Stop and review.',
    );
  console.log(
    'Testnet verified · both transaction headers and all operations match the snapshot.',
  );
} else console.log('Snapshot only. No network read.');
const [a, b] = transactions;
const views = [
  reconcile({ ...spec, hashes: [a.tx.hash] }, [a]),
  reconcile(spec, [a, b]),
  reconcile(spec, [a, b, a]),
];
const report = { ...sample, views };
const html = readFileSync(
  new URL('./template.html', import.meta.url),
  'utf8',
).replace('/*DATA*/', () => JSON.stringify(report).replaceAll('<', '\\u003c'));
writeFileSync('docs/index.html', html);
console.table(
  views[1].events.map(({ id, ref, amount, decision }) => ({
    id,
    ref,
    amount,
    decision,
  })),
);
console.log(
  'Open docs/index.html in a browser to inspect each operation. No value transferred.',
);
