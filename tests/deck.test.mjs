import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const { CATEGORIES } = require("../deck.js");

test("deck: 3 categorias do modelo teste, ordem A-Z", () => {
  assert.deepEqual(CATEGORIES.map((c) => c.name), ["Currency Exchange", "Jobs", "Weather"]);
});

test("deck: cartões A-Z dentro de cada categoria, todos ativáveis", () => {
  for (const cat of CATEGORIES) {
    const nomes = cat.cards.map((c) => c.name);
    assert.deepEqual(nomes, [...nomes].sort((a, b) => a.localeCompare(b, "en")));
    for (const card of cat.cards) {
      assert.equal(typeof card.ativar, "function", card.name);
      assert.ok(card.btn && card.desc, card.name);
    }
  }
});

test("deck: página tem home, track arrastável e voltar às categorias", () => {
  const html = readFileSync(new URL("../deck.html", import.meta.url), "utf8");
  assert.match(html, /id="cat-grid"/);
  assert.match(html, /id="deck-track"/);
  assert.match(html, /Voltar às categorias/);
  const css = readFileSync(new URL("../deck.css", import.meta.url), "utf8");
  assert.match(css, /scroll-snap-type: x mandatory/);
});
