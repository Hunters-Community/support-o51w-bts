export const send = (res, code, obj, cache = "no-store") => { res.statusCode = code; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", cache); res.setHeader("X-Content-Type-Options", "nosniff"); res.end(JSON.stringify(obj)); };
export async function readBody(req) {
  const b = req.body;
  if (b !== undefined && b !== null) { if (Buffer.isBuffer(b)) return JSON.parse(b.toString() || "{}"); return typeof b === "string" ? JSON.parse(b || "{}") : b; }
  let d = ""; for await (const c of req) { d += c; if (d.length > 8000) throw new Error("terlalu besar"); }
  return JSON.parse(d || "{}");
}
export const clientIp = (req) => String(req.headers["x-forwarded-for"] || req.headers["x-real-ip"] || "").split(",")[0].trim() || req.socket?.remoteAddress || "?";
