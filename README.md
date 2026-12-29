# Twinproof

**One hash. Two paid jobs.** An open-source Stellar testnet reconciliation lab for freelance studios and agent marketplaces. A client batches several equal-price jobs into one transaction. Should the studio release the audio, captions and thumbnail? Try to answer using only the transaction total.

[Try the interactive case](https://vitorhrds2.github.io/twinproof/) · [Watch the 39-second walkthrough](https://vitorhrds2.github.io/twinproof/walkthrough.mp4)

The silent walkthrough uses the reconciliation output from the two recorded Stellar testnet transactions. Watch the thumbnail payment miss by one stroop, then compare an extra audio payment with a replay of the same receipt. The animation illustrates the decisions. You can inspect the underlying operation IDs in the interactive case.

[Open the interactive case locally](docs/index.html) by downloading the HTML file and opening it in a browser. No wallet, sign-in, network call or real payment. The page is a generated replay of two transactions we created for Full Orbit. The example studio and orders are fictitious.

## How to run

With Node.js 22.12+ and npm, from the repository root:

```sh
npm ci --ignore-scripts && npm start && npm run preview
```

Open http://127.0.0.1:46917/ and use the three checkpoints. Stop with Ctrl+C. No environment variables. `npm start` checks the network, queries both transaction headers and operation lists on Horizon, compares the selected fields against the recorded evidence, runs the matcher and renders the HTML. If live verification fails, the command stops. After a testnet reset or when offline, use `npm run offline && npm run preview` with dependencies installed. Offline replay cannot establish live inclusion. Run `npm test` for 20 deterministic checks.

## Try to break the accounting

| Checkpoint | Ready | Review | Ignored | What changed |
| --- | ---: | ---: | ---: | --- |
| [First batch · ledger 6492732](https://horizon-testnet.stellar.org/transactions/ad6bf8d658d6587772edef629d25fcae51e49937ae6a4492051fcea18ab20ba3/operations) | 2 | 2 | 0 | Audio and captions clear. Another 2.5 went to the base account. The thumbnail is one stroop short. |
| [Next batch · ledger 6492733](https://horizon-testnet.stellar.org/transactions/7bf1b2a0baac7777f00aa91ab5cceecfdfa73fbefafdc29821a91fd33b1edbfd/operations) | 3 | 3 | 0 | Audio was paid twice. The thumbnail received a new exact payment. Both the earlier partial and the extra remain reviewable. |
| Replay first locally | 3 | 3 | 4 | Four receipts arrive twice. No new transfers occurred. Export the decisions as JSON. |

A transaction-level deduplicator loses a legitimate sale. A balance-based check releases an underpaid job. Retrying every receipt risks duplicate fulfillment. Twinproof groups work by invoice, receipts by operation, and transport by transaction. A second transfer for a settled invoice needs human review. A second sighting of the original operation needs no action.

The first two invoice IDs are 9007199254740992 and 9007199254740993. Try converting them to JavaScript Number. They become equal. Stellar [muxed accounts](https://developers.stellar.org/docs/build/guides/transactions/pooled-accounts-muxed-accounts-memos) let us encode each reference separately in a destination while keeping one receiving account. We preserve decimal strings, reconstruct each address and order operations using BigInt. Only an exact, successful native payment from the expected payer to the expected destination matches.

## Use a different batch

Make a trusted manifest following the `spec` section in [sample.json](sample.json). Run `node check.mjs path/to/manifest.json` for a live JSON report with up to 20 testnet hashes. The CLI ignores any local transaction records, fixes the API host and reads operations from Horizon. Use new references for new jobs. The dashboard is a guided case specific to the bundled studio example.

To create fresh evidence optionally run `npm run issue`. It generates disposable accounts in memory, uses the free Stellar Friendbot faucet and submits two testnet transactions. It never accepts a wallet or imports a key. Inspect the printed directory and hashes first. Use `node check.mjs trial-EXAMPLE/spec.json` to read back the new batch, or `node refresh.mjs trial-EXAMPLE` to save that directory's snapshot. If submission is interrupted, look up the recorded hash before doing anything else.

## Boundaries

- Only the supplied batch is reconciled. The payer and merchant come from a trusted manifest, and the API is trusted for public testnet history. No independent consensus verification, chain-wide discovery, issued assets, path payments, Soroban transfers or fee-bump support is claimed.
- Decisions are recomputed from the full input. A production integration would need durable uniqueness and an atomic fulfillment queue. This tool never moves real funds or releases files. It does not auto-refund, net short payments or combine transfers.
- Public testnet evidence may expire. [Stellar test network guidance](https://developers.stellar.org/docs/networks/index). Only public addresses and transaction information are in the sample.
- Built during Stellar Hacks Full Orbit with substantial OpenAI Codex assistance including design, code, documentation, testing, the animated walkthrough and the testnet demonstration. No customer data. MIT license.
