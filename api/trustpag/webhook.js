const crypto = require("crypto");

async function getRawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === "string") return Buffer.from(req.body);
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const secret = process.env.TRUSTPAG_WEBHOOK_SECRET;
  if (!secret) {
    return res.status(500).json({ error: "Webhook TrustPag não configurado." });
  }

  try {
    const rawBody = await getRawBody(req);
    const signatureHeader = req.headers["x-webhook-signature"];
    if (typeof signatureHeader !== "string") {
      return res.status(401).json({ error: "Assinatura ausente." });
    }

    const parts = Object.fromEntries(
      signatureHeader.split(",").map((part) => {
        const index = part.indexOf("=");
        return index === -1 ? [part, ""] : [part.slice(0, index), part.slice(index + 1)];
      })
    );
    const timestamp = Number(parts.t);
    const received = parts.v1 || "";

    if (!Number.isFinite(timestamp) || !received || Math.abs(Date.now() / 1000 - timestamp) > 300) {
      return res.status(401).json({ error: "Assinatura inválida ou expirada." });
    }

    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${parts.t}.`)
      .update(rawBody)
      .digest("hex");

    const expectedBuffer = Buffer.from(expected, "hex");
    const receivedBuffer = Buffer.from(received, "hex");
    if (expectedBuffer.length !== receivedBuffer.length ||
        !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)) {
      return res.status(401).json({ error: "Assinatura inválida." });
    }

    const event = JSON.parse(rawBody.toString("utf8"));
    console.log("TrustPag webhook recebido:", {
      eventId: event.id,
      type: event.type,
      chargeId: event.data && event.data.id,
      status: event.data && event.data.status
    });

    // A confirmação do pedido precisa ser persistida no armazenamento do checkout.
    // Este endpoint valida a assinatura, mas não altera pedidos sem essa integração.
    return res.status(200).json({ received: true });
  } catch {
    return res.status(400).json({ error: "Webhook inválido." });
  }
};

module.exports.config = {
  api: { bodyParser: false }
};
