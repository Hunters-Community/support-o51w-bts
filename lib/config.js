import local from "../config.js";
// Urutan: environment variable (jika diisi) → config.js → nilai bawaan.
export const get = (k, d = "") => {
  const e = process.env[k];
  if (e !== undefined && e !== "") return e;
  const v = local[k];
  return v !== undefined && v !== null && v !== "" ? v : d;
};
