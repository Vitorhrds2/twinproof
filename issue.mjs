import {
  Account,
  MuxedAccount,
  Keypair,
  Networks,
  TransactionBuilder,
  Operation,
  Asset,
} from '@stellar/stellar-sdk';
import { read, network, root } from './horizon.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const dir = 'trial-' + Date.now();
await network();
const disposable = Keypair.random(),
  payer = disposable.publicKey(),
  merchant = Keypair.random().publicKey();
await read('https://friendbot.stellar.org/?addr=' + payer);
const source = new Account(
  payer,
  (await read(root + '/accounts/' + payer)).sequence,
);
const sink = new Account(merchant, '0');
const invoices = [
  '9007199254740992',
  '9007199254740993',
  '9007199254740994',
].map((id, i) => ({
  ref: ['audio', 'captions', 'thumbnail'][i],
  id,
  address: new MuxedAccount(sink, id).accountId(),
  amount: '2.5000000',
}));
const spec = {
  network: 'stellar-testnet',
  payer,
  merchant,
  invoices,
  hashes: [],
};
mkdirSync(dir);
const store = () =>
  writeFileSync(dir + '/spec.json', JSON.stringify(spec, null, 2) + '\n');
const pay = (destination, amount = '2.5000000') =>
  Operation.payment({ destination, asset: Asset.native(), amount });
const [a, b, c] = invoices.map((i) => i.address);
for (const actions of [
  [
    Operation.createAccount({ destination: merchant, startingBalance: '5' }),
    pay(a),
    pay(b),
    pay(merchant),
    pay(c, '2.4999999'),
  ],
  [pay(a), pay(c)],
]) {
  const builder = new TransactionBuilder(source, {
    networkPassphrase: Networks.TESTNET,
    fee: '1000',
  });
  for (const op of actions) builder.addOperation(op);
  const tx = builder.setTimeout(150).build();
  tx.sign(disposable);
  const hash = Buffer.from(tx.hash()).toString('hex');
  spec.hashes.push(hash);
  store();
  console.log(dir, hash);
  const receipt = await read(root + '/transactions', {
    method: 'POST',
    body: new URLSearchParams({ tx: tx.toXDR() }),
  });
  if (!receipt.successful || receipt.hash !== hash)
    throw Error('Unconfirmed. Query by hash before taking further action.');
  console.log('confirmed', receipt.ledger);
}
