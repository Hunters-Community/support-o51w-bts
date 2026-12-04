// Logika donasi, antrean, Saweria, dan bot Telegram (stateless: semua data di store/Firebase).
import crypto from "node:crypto";
import { store } from "./store.js";
import { get } from "./config.js";

const env = (k, d) => String(get(k, d));
export const CFG = {
  base: env("SAWERIA_BASE", "https://saweria.cmnty.eu.cc").replace(/\/$/, ""),
  key: env("SAWERIA_KEY", "cmnty-pay"),
  user: env("SAWERIA_USER", "O51W"),
  tgToken: env("TG_TOKEN", ""),
  tgBase: env("TG_BASE", "https://api.telegram.org"),
  admins: env("TG_ADMIN_IDS", "").split(",").map((s) => s.trim()).filter(Boolean),
  mode: env("SITE_MODE", "campur"), // campur | request | support
  topN: Number(env("TOP_N", 3)),
  cronSecret: env("CRON_SECRET", ""),
  minAmount: Number(env("MIN_AMOUNT", 5000)),
  maxAmount: Number(env("MAX_AMOUNT", 10000000)),
  dailyBudget: Number(env("UPSTREAM_DAILY_BUDGET", 90)),
  wishlistTtlMin: Number(env("WISHLIST_TTL_MIN", 60)),
  rateMax: Number(env("RATE_MAX", 5)),
};

const wibDay = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const rp = (n) => "Rp" + Number(n).toLocaleString("id-ID");
const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const pick = (o, ...ks) => { for (const k of ks) if (o && o[k] !== undefined && o[k] !== null && o[k] !== "") return o[k]; };
const R = (id) => `requests/${id}`;
const all = async () => Object.values((await store.get("requests")) || {});

/* ---------- Saweria + anggaran harian ---------- */
export class BudgetError extends Error {}
export async function budgetLeft() { const m = (await store.get("meta/budget")) || {}; return CFG.dailyBudget - (m.day === wibDay() ? m.count : 0); }
async function up(method, p, { query = {}, body } = {}) {
  const m = (await store.get("meta/budget")) || {}, count = (m.day === wibDay() ? m.count : 0);
  if (CFG.dailyBudget - count <= 0) throw new BudgetError("anggaran API harian habis");
  await store.set("meta/budget", { day: wibDay(), count: count + 1 });
  const url = new URL(CFG.base + p);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  const r = await fetch(url, { method, headers: { "X-Api-Key": CFG.key, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify({ apiKey: CFG.key, ...body }) : undefined, signal: AbortSignal.timeout(9000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || j.message || "Saweria HTTP " + r.status);
  return j.data && typeof j.data === "object" ? { ...j, ...j.data } : j;
}
const normPay = (j) => ({
  donationId: String(pick(j, "id", "donation_id") ?? ""),
  qris: pick(j, "qris_image", "qris", "qr_string"),
  url: pick(j, "redirect_url", "saweria_url"),
  va: pick(j, "virtual_account_number", "nomor_akun_virtual"),
  expiresIn: Number(pick(j, "expires_in_seconds", "berakhir_dalam_detik") ?? 0),
  expiresAt: pick(j, "expired_at", "kedaluwarsa_pada"),
  paid: pick(j, "is_paid") === true || /^(paid|success|settlement)$/i.test(String(pick(j, "transaction_status", "status_transaksi") ?? "")),
  expired: pick(j, "is_expired") === true,
});

/* ---------- Telegram ---------- */
export async function tg(method, body) {
  if (!CFG.tgToken) return null;
  try {
    const r = await fetch(`${CFG.tgBase}/bot${CFG.tgToken}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    if (!j.ok) console.error("telegram", method, j.description);
    return j.ok ? j.result : null;
  } catch (e) { console.error("telegram", method, e.message); return null; }
}
const notify = (text, reply_markup) => Promise.all(CFG.admins.map((id) => tg("sendMessage", { chat_id: id, text, parse_mode: "HTML", ...(reply_markup ? { reply_markup } : {}) })));

/* ---------- antrean ---------- */
const queue = (l) => l.filter((r) => r.status === "antre" && !r.hidden).sort((a, b) => b.jumlah - a.jumlah || a.paidAt - b.paidAt);
const supporters = (l) => l.filter((r) => r.status === "didukung" && !r.hidden).sort((a, b) => b.paidAt - a.paidAt);
const doneList = (l) => l.filter((r) => r.status === "selesai" && !r.hidden).sort((a, b) => b.doneAt - a.doneAt);
const byCode = (l, c) => l.find((r) => r.code === String(c || "").toUpperCase().replace(/^#/, ""));
const CODE_ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = (l) => { for (;;) { let c = ""; for (let i = 0; i < 4; i++) c += CODE_ALPHA[crypto.randomInt(CODE_ALPHA.length)]; if (!l.some((r) => r.code === c)) return c; } };

async function markPaid(id, how = "otomatis") {
  const r = await store.get(R(id));
  if (!r || r.status !== "pending") return false;
  const support = r.jenis === "support";
  await store.update(R(id), { status: support ? "didukung" : "antre", paidAt: Date.now(), paidHow: how });
  const info = `#${r.code} · ${esc(r.nama)} · <b>${rp(r.jumlah)}</b>\n${esc(r.pesan) || "<i>(tanpa pesan)</i>"}`;
  await notify(support ? `💛 <b>Dukungan baru</b> (${how})\n${info}` : `💸 <b>Request baru terbayar</b> (${how})\n${info}`);
  return true;
}
async function checkPayment(r, gapMs = 15000, field = "lastCheck") {
  if (r.status !== "pending" || !r.donationId) return;
  if (Date.now() - (r[field] || 0) < gapMs) return;
  await store.update(R(r.id), { [field]: Date.now() });
  const p = normPay(await up("GET", "/api/saweria/donations/check", { query: { apiKey: CFG.key, id: r.donationId } }));
  if (p.paid) await markPaid(r.id);
  else if (p.expired) await store.update(R(r.id), { status: "kedaluwarsa" });
}
async function sweepPending(list, gap = 120000) {
  if ((await budgetLeft()) <= CFG.dailyBudget * 0.4) return;
  for (const r of list) {
    if (r.status !== "pending") continue;
    if (Date.now() - r.createdAt > 30 * 60e3) { await store.update(R(r.id), { status: "kedaluwarsa" }); continue; }
    try { await checkPayment(r, gap, "lastSweep"); } catch (e) { console.error("cek:", e.message); }
  }
}

/* ---------- wishlist (kosong = disembunyikan) ---------- */
async function wishlist() {
  let w = (await store.get("meta/wish")) || { at: 0, items: [], url: "https://saweria.co/" + CFG.user };
  if (Date.now() - w.at < CFG.wishlistTtlMin * 60e3 || (await budgetLeft()) <= 5) return w;
  w.at = Date.now();
  try {
    const p = await up("GET", "/api/saweria/users/" + encodeURIComponent(CFG.user));
    w.url = pick(p, "saweria_url") || w.url;
    const items = [];
    for (const [k, v] of Object.entries(p)) {
      if (!/wish|goal|target|gift|hadiah/i.test(k) || !Array.isArray(v)) continue;
      for (const it of v) {
        const title = it && typeof it === "object" ? pick(it, "title", "name", "nama", "judul", "item") : null;
        if (!title) continue;
        const img = String(pick(it, "image", "gambar", "image_url", "thumbnail") || "");
        items.push({ title: String(title).slice(0, 80), price: Number(pick(it, "price", "harga", "amount", "target_amount") ?? 0) || null, image: img.startsWith("https://") ? img : null, url: w.url });
      }
    }
    w.items = items.slice(0, 12);
  } catch (e) { console.error("wishlist:", e.message); }
  await store.set("meta/wish", { at: w.at, url: w.url, items: w.items || [] });
  return { ...w, items: w.items || [] };
}

/* ---------- API publik ---------- */
const pub = (r, rank) => ({ rank, code: r.code, nama: r.nama, jumlah: r.jumlah, pesan: r.pesan || "", balasan: r.balasan || "", paidAt: r.paidAt, doneAt: r.doneAt });
export async function getState() {
  let l = await all();
  if (l.some((r) => r.status === "pending")) { await sweepPending(l); l = await all(); }
  const w = await wishlist();
  return { user: CFG.user, minAmount: CFG.minAmount, saweriaUrl: w.url, mode: CFG.mode, antre: queue(l).slice(0, CFG.topN).map((r, i) => pub(r, i + 1)), selesai: doneList(l).slice(0, 30).map((r) => pub(r)), pendukung: supporters(l).slice(0, 20).map((r) => pub(r)), wishlist: w.items || [] };
}
async function limited(ip, key, max, windowMs) {
  const k = "rate/" + crypto.createHash("sha1").update(key + ip).digest("hex").slice(0, 20), now = Date.now();
  const r = (await store.get(k)) || {}, live = r.until > now;
  const n = live ? r.n + 1 : 1; await store.set(k, { n, until: live ? r.until : now + windowMs });
  return n > max;
}
export async function createDonation(b, ip) {
  if (await limited(ip, "c", CFG.rateMax, 600e3)) return [429, { error: "Terlalu sering. Coba lagi beberapa menit lagi." }];
  const nama = String(b.nama || "").trim().slice(0, 30) || "Anonim";
  const pesan = String(b.pesan || "").trim().slice(0, 250);
  const jenis = CFG.mode === "support" ? "support" : CFG.mode === "request" ? "request" : b.jenis === "support" ? "support" : "request";
  const jumlah = Math.floor(Number(b.jumlah));
  if (!pesan && jenis === "request") return [400, { error: "Tulis topik atau pesan requestmu." }];
  if (!Number.isFinite(jumlah) || jumlah < CFG.minAmount || jumlah > CFG.maxAmount) return [400, { error: `Donasi minimal ${rp(CFG.minAmount)}.` }];
  if ((await budgetLeft()) <= 3) return [503, { error: "Pembayaran sedang penuh hari ini. Coba lagi besok." }];
  const id = crypto.randomBytes(8).toString("hex"), code = newCode(await all());
  const j = await up("POST", "/api/saweria/donations", { body: { username: CFG.user, amount: jumlah, payment_type: "qris", message: `[#${code}] ${pesan || "Dukungan"}`.slice(0, 250), customer_info: { first_name: nama } } });
  const p = normPay(j);
  if (!p.donationId) throw new Error("Respons pembayaran tidak dikenali");
  const pay = { qris: p.qris || null, url: p.url || null, va: p.va || null };
  await store.set(R(id), { id, code, jenis, nama, pesan, jumlah, status: "pending", donationId: p.donationId, createdAt: Date.now(), pay });
  return [201, { id, code, jenis, jumlah, pay }];
}
export async function getStatus(id) {
  if (!/^[a-f0-9]{16}$/.test(id || "")) return null;
  const r = await store.get(R(id)); if (!r) return null;
  try { await checkPayment(r); } catch (e) { if (!(e instanceof BudgetError)) console.error("status:", e.message); }
  const f = await store.get(R(id));
  return { status: f.status, code: f.code };
}

/* ---------- ringkasan untuk admin ---------- */
function queueText(l, title) {
  const q = queue(l);
  if (!q.length) return `<b>${title}</b>\nAntrean kosong. Belum ada request berbayar.`;
  return `<b>${title}</b>\n` + q.slice(0, 10).map((r, i) => `\n${i + 1}. <b>${esc(r.nama)}</b> = ${rp(r.jumlah)} <code>#${r.code}</code>\n   ${esc(r.pesan) || "<i>(tanpa pesan)</i>"}`).join("\n");
}

/* ---------- cron harian 12.00 WIB ---------- */
export async function runDigest({ force = false } = {}) {
  const day = wibDay();
  if (!force && (await store.get("meta/lastDigest")) === day) return { sent: false, reason: "sudah terkirim hari ini" };
  await store.set("meta/lastDigest", day);
  let l = await all();
  if (l.some((r) => r.status === "pending")) { await sweepPending(l, 0); l = await all(); }
  await notify(queueText(l, "Antrean request jam 12.00 WIB"));
  for (const r of l) if (r.status === "kedaluwarsa" && Date.now() - r.createdAt > 2 * 86400e3) await store.del(R(r.id));
  return { sent: true, antre: queue(l).length };
}
