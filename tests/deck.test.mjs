import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const { CATEGORIES, swipeDecision, dragTransform } = require("../deck.js");

test("deck: categorias lotes 1-12 + modelo teste, ordem A-Z, sem removidos", () => {
  assert.deepEqual(CATEGORIES.map((c) => c.name), ["Animals", "Art & Design", "Books", "Calendar", "Cryptocurrency", "Currency Exchange", "Data Validation", "Development", "Dictionaries", "Documents & Productivity", "Email", "Entertainment", "Environment", "Events", "Finance", "Food & Drink", "Games & Comics", "Geocoding", "Government", "Health", "Jobs", "Machine Learning", "Music", "News", "Open Data", "Personality", "Phone", "Photography", "Programming", "Science & Math", "Security", "Shopping", "Social", "Sports & Fitness", "Test Data", "Transportation", "Vehicle", "Video", "Weather"]);
  assert.equal(CATEGORIES.length, 39);
  assert.equal(CATEGORIES.reduce((n, c) => n + c.cards.length, 0), 176);
  const nomes = CATEGORIES.flatMap((c) => c.cards.map((card) => card.name));
  for (const fora of ["The Color API", "Cat Facts", "Dog Facts", "PlaceBear", "Quran Cloud", "Iconify", "ErgoScan", "Seller Fee", "Softoteca"]) {
    assert.ok(!nomes.includes(fora), fora + " devia ter sido removido");
  }
  for (const fora of ["anime", "blockchain", "business"]) {
    assert.ok(!CATEGORIES.some((c) => c.id === fora), fora + " devia ter sido removida");
  }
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

test("deck: texto visível sem jargão proibido", () => {
  for (const cat of CATEGORIES) {
    assert.doesNotMatch(cat.desc, /sem chave|fallback/i, cat.name);
    for (const card of cat.cards) {
      assert.doesNotMatch(card.desc + " " + card.btn, /sem chave|fallback/i, card.name);
    }
  }
});

test("deck: página tem home, pilha Tinder e voltar às categorias", () => {
  const html = readFileSync(new URL("../deck.html", import.meta.url), "utf8");
  assert.match(html, /id="cat-grid"/);
  assert.match(html, /id="deck-stack"/);
  assert.match(html, /Voltar às categorias/);
  assert.match(html, /aria-label="Cartão anterior"/);
  assert.match(html, /aria-label="Cartão seguinte"/);
  const css = readFileSync(new URL("../deck.css", import.meta.url), "utf8");
  assert.match(css, /\.deck-card\.top \{[^}]*touch-action: pan-y/);
  assert.match(css, /\.deck-card\.behind-1/);
  const js = readFileSync(new URL("../deck.js", import.meta.url), "utf8");
  assert.match(js, /pointerdown/);
  assert.match(js, /isInteractiveTarget\(target\)/);
  // Regressão iPhone: ativar ligado é o do topo, não o do cartão de trás;
  // arrasto começa também na área central (.out) e há reserva touch.
  assert.match(js, /querySelector\("\.deck-card\.top \[data-ativar\]"\)/);
  assert.doesNotMatch(js, /closest\("button, a, input, select, textarea, label, \.out"\)/);
  assert.match(js, /touchstart/);
  assert.match(css, /\.deck-card\.top \* \{ touch-action: pan-y; \}/);
  assert.match(css, /behind-1, \.deck-card\.behind-2 \{ pointer-events: none; \}/);
});

test("deck Tinder: decisão de swipe por limiar", () => {
  assert.equal(swipeDecision(-120), "next");
  assert.equal(swipeDecision(120), "prev");
  assert.equal(swipeDecision(-89), "stay");
  assert.equal(swipeDecision(0), "stay");
});

test("deck Tinder: arrasto inclina o cartão", () => {
  assert.match(dragTransform(140, 0), /rotate\(10deg\)/);
  assert.match(dragTransform(-140, 0), /rotate\(-10deg\)/);
  assert.match(dragTransform(9999, 0), /rotate\(16deg\)/);
});
