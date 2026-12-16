const TRUSTPAG_BASE_URL = "https://trust-pag.vercel.app/api/v1";

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.TRUSTPAG_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "TrustPag não configurada no servidor." });
  }

  const chargeId = typeof req.query.id === "string" ? req.query.id.trim() : "";
  if (!chargeId) {
    return res.status(400).json({ error: "Informe o parâmetro id." });
  }

  try {
    const upstream = await fetch(`${TRUSTPAG_BASE_URL}/pix/charges/${encodeURIComponent(chargeId)}`, {
      headers: { Authorization: `Bearer ${apiKey}` }
    });
    const data = await upstream.json().catch(() => ({}));
    return res.status(upstream.status).json(data);
  } catch {
    return res.status(502).json({ error: "Não foi possível consultar a TrustPag." });
  }
};