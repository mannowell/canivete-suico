import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { esc, normalizeCep, isHttpUrl, uuidV4, gerarSenha } = createRequire(import.meta.url)("../utils.js");

test("esc escapa HTML", () => {
  assert.equal(esc('<a href="x">&\''), "&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
  assert.equal(esc(null), "");
});

test("normalizeCep mantém só dígitos", () => {
  assert.equal(normalizeCep("01001-000"), "01001000");
  assert.equal(normalizeCep(""), "");
});

test("isHttpUrl só aceita http/https", () => {
  assert.equal(isHttpUrl("https://example.com"), true);
  assert.equal(isHttpUrl("http://example.com"), true);
  assert.equal(isHttpUrl("javascript:alert(1)"), false);
  assert.equal(isHttpUrl("example.com"), false);
});

test("uuidV4 gera UUID versão 4 válido", () => {
  assert.match(uuidV4(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test("gerarSenha respeita tamanho e mistura classes", () => {
  const s = gerarSenha(16);
  assert.equal(s.length, 16);
  assert.match(s, /[A-Z]/);
  assert.match(s, /[a-z]/);
  assert.match(s, /[0-9]/);
  assert.match(s, /[^A-Za-z0-9]/);
});
