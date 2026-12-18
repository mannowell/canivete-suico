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

const api = { esc, normalizeCep, isHttpUrl, uuidV4, gerarSenha, SENHA_CHARS };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.CaniveteUtils = api;
