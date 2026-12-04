// Uji driver Firebase terhadap Realtime Database + OAuth palsu.
import http from "node:http"; import crypto from "node:crypto"; import assert from "node:assert/strict";
const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const data = {}; let logins = 0;
const srv = http.createServer((req, res) => {
  let d = ""; req.on("data", (c) => (d += c)); req.on("end", () => {
    const u = new URL(req.url, "http://x"); const out = (c, o) => { res.writeHead(c, { "Content-Type": "application/json" }); res.end(JSON.stringify(o)); };
    if (u.pathname === "/token") { const [h, p, s] = new URLSearchParams(d).get("assertion").split("."); assert.ok(crypto.createVerify("RSA-SHA256").update(h + "." + p).verify(publicKey, s, "base64url")); const claim = JSON.parse(Buffer.from(p, "base64url")); assert.equal(claim.iss, "bot@proj.iam.gserviceaccount.com"); assert.match(claim.scope, /firebase\.database/); logins++; return out(200, { access_token: "tok", expires_in: 3600 }); }
    if (u.searchParams.get("access_token") !== "tok") return out(401, { error: "Permission denied" });
    const keys = u.pathname.replace(/\.json$/, "").split("/").filter(Boolean); const last = keys.pop(); let o = data; for (const k of keys) o = o[k] ??= {};
    if (req.method === "GET") return out(200, o[last] ?? null);
    if (req.method === "PUT") { o[last] = JSON.parse(d); return out(200, o[last]); }
    if (req.method === "PATCH") { o[last] = { ...(o[last] || {}), ...JSON.parse(d) }; return out(200, JSON.parse(d)); }
    if (req.method === "DELETE") { delete o[last]; return out(200, null); }
  });
});
await new Promise((o) => srv.listen(0, o)); const port = srv.address().port;
const sa = { client_email: "bot@proj.iam.gserviceaccount.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) };
Object.assign(process.env, { FIREBASE_DB_URL: `http://localhost:${port}`, FIREBASE_TOKEN_URL: `http://localhost:${port}/token`, FIREBASE_SERVICE_ACCOUNT: Buffer.from(JSON.stringify(sa)).toString("base64") });
const { store } = await import("../lib/store.js"); assert.equal(store.kind, "firebase");
await store.set("requests/a", { code: "AB12", jumlah: 5000 }); await store.update("requests/a", { status: "antre" });
assert.deepEqual(await store.get("requests/a"), { code: "AB12", jumlah: 5000, status: "antre" });
assert.equal(await store.get("requests/zzz"), null); await store.del("requests/a"); assert.equal(await store.get("requests/a"), null);
assert.equal(logins, 1); console.log("ok Firebase: login service account (JWT RS256), get/set/update/delete, token di-cache");
// JSON mentah (bukan base64) juga diterima
process.exit(0);
