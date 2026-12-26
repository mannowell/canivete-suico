/* Funções puras do Canivete Suíço — sem DOM, testáveis em Node e no browser. */
"use strict";

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function normalizeCep(cep) {
  return String(cep || "").replace(/\D/g, "");
}

function isHttpUrl(url) {
  try {
    const u = new URL(String(url || "").trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function uuidV4(cryptoObj) {
  const c = cryptoObj || globalThis.crypto;
  if (c.randomUUID) return c.randomUUID();
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const SENHA_CHARS = {
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  lower: "abcdefghijkmnopqrstuvwxyz",
  num: "23456789",
  sym: "!@#$%^&*()-_=+[]{};:,.?",
};

function gerarSenha(tam, cryptoObj) {
  const c = cryptoObj || globalThis.crypto;
  const tamanho = Math.max(4, parseInt(tam, 10) || 16);
  const rnd = (n) => Math.floor((c.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * n);
  const all = Object.values(SENHA_CHARS).join("");
  const chars = [SENHA_CHARS.upper, SENHA_CHARS.lower, SENHA_CHARS.num, SENHA_CHARS.sym].map((s) => s[rnd(s.length)]);
  for (let i = chars.length; i < tamanho; i++) chars.push(all[rnd(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

function slugifyTown(nome) {
  return String(nome || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function parseAmount(valor) {
  const n = Number(String(valor ?? "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

function convertCurrency(amount, rate) {
  const a = parseAmount(amount), r = Number(rate);
  if (!Number.isFinite(a) || !Number.isFinite(r) || r <= 0) throw new Error("Valor ou taxa inválidos");
  return a * r;
}

function parseFrankfurter(d) {
  if (!d || !Number.isFinite(Number(d.rate))) throw new Error("Resposta Frankfurter inválida");
  return { rate: Number(d.rate), date: d.date || "", base: d.base || "", quote: d.quote || "" };
}

function parseHexplace(d) {
  if (!d || !d.town || !d.values) throw new Error("Localidade não encontrada no hexplace");
  return {
    name: d.town.name || "", region: d.town.region || "", slug: d.town.slug || "",
    population: d.town.population ?? null,
    rentM2: d.housing?.rent_eur_m2_month?.value ?? d.values.rent_m2 ?? null,
    saleM2: d.housing?.sale_eur_m2?.value ?? d.values.sale_m2 ?? null,
    janHigh: d.values.jan_high ?? null, julHigh: d.values.jul_high ?? null,
    hotDays: d.values.hot_days ?? null, hospitalKm: d.values.hospital_km ?? null,
    trainKm: d.values.train_km ?? null, updated: d.updated || "",
  };
}

function parseOpenVan(d, country) {
  const code = String(country || "PT").toUpperCase();
  const item = d?.data?.[code];
  if (!d?.success || !item?.prices) throw new Error("Preços de combustível indisponíveis para " + code);
  return {
    country: code, name: item.country_name || code, currency: item.currency || "EUR",
    prices: item.prices, fetchedAt: item.fetched_at || "", sources: item.sources || [],
  };
}

const api = { esc, normalizeCep, isHttpUrl, uuidV4, gerarSenha, SENHA_CHARS, slugifyTown, parseAmount, convertCurrency, parseFrankfurter, parseHexplace, parseOpenVan };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.CaniveteUtils = api;
