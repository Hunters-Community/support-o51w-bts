// Uji menyeluruh: handler Vercel + Saweria palsu + Telegram palsu (penyimpanan memori).
import http from "node:http";
import assert from "node:assert/strict";

const listen = (h) => new Promise((ok) => { const s = http.createServer(h); s.listen(0, () => ok(s)); });
const json = (res, o, c = 200) => { res.writeHead(c, { "Content-Type": "application/json" }); res.end(JSON.stringify(o)); };
const body = (req) => new Promise((ok) => { let d = ""; req.on("data", (c) => (d += c)); req.on("end", () => ok(d ? JSON.parse(d) : {})); });

const paid = new Set(); let created = 0; let wishOn = false;
const saw = await listen(async (req, res) => {
  const u = new URL(req.url, "http://x"); assert.equal(req.headers["x-api-key"], "cmnty-pay");
  if (req.method === "POST" && u.pathname === "/api/saweria/donations") { const b = await body(req); assert.equal(b.username, "O51W"); created++; return json(res, { data: { id: "don" + created, qris_image: "https://example.com/qr" + created + ".png", redirect_url: "https://saweria.co/pay/" + created } }, 201); }
  if (u.pathname === "/api/saweria/donations/check") { const id = u.searchParams.get("id"); return json(res, { data: { id, is_paid: paid.has(id) } }); }
  if (u.pathname === "/api/saweria/users/O51W") return json(res, { data: { wishlist: wishOn ? [{ title: "Mic baru", price: 500000 }] : [] } });
  json(res, {}, 404);
});
const sent = [];
const tgs = await listen(async (req, res) => { assert.match(req.url, /^\/botTOKEN\//); sent.push({ method: req.url.split("/").pop(), ...(await body(req)) }); json(res, { ok: true, result: {} }); });

Object.assign(process.env, { FIREBASE_DB_URL: "memory", SAWERIA_BASE: "http://localhost:" + saw.address().port, TG_TOKEN: "TOKEN", TG_BASE: "http://localhost:" + tgs.address().port, TG_ADMIN_IDS: "111", CRON_SECRET: "cs", RATE_MAX: "9", WISHLIST_TTL_MIN: "0" });
const core = await import("../lib/core.js");
const H = { state: (await import("../api/state.js")).default, requests: (await import("../api/requests.js")).default, status: (await import("../api/status.js")).default, cron: (await import("../api/cron.js")).default };

// meniru Vercel: rewrite + parsing body
const app = await listen(async (req, res) => {
  const u = new URL(req.url, "http://x"); const m = u.pathname.match(/^\/api\/requests\/(\w+)\/status$/);
  if (req.method === "POST") req.body = await body(req);
  if (m) { req.url = "/api/status?id=" + m[1]; return H.status(req, res); }
  const name = u.pathname.replace("/api/", ""); if (H[name]) return H[name](req, res);
  res.writeHead(404); res.end();
});
const base = "http://localhost:" + app.address().port;
const call = async (p, o = {}) => { const r = await fetch(base + p, o); return { s: r.status, j: await r.json().catch(() => null) }; };
const post = (p, b, h = {}) => call(p, { method: "POST", headers: { "Content-Type": "application/json", ...h }, body: JSON.stringify(b) });
let n = 0; const ok = (t) => console.log("ok", ++n, t);

assert.equal((await post("/api/requests", { jenis: "request", pesan: "", jumlah: 10000 })).s, 400); ok("request tanpa topik ditolak");
assert.equal((await post("/api/requests", { jenis: "support", jumlah: 100 })).s, 400); ok("di bawah minimum ditolak");

const mk = async (jenis, nama, pesan, jumlah) => { const r = await post("/api/requests", { jenis, nama, pesan, jumlah }); assert.equal(r.s, 201, JSON.stringify(r.j)); return r.j; };
const A = await mk("request", "bejo", "Bahas <script>alert(1)</script> Linux", 100000), B = await mk("request", "tejo", "Bahas AI coding", 76000), C = await mk("request", "pero", "Bahas Wi-Fi 7", 51000), D = await mk("support", "", "", 20000);
assert.equal(A.pay.qris, "https://example.com/qr1.png"); assert.equal(A.donationId, undefined); ok("QRIS diteruskan, donationId tidak bocor");
assert.equal((await call("/api/state")).j.antre.length, 0); ok("belum bayar = belum masuk antrean");

const st = async (x) => (await call(`/api/requests/${x.id}/status`)).j.status;
paid.add("don3"); assert.equal(await st(C), "antre"); paid.add("don1"); assert.equal(await st(A), "antre"); paid.add("don2"); assert.equal(await st(B), "antre"); paid.add("don4"); assert.equal(await st(D), "didukung");
{ const s = (await call("/api/state")).j; assert.deepEqual(s.antre.map((x) => x.nama + x.jumlah), ["bejo100000", "tejo76000", "pero51000"]); assert.equal(s.pendukung[0].nama, "Anonim"); assert.equal(s.wishlist.length, 0); ok("antrean urut donasi terbesar, wishlist kosong disembunyikan"); }
wishOn = true; assert.equal((await call("/api/state")).j.wishlist[0].title, "Mic baru"); wishOn = false; ok("wishlist tampil jika ada");

assert.ok(sent.some((x) => /Request baru terbayar/.test(x.text) && x.chat_id === "111" && !x.reply_markup)); assert.ok(sent.some((x) => /Dukungan baru/.test(x.text))); assert.ok(sent.some((x) => x.text.includes("&lt;script&gt;"))); ok("notifikasi admin terkirim dan di-escape");

{ const s = (await call("/api/state")).j; assert.equal(s.leaderboard, undefined); ok("tidak ada leaderboard terpisah"); }
// donasi ke-4 request: hanya 3 teratas yang tampil
{ const E4 = await mk("request", "kikir", "Bahas kamera", 5000); paid.add("don5"); await st(E4); const s = (await call("/api/state")).j; assert.equal(s.antre.length, 3); assert.deepEqual(s.antre.map((x) => x.nama), ["bejo", "tejo", "pero"]); assert.equal(s.mode, "campur"); ok("antrean publik hanya 3 donatur teratas"); }
// admin menandai selesai lewat Firebase (ubah status) -> pindah ke "Sudah dibuat", urutan teratas bergeser
{ const { store } = await import("../lib/store.js"); await store.update("requests/" + A.id, { status: "selesai", doneAt: Date.now() }); const s = (await call("/api/state")).j; assert.deepEqual(s.antre.map((x) => x.nama), ["tejo", "pero", "kikir"]); assert.equal(s.selesai[0].nama, "bejo"); ok("yang selesai dipisah, urutan bergeser"); }
assert.equal((await call("/api/cron")).s, 401); assert.equal((await call("/api/cron", { headers: { authorization: "Bearer x" } })).s, 401); ok("cron butuh CRON_SECRET");
const cron = { headers: { authorization: "Bearer cs" } }; const d = () => sent.filter((x) => /Antrean request jam 12/.test(x.text)).length;
assert.equal((await call("/api/cron", cron)).j.sent, true); assert.equal(d(), 1); assert.equal((await call("/api/cron", cron)).j.sent, false); assert.equal(d(), 1); ok("ringkasan harian terkirim sekali sehari");

{ const r = []; for (let i = 0; i < 10; i++) r.push((await post("/api/requests", { jenis: "support", jumlah: 5000 })).s); assert.ok(r.includes(429)); ok("rate limit pembuatan donasi"); }
{ const left = await core.budgetLeft(); assert.ok(left > 0 && left < 90); ok("anggaran API tercatat (" + left + " tersisa)"); }
console.log("\nSemua " + n + " uji lulus"); process.exit(0);
