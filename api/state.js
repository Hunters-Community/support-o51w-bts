import { getState } from "../lib/core.js";
import { send } from "../lib/http.js";
export default async function handler(req, res) {
  if (req.method !== "GET") return send(res, 405, { error: "Method not allowed" });
  try { return send(res, 200, await getState(), "public, s-maxage=10, stale-while-revalidate=20"); }
  catch (e) { console.error("state:", e.message); return send(res, 500, { error: "Terjadi kesalahan. Coba lagi." }); }
}
