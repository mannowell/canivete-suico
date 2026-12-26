import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const bloco = app.match(/const SITES_FAVORITOS = \[([\s\S]*?)\n\];/)?.[1] || "";
const entradas = [...bloco.matchAll(/\{ nome: "([^"]+)", cat: "([^"]+)", desc: "([^"]+)", url: "([^"]+)"(?:, aviso: "([^"]+)")? \}/g)]
  .map((m) => ({ nome: m[1], cat: m[2], desc: m[3], url: m[4], aviso: m[5] || "" }));

test("50 sites favoritos: exatamente 50, URLs únicas e HTTPS", () => {
  assert.equal(entradas.length, 50);
  assert.equal(new Set(entradas.map((s) => s.url)).size, 50);
  assert.equal(new Set(entradas.map((s) => s.nome)).size, 50);
  for (const site of entradas) assert.match(site.url, /^https:\/\//, site.nome);
});

test("50 sites favoritos: sete categorias e filtros na home", () => {
  const categorias = [...new Set(entradas.map((s) => s.cat))].sort((a, b) => a.localeCompare(b, "pt"));
  assert.deepEqual(categorias, [
    "Estudo e pesquisa",
    "Imagem e design",
    "Música, vídeo e foco",
    "PDF e documentos",
    "Programação",
    "Segurança e privacidade",
    "Utilidades",
  ]);
  assert.match(html, /id="sites-favoritos"/);
  assert.match(html, /id="sites-search"/);
  assert.match(html, /id="sites-grid"/);
  assert.equal([...html.matchAll(/data-site-filter=/g)].length, 8);
});

test("50 sites favoritos: avisos de freemium, pagamento e privacidade", () => {
  const porNome = new Map(entradas.map((s) => [s.nome, s]));
  assert.match(porNome.get("VideoBGRemover").aviso, /pago/);
  assert.match(porNome.get("Remove.bg").aviso, /freemium.*Canva/);
  assert.match(porNome.get("Temp Mail").aviso, /privacidade/);
  assert.match(porNome.get("Smallpdf").aviso, /freemium.*sensíveis/);
  assert.match(app, /rel="noopener noreferrer"/);
  assert.match(app, /search\.addEventListener\("input", render\)/);
});

import vm from "node:vm";
import { webcrypto } from "node:crypto";

test("50 sites favoritos: pesquisa e filtro funcionam no carregamento da home", () => {
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  const els = {};
  const makeEl = (id) => ({
    id,
    value: id === "senha-tam" ? "16" : id === "lorem-qtd" ? "2" : id === "sites-search" ? "" : "x",
    textContent: "",
    innerHTML: "",
    dataset: {},
    style: {},
    hidden: false,
    listeners: {},
    addEventListener(ev, fn) { (this.listeners[ev] ??= []).push(fn); },
    setAttribute(nome, valor) { this[nome] = valor; },
    classList: { add() {}, toggle() {} },
  });
  ids.forEach((id) => (els[id] = makeEl(id)));
  const chips = [...html.matchAll(/data-site-filter="([^"]+)"/g)].map((m, i) => {
    const chip = makeEl("chip-" + i);
    chip.dataset.siteFilter = m[1];
    return chip;
  });
  const sandbox = {
    console, setTimeout, clearTimeout, URL, URLSearchParams, Intl, Map, Set,
    Promise, JSON, Math, Date, Number, String, Array, Object, Error, AbortController,
    fetch: async () => { throw new Error("offline-test"); },
    localStorage: { getItem: () => null, setItem: () => {} },
    navigator: { clipboard: { writeText: async () => {} } },
    location: { search: "" },
    crypto: webcrypto,
    Image: class {},
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.document = {
    getElementById: (id) => els[id] || null,
    addEventListener: () => {},
    querySelectorAll: (sel) => sel === ".site-filter" ? chips : [],
    createElement: () => makeEl("tmp"),
    body: { appendChild: () => {} },
    title: "",
  };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(new URL("../utils.js", import.meta.url), "utf8"), sandbox);
  vm.runInContext(app, sandbox);

  assert.equal([...els["sites-grid"].innerHTML.matchAll(/class="site-card"/g)].length, 50);
  assert.equal(els["sites-count"].textContent, "50 de 50 sites");

  els["sites-search"].value = "pdf";
  els["sites-search"].listeners.input[0]();
  assert.equal([...els["sites-grid"].innerHTML.matchAll(/class="site-card"/g)].length, 2);
  assert.match(els["sites-grid"].innerHTML, /iLovePDF/);
  assert.match(els["sites-grid"].innerHTML, /Smallpdf/);

  els["sites-search"].value = "";
  chips.find((c) => c.dataset.siteFilter === "Programação").listeners.click[0]();
  assert.equal([...els["sites-grid"].innerHTML.matchAll(/class="site-card"/g)].length, 6);
  assert.equal(els["sites-count"].textContent, "6 de 50 sites em Programação");
});
