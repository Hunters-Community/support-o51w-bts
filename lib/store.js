// Penyimpanan: Firebase Realtime Database (REST + service account) atau memori (uji/lokal).
import crypto from "node:crypto";
import { get as cfg } from "./config.js";

const FB_URL = String(cfg("FIREBASE_DB_URL")).replace(/\/$/, "");
const TOKEN_URL = cfg("FIREBASE_TOKEN_URL", "https://oauth2.googleapis.com/token"); // hanya diubah saat uji

function serviceAccount() {
  let raw = cfg("FIREBASE_SERVICE_ACCOUNT");
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT kosong (isi di config.js)");
  if (typeof raw === "object") return raw;
  raw = String(raw).trim();
  if (!raw.startsWith("{")) raw = Buffer.from(raw, "base64").toString("utf8");
  return JSON.parse(raw);
}

let tok = { v: "", exp: 0 };
async function token() {
  if (tok.v && Date.now() < tok.exp - 60e3) return tok.v;
  const sa = serviceAccount(), now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = b64({ alg: "RS256", typ: "JWT" }) + "." + b64({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email", aud: TOKEN_URL, iat: now, exp: now + 3600 });
  const sig = crypto.createSign("RSA-SHA256").update(unsigned).sign(sa.private_key, "base64url");
  const r = await fetch(TOKEN_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: unsigned + "." + sig }), signal: AbortSignal.timeout(10000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error("Login Firebase gagal: " + (j.error_description || j.error || r.status));
  tok = { v: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return tok.v;
}

async function fb(method, path, body) {
  const t = await token();
  const r = await fetch(`${FB_URL}/${path}.json?access_token=${encodeURIComponent(t)}`, { method, headers: body !== undefined ? { "Content-Type": "application/json" } : {}, body: body !== undefined ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(10000) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error("Firebase " + method + " " + path + ": " + (j?.error || r.status));
  return j;
}
const firebase = {
  kind: "firebase",
  get: (p) => fb("GET", p),
  set: (p, v) => fb("PUT", p, v),
  update: (p, o) => fb("PATCH", p, o),
  del: (p) => fb("DELETE", p),
};

function memory() {
  const root = {};
  const seg = (p) => p.split("/").filter(Boolean);
  const walk = (p, make) => { let o = root; for (const k of seg(p)) { if (o[k] === undefined || o[k] === null || typeof o[k] !== "object") { if (!make) return undefined; o[k] = {}; } o = o[k]; } return o; };
  const clone = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
  const m = {
    kind: "memory",
    async get(p) { const s = seg(p), last = s.pop(); const o = s.length ? walk(s.join("/")) : root; return o && o[last] !== undefined ? clone(o[last]) : null; },
    async set(p, v) { const s = seg(p), last = s.pop(); const o = walk(s.join("/"), true); if (v === null || v === undefined) delete o[last]; else o[last] = clone(v); return v; },
    async update(p, obj) { for (const [k, v] of Object.entries(obj)) await m.set(p + "/" + k, v); return obj; },
    async del(p) { return m.set(p, null); },
  };
  return m;
}
export const store = FB_URL && FB_URL !== "memory" ? firebase : memory();
if ((!FB_URL || FB_URL === "memory") && process.env.VERCEL) console.error("PERINGATAN: FIREBASE_DB_URL belum diisi (config.js), data hanya di memori dan akan hilang.");
