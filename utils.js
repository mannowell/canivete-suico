/* Funções puras do Canivete Suíço — sem DOM, testáveis em Node e no browser.
   IIFE obrigatória: sem ela, as funções viram globais e colidem com o
   const { esc, ... } do app.js (SyntaxError que mata todos os botões). */
(function () {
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

const MET_SIMBOLOS = {
  clearsky: ["Céu limpo", "☀️"], fair: ["Principalmente limpo", "🌤️"],
  partlycloudy: ["Parcialmente nublado", "⛅"], cloudy: ["Encoberto", "☁️"],
  fog: ["Nevoeiro", "🌫️"], lightrain: ["Chuva leve", "🌦️"], rain: ["Chuva", "🌧️"],
  heavyrain: ["Chuva forte", "🌧️"], lightrainshowers: ["Pancadas de chuva leves", "🌦️"],
  rainshowers: ["Pancadas de chuva", "🌦️"], heavyrainshowers: ["Pancadas de chuva fortes", "⛈️"],
  lightsnow: ["Neve leve", "❄️"], snow: ["Neve", "❄️"], heavysnow: ["Neve forte", "❄️"],
  lightsnowshowers: ["Pancadas de neve leves", "🌨️"], snowshowers: ["Pancadas de neve", "🌨️"],
  heavysnowshowers: ["Pancadas de neve fortes", "🌨️"], sleet: ["Chuva com neve", "🌨️"],
  lightsleet: ["Chuva com neve leve", "🌨️"], heavysleet: ["Chuva com neve forte", "🌨️"],
  thunderstorm: ["Tempestade", "⛈️"], rainandthunder: ["Chuva e trovoada", "⛈️"],
  heavyrainandthunder: ["Chuva forte e trovoada", "⛈️"], snowandthunder: ["Neve e trovoada", "⛈️"],
};

function metSymbol(code) {
  const base = String(code || "").replace(/_(day|night|polartwilight)$/, "");
  return MET_SIMBOLOS[base] || ["—", "🌡️"];
}

/* MET Norway (api.met.no) -> mesmo formato simples usado pelo cartão de clima. */
function parseMetNo(d, timezone) {
  const ts = d?.properties?.timeseries;
  if (!Array.isArray(ts) || !ts.length) throw new Error("Clima indisponível neste momento");
  const tz = timezone || "Europe/Lisbon";
  const diaLocal = (iso) => {
    try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso)); }
    catch { return String(iso).slice(0, 10); }
  };
  const primeiro = ts[0];
  const det = primeiro.data?.instant?.details || {};
  const simbolo = primeiro.data?.next_1_hours?.summary?.symbol_code || primeiro.data?.next_6_hours?.summary?.symbol_code || "";
  const [desc, emoji] = metSymbol(simbolo);
  const porDia = new Map();
  for (const item of ts) {
    const temp = item.data?.instant?.details?.air_temperature;
    if (!Number.isFinite(Number(temp))) continue;
    const dia = diaLocal(item.time);
    const atual = porDia.get(dia) || { date: dia, min: Number(temp), max: Number(temp), symbol: item.data?.next_6_hours?.summary?.symbol_code || item.data?.next_1_hours?.summary?.symbol_code || "" };
    atual.min = Math.min(atual.min, Number(temp));
    atual.max = Math.max(atual.max, Number(temp));
    if (!atual.symbol) atual.symbol = item.data?.next_6_hours?.summary?.symbol_code || "";
    porDia.set(dia, atual);
  }
  return {
    desc, emoji,
    time: primeiro.time || "",
    temperature: det.air_temperature ?? null,
    apparent: null,
    humidity: det.relative_humidity ?? null,
    windKmh: Number.isFinite(Number(det.wind_speed)) ? Math.round(Number(det.wind_speed) * 36) / 10 : null,
    daily: [...porDia.values()].slice(0, 3).map((x) => {
      const [dDesc, dEmoji] = metSymbol(x.symbol);
      return { date: x.date, desc: dDesc, emoji: dEmoji, min: Math.round(x.min * 10) / 10, max: Math.round(x.max * 10) / 10, rainChance: null };
    }),
    source: "MET Norway",
  };
}

const api = { esc, normalizeCep, isHttpUrl, uuidV4, gerarSenha, SENHA_CHARS, slugifyTown, parseAmount, convertCurrency, parseFrankfurter, parseHexplace, parseOpenVan, parseMetNo, metSymbol };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.CaniveteUtils = api;
})();
