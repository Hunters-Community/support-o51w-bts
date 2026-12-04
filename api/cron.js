import { CFG, runDigest } from "../lib/core.js";
import { send } from "../lib/http.js";
// Dipanggil Vercel Cron (05:00 UTC = 12:00 WIB) dengan header Authorization: Bearer CRON_SECRET.
export default async function handler(req, res) {
  if (!CFG.cronSecret || req.headers.authorization !== "Bearer " + CFG.cronSecret) return send(res, 401, { error: "Tidak diizinkan" });
  try { return send(res, 200, await runDigest({ force: new URL(req.url, "http://x").searchParams.get("force") === "1" })); }
  catch (e) { console.error("cron:", e.message); return send(res, 500, { error: "gagal" }); }
}
