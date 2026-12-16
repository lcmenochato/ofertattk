const TRUSTPAG_BASE_URL = "https://trust-pag.vercel.app/api/v1";

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.TRUSTPAG_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "TrustPag não configurada no servidor." });
  }

  const body = req.body || {};
  const amount = Number(body.amount);
  const customer = body.customer || {};

  if (!Number.isSafeInteger(amount) || amount < 100) {
    return res.status(400).json({ error: "amount deve ser um inteiro em centavos, mínimo 100." });
  }
  if (typeof customer.name !== "string" || !customer.name.trim()) {
    return res.status(400).json({ error: "customer.name é obrigatório." });
  }
  if (typeof customer.document !== "string" || !customer.document.trim()) {
    return res.status(400).json({ error: "customer.document (CPF/CNPJ) é obrigatório." });
  }

  const externalId = typeof body.externalId === "string" && body.externalId.trim()
    ? body.externalId.trim()
    : undefined;

  const payload = {
    amount,
    customer: {
      name: customer.name.trim(),
      document: customer.document.replace(/\\D/g, ""),
      ...(typeof customer.email === "string" && customer.email.trim() ? { email: customer.email.trim() } : {}),
      ...(typeof customer.phone === "string" && customer.phone.trim() ? { phone: customer.phone.replace(/\\D/g, "") } : {})
    },
    ...(externalId ? { externalId } : {}),
    ...(typeof body.description === "string" ? { description: body.description.slice(0, 140) } : {}),
    ...(typeof body.metadata === "string" ? { metadata: body.metadata } : {}),
    ...(typeof process.env.TRUSTPAG_CALLBACK_URL === "string" && process.env.TRUSTPAG_CALLBACK_URL
      ? { callbackUrl: process.env.TRUSTPAG_CALLBACK_URL }
      : {})
  };

  try {
    const upstream = await fetch(`${TRUSTPAG_BASE_URL}/pix/charges`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(externalId ? { "Idempotency-Key": externalId } : {})
      },
      body: JSON.stringify(payload)
    });

    const data = await upstream.json().catch(() => ({}));
    return res.status(upstream.status).json(data);
  } catch {
    return res.status(502).json({ error: "Não foi possível comunicar com a TrustPag." });
  }
};