import { getStatus } from "../lib/core.js";
import { send } from "../lib/http.js";
export default async function handler(req, res) {
  try {
    const id = new URL(req.url, "http://x").searchParams.get("id");
    const s = await getStatus(id);
    return s ? send(res, 200, s) : send(res, 404, { error: "Tidak ditemukan" });
  } catch (e) { console.error("status:", e.message); return send(res, 500, { error: "Terjadi kesalahan." }); }
}
