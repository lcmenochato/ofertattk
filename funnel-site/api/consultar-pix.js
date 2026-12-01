const API_BASE = (process.env.FLEVO_BASE_URL || process.env.FLEVO_API_URL || 'https://pagamento-processador.org.ua').replace(/\/$/, '');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Método não permitido.' });
  }
  const apiKey = process.env.FLEVO_SECRET_KEY;
  const id = String(req.query && req.query.id || '').trim();
  if (!apiKey) return res.status(503).json({ ok: false, error: 'Pagamento indisponível.' });
  if (!id || id.length > 100) return res.status(400).json({ ok: false, error: 'Identificador inválido.' });

  try {
    const url = new URL(`${API_BASE}/api/v1/query`);
    url.searchParams.set('action', 'get_transaction');
    url.searchParams.set('id', id);
    const upstream = await fetch(url, {
      headers: { 'X-API-Key': apiKey },
      signal: AbortSignal.timeout(10000)
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error('[Flevo] transaction query failed:', upstream.status);
      return res.status(502).json({ ok: false, error: 'Não foi possível consultar o pagamento.' });
    }
    return res.status(200).json({
      ok: true,
      id: result.id || id,
      status: String(result.status || 'pending').toLowerCase(),
      qr_code: result.qr_code || '',
      qr_code_base64: result.qr_code_base64 || '',
      amount: result.amount
    });
  } catch (error) {
    console.error('[Flevo] transaction query request failed:', error && error.message);
    return res.status(502).json({ ok: false, error: 'Não foi possível consultar o pagamento.' });
  }
};
