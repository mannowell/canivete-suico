import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";

/* Regressão: utils.js + app.js carregados como scripts clássicos no browser.
   Sem IIFE no utils.js, `function esc` global colide com o
   `const { esc }` do app.js -> SyntaxError -> nenhum botão funciona. */
test("utils.js e app.js carregam juntos e os botões respondem ao clique", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  const els = {};
  const makeEl = (id) => ({
    id,
    value: id === "senha-tam" ? "16" : id === "lorem-qtd" ? "2" : "x",
    textContent: "btn",
    innerHTML: "",
    className: "",
    dataset: {},
    style: {},
    hidden: false,
    disabled: false,
    listeners: {},
    addEventListener(ev, fn) { (this.listeners[ev] ??= []).push(fn); },
    click() { (this.listeners.click || []).forEach((f) => f({ target: this })); },
    querySelector: () => null,
    classList: { add() {} },
  });
  ids.forEach((id) => (els[id] = makeEl(id)));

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
    querySelectorAll: () => [],
    createElement: () => makeEl("tmp"),
    body: { appendChild: () => {} },
    title: "",
  };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(new URL("../utils.js", import.meta.url), "utf8"), sandbox);
  vm.runInContext(readFileSync(new URL("../app.js", import.meta.url), "utf8"), sandbox);

  const btns = Object.values(els).filter((e) => e.id.endsWith("-btn"));
  assert.ok(btns.length >= 18, "botões encontrados: " + btns.length);
  for (const b of btns) assert.ok((b.listeners.click || []).length >= 1, b.id + " sem listener");

  els["uuid-btn"].click();
  assert.match(els["uuid-out"].innerHTML, /[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/);
  els["senha-btn"].click();
  assert.ok(els["senha-out"].innerHTML.includes("16 caracteres"));
});
