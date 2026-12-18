// The skill selects an approved destination bank after T3 registration.
// The connection and credentials come only from the caller's environment.
export async function retain(bank, handoff) {
  const { HINDSIGHT_API_URL: base, HINDSIGHT_API_TOKEN: token } = process.env;
  if (!base) return { status: 'unconfigured' };
  if (!handoff) return { status: 'skipped' };
  if (!bank || !/^[a-z0-9][a-z0-9._:-]*$/i.test(bank) ||
      /^(default|global|general|personal|scratch)$/i.test(bank)) {
    throw new Error('Expected a dedicated project bank ID.');
  }
  const url = new URL(base);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('Use an HTTP(S) Hindsight base URL without credentials or query parameters.');
  }
  const banks = url.href.replace(/\/+$/, '') + '/v1/default/banks';
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  async function request(endpoint, body) {
    const response = await fetch(endpoint, {
      method: body ? 'POST' : 'GET',
      headers: body ? { ...headers, 'Content-Type': 'application/json' } : headers,
      body: body && JSON.stringify(body), redirect: 'error',
      signal: AbortSignal.timeout(body ? 60000 : 5000)
    });
    if (!response.ok) throw new Error('Hindsight HTTP ' + response.status);
    return response.json().catch(() => { throw new Error('Invalid Hindsight response.'); });
  }

  const id = encodeURIComponent(bank);
  const page = await request(banks + '?q=' + id + '&limit=1000');
  if (!page.banks.some(b => b.bank_id === bank)) return { status: 'bank-missing' };
  const result = await request(banks + '/' + id + '/memories', { items: [handoff], async: false });
  if (result.bank_id !== bank || result.success !== true || result.items_count !== 1 ||
      typeof result.async !== 'boolean') {
    throw new Error('Hindsight did not confirm the requested document.');
  }
  return {
    status: result.async ? 'queued' : 'confirmed', bank,
    documentId: handoff.document_id, operationId: result.operation_id
  };
}
