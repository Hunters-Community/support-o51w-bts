import { createDonation, BudgetError } from "../lib/core.js";
import { send, readBody, clientIp } from "../lib/http.js";
export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  try { const [code, out] = await createDonation(await readBody(req), clientIp(req)); return send(res, code, out); }
  catch (e) { console.error("requests:", e.message); return send(res, e instanceof BudgetError ? 503 : 500, { error: e instanceof BudgetError ? "Pembayaran sedang penuh hari ini." : "Terjadi kesalahan. Coba lagi." }); }
}
