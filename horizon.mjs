export const root = 'https://horizon-testnet.stellar.org';
export async function read(url, options = {}) {
  const r = await fetch(url, {
    ...options,
    redirect: 'error',
    signal: AbortSignal.timeout(42000),
  });
  if (!r.ok) {
    const codes = (await r.json().catch(() => ({}))).extras?.result_codes;
    throw Error(
      'HTTP ' +
        r.status +
        ' ' +
        new URL(url).pathname +
        ' ' +
        JSON.stringify(codes ?? ''),
    );
  }
  return r.json();
}
export async function network() {
  const r = await read(root + '/');
  if (r.network_passphrase !== 'Test SDF Network ; September 2015')
    throw Error('Testnet required');
}
export async function evidence(hash) {
  if (!/^[a-f0-9]{64}$/.test(hash)) throw Error('Malformed reference');
  const path = root + '/transactions/' + hash;
  const [tx, ops] = await Promise.all([
    read(path),
    read(path + '/operations?limit=200&order=asc'),
  ]);
  const select = (v, fields) =>
    Object.fromEntries(
      fields
        .split(' ')
        .filter((k) => k in v)
        .map((k) => [k, v[k]]),
    );
  return {
    tx: select(
      tx,
      'hash successful ledger created_at operation_count source_account',
    ),
    ops: ops._embedded.records.map((v) =>
      select(
        v,
        'id transaction_hash transaction_successful type from from_muxed to to_muxed to_muxed_id asset_type amount',
      ),
    ),
  };
}
