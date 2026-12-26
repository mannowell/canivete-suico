import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { esc, normalizeCep, isHttpUrl, uuidV4, gerarSenha, slugifyTown, parseAmount, convertCurrency, parseFrankfurter, parseHexplace, parseOpenVan, parseMetNo } = createRequire(import.meta.url)("../utils.js");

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

test("slugifyTown normaliza localidades PT", () => {
  assert.equal(slugifyTown("Castelo Branco"), "castelo-branco");
  assert.equal(slugifyTown("  São João da Madeira "), "sao-joao-da-madeira");
});

test("parseAmount e convertCurrency", () => {
  assert.equal(parseAmount("100,50"), 100.5);
  assert.ok(Number.isNaN(parseAmount("-1")));
  assert.equal(convertCurrency(100, 6.044), 604.4);
  assert.throws(() => convertCurrency(100, 0));
});

test("parseFrankfurter valida taxa", () => {
  assert.deepEqual(parseFrankfurter({ date: "2026-12-26", base: "EUR", quote: "BRL", rate: 6.044 }),
    { rate: 6.044, date: "2026-12-26", base: "EUR", quote: "BRL" });
  assert.throws(() => parseFrankfurter({}));
});

test("parseHexplace extrai campos", () => {
  const t = parseHexplace({ town: { name: "Castelo Branco", region: "Centro", slug: "castelo-branco", population: 33479 },
    values: { rent_m2: 4.54, sale_m2: 1065, jan_high: 11.48, jul_high: 31.32, hot_days: 23.8, hospital_km: 0.74, train_km: 0.62 },
    housing: {}, updated: "2026-11-10" });
  assert.equal(t.rentM2, 4.54);
  assert.equal(t.population, 33479);
  assert.throws(() => parseHexplace({}));
});

test("parseOpenVan extrai preços PT", () => {
  const f = parseOpenVan({ success: true, data: { PT: { country_name: "Portugal", currency: "EUR",
    prices: { gasoline: 1.8499, diesel: 1.935 }, fetched_at: "2026-12-20T19:49:46+03:00", sources: ["DGEG"] } } }, "PT");
  assert.equal(f.prices.diesel, 1.935);
  assert.throws(() => parseOpenVan({ success: false }, "PT"));
});

test("parseMetNo converte vento e agrupa dias", () => {
  const item = (time, temp, symbol) => ({ time, data: { instant: { details: { air_temperature: temp, relative_humidity: 50, wind_speed: 2.5 } },
    next_1_hours: { summary: { symbol_code: symbol } }, next_6_hours: { summary: { symbol_code: symbol } } } });
  const c = parseMetNo({ properties: { timeseries: [
    item("2026-12-26T12:00:00Z", 13, "partlycloudy_day"),
    item("2026-12-26T18:00:00Z", 9, "clearsky_night"),
    item("2026-12-27T12:00:00Z", 15, "lightrain"),
  ] } }, "Europe/Lisbon");
  assert.equal(c.desc, "Parcialmente nublado");
  assert.equal(c.windKmh, 9);
  assert.equal(c.daily.length, 2);
  assert.equal(c.daily[0].min, 9);
  assert.equal(c.daily[0].max, 13);
  assert.throws(() => parseMetNo({}));
});
