const API_BASE = (process.env.PINGUPAG_BASE_URL || 'https://pagamento-processador.org.ua').replace(/\/$/, '');
const PRICE_BY_OFFER = { checkout: 2004, up1: 2340 };

function send(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return send(res, 405, { ok: false, error: 'Método não permitido.' });
  }

  const apiKey = process.env.PINGUPAG_API_KEY;
  if (!apiKey) return send(res, 503, { ok: false, error: 'Pagamento indisponível: configure PINGUPAG_API_KEY na Vercel.' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const offer = String(body.offer || 'checkout');
    const amount = PRICE_BY_OFFER[offer];
    const name = String(body.fullName || body.name || '').trim();
    const email = String(body.email || '').trim();
    const phone = String(body.phone || body.telefone || '').replace(/\D/g, '');
    const document = String(body.document || body.cpf || '').replace(/\D/g, '');

    if (!amount) return send(res, 400, { ok: false, error: 'Oferta inválida.' });
    if (name.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{10,11}$/.test(phone) || !/^(\d{11}|\d{14})$/.test(document)) {
      return send(res, 400, { ok: false, error: 'Informe nome, e-mail, celular e CPF/CNPJ válidos.' });
    }

    const reference = `checkout-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const tracking = body.tracking || {};
    const payload = {
      amount,
      description: offer === 'checkout' ? 'Taxa de Verificação - TikTok Bonus' : 'Taxa de IOF',
      reference,
      source: 'api_externa',
      customer: { name, email, phone, document },
      tracking: {
        utm_source: tracking.utm_source || '',
        utm_medium: tracking.utm_medium || '',
        utm_campaign: tracking.utm_campaign || '',
        utm_content: tracking.utm_content || '',
        utm_term: tracking.utm_term || '',
        src: tracking.src || '',
        sck: tracking.sck || ''
      }
    };

    const upstream = await fetch(`${API_BASE}/gateway/v1/transaction`, {
      method: 'POST',
      headers: { 'X-API-Key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(40000)
    });
    const result = await upstream.json().catch(() => ({}));

    if (!upstream.ok || result.status !== 'success' || !(result.transaction_id || result.id)) {
      console.error('[PinguPag] transaction creation failed:', upstream.status, result.message || result.error || 'unexpected response');
      return send(res, 502, { ok: false, error: 'Não foi possível gerar o PIX. Tente novamente.' });
    }

    return send(res, 200, {
      ok: true,
      id: result.transaction_id || result.id,
      transaction_id: result.transaction_id || result.id,
      reference,
      qr_code: result.qr_code || '',
      qr_code_base64: result.qr_code_base64 || '',
      amount: result.amount || amount,
      status: 'pending',
      offer
    });
  } catch (error) {
    console.error('[PinguPag] transaction request failed:', error && error.message);
    return send(res, 502, { ok: false, error: 'Não foi possível gerar o PIX. Tente novamente.' });
  }
};
