/* ===== Canivete Suíço — app.js ===== */
"use strict";

const $ = (id) => document.getElementById(id);
const { esc, normalizeCep, isHttpUrl, uuidV4, gerarSenha, slugifyTown, parseAmount, convertCurrency, parseFrankfurter, parseHexplace, parseOpenVan, parseMetNo } = window.CaniveteUtils;

/* ---------- helpers ---------- */
async function fetchJSON(url, opts = {}) {
  const { timeout, ...fetchOpts } = opts;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout || 15000);
  try {
    const res = await fetch(url, { ...fetchOpts, signal: ctrl.signal });
    if (res.status === 429) throw new Error("Muitos pedidos neste momento — espera um pouco e tenta de novo");
    if (!res.ok) throw new Error("A fonte respondeu com erro (" + res.status + ") — tenta de novo daqui a pouco");
    return await res.json();
  } catch (err) {
    if (err.name === "AbortError") throw new Error("Demorou demais — verifica a ligação e tenta de novo");
    throw err;
  } finally {
    clearTimeout(t);
  }
}

function setOut(id, content, cls) {
  const out = $(id);
  out.className = "out" + (cls ? " " + cls : "");
  out.innerHTML = content;
  return out;
}

/* Cache curto no browser, respeitando pedidos das fontes (hexplace 1h, combustível 10min). */
function cacheGet(key) {
  try {
    const raw = localStorage.getItem("canivete:" + key);
    if (!raw) return null;
    const item = JSON.parse(raw);
    return item.expires > Date.now() ? item.data : null;
  } catch { return null; }
}
function cacheSet(key, data, ttlMs) {
  try { localStorage.setItem("canivete:" + key, JSON.stringify({ expires: Date.now() + ttlMs, data })); } catch {}
}

function setBusy(btn, busy, label) {
  if (!btn) return;
  if (busy) { btn.dataset.label = btn.textContent; btn.disabled = true; btn.textContent = label || "…"; }
  else { btn.disabled = false; btn.textContent = btn.dataset.label || btn.textContent; }
}

/* ---------- copiar ---------- */
document.addEventListener("click", async (e) => {
  const btn = e.target.closest(".copy");
  if (!btn) return;
  const out = $(btn.dataset.copy);
  if (!out) return;
  const text = (out.innerText || "").trim();
  const orig = btn.textContent;
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = "copiado ✓";
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); btn.textContent = "copiado ✓"; } catch { btn.textContent = "erro"; }
    ta.remove();
  }
  setTimeout(() => (btn.textContent = orig), 1600);
});

/* ============================================================
   1. CLIMA — Open-Meteo (geocoding + forecast)
   ============================================================ */
const WMO = {
  0: ["Céu limpo", "☀️"], 1: ["Principalmente limpo", "🌤️"], 2: ["Parcialmente nublado", "⛅"],
  3: ["Encoberto", "☁️"], 45: ["Nevoeiro", "🌫️"], 48: ["Nevoeiro com geada", "🌫️"],
  51: ["Garoa leve", "🌦️"], 53: ["Garoa", "🌦️"], 55: ["Garoa forte", "🌧️"],
  56: ["Garoa congelante", "🌧️"], 57: ["Garoa congelante forte", "🌧️"],
  61: ["Chuva leve", "🌧️"], 63: ["Chuva", "🌧️"], 65: ["Chuva forte", "🌧️"],
  66: ["Chuva congelante", "🌧️"], 67: ["Chuva congelante forte", "🌧️"],
  71: ["Neve leve", "❄️"], 73: ["Neve", "❄️"], 75: ["Neve forte", "❄️"],
  77: ["Grãos de neve", "❄️"], 80: ["Pancadas de chuva leves", "🌦️"],
  81: ["Pancadas de chuva", "🌦️"], 82: ["Pancadas de chuva fortes", "⛈️"],
  85: ["Pancadas de neve", "❄️"], 86: ["Pancadas de neve fortes", "❄️"],
  95: ["Tempestade", "⛈️"], 96: ["Tempestade com granizo", "⛈️"], 99: ["Tempestade com granizo forte", "⛈️"],
};

const CIDADES_RAPIDAS = {
  "castelo branco": { latitude: 39.82364, longitude: -7.49101, name: "Castelo Branco", country: "Portugal", timezone: "Europe/Lisbon" },
  "caceres": { latitude: 39.47649, longitude: -6.37224, name: "Cáceres", country: "Espanha", timezone: "Europe/Madrid" },
  "lisboa": { latitude: 38.72509, longitude: -9.1498, name: "Lisboa", country: "Portugal", timezone: "Europe/Lisbon" },
};

function climaOpenMeteo(w) {
  const c = w.current;
  const [desc, emoji] = WMO[c.weather_code] || ["—", "🌡️"];
  return {
    desc, emoji, time: c.time || "", temperature: c.temperature_2m,
    apparent: c.apparent_temperature, humidity: c.relative_humidity_2m,
    windKmh: c.wind_speed_10m, source: "Open-Meteo",
    daily: (w.daily?.time || []).map((dia, i) => {
      const [dDesc, dEmoji] = WMO[w.daily.weather_code[i]] || ["—", "🌡️"];
      return { date: dia, desc: dDesc, emoji: dEmoji, min: w.daily.temperature_2m_min[i],
        max: w.daily.temperature_2m_max[i], rainChance: w.daily.precipitation_probability_max?.[i] ?? null };
    }),
  };
}

async function toolClima(cidade) {
  cidade = (cidade || "Castelo Branco").trim() || "Castelo Branco";
  const cacheKey = "clima:" + slugifyTown(cidade);
  let guardado = cacheGet(cacheKey);
  if (guardado?.clima && guardado?.local) {
    return renderClima(guardado.clima, guardado.local);
  }
  // Atalhos conhecidos dispensam procura da cidade (menos pedidos).
  let lugar = CIDADES_RAPIDAS[slugifyTown(cidade).replace(/-/g, " ")];
  if (!lugar) {
    const geo = await fetchJSON("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(cidade) + "&count=1&language=pt&format=json");
    if (!geo.results || !geo.results.length) throw new Error("Cidade não encontrada: " + cidade);
    lugar = geo.results[0];
  }
  const { latitude, longitude, name, country, admin1, timezone } = lugar;
  const local = name + (admin1 ? ", " + admin1 : "") + (country ? ", " + country : "");
  let clima;
  try {
    const w = await fetchJSON(
      "https://api.open-meteo.com/v1/forecast?latitude=" + latitude + "&longitude=" + longitude +
      "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=auto"
    );
    clima = climaOpenMeteo(w);
  } catch (erroPrincipal) {
    // A Open-Meteo limita pedidos por rede; se falhar, usa logo outra fonte gratuita.
    try {
      const met = await fetchJSON(
        "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=" + Number(latitude).toFixed(4) + "&lon=" + Number(longitude).toFixed(4)
      );
      clima = parseMetNo(met, timezone);
    } catch {
      throw new Error("Não consegui buscar o clima agora. Espera um pouco e tenta outra vez.");
    }
  }
  cacheSet(cacheKey, { clima, local }, 30 * 60 * 1000);
  return renderClima(clima, local);
}

function renderClima(clima, local) {
  const dias = (clima.daily || []).map((d, i) => {
    const rotulo = i === 0 ? "Hoje" : i === 1 ? "Amanhã" : d.date;
    return `<tr><td class="k">${esc(rotulo)}</td><td class="v">${d.emoji} ${esc(d.desc)} · ${esc(d.min)}–${esc(d.max)} °C${d.rainChance != null ? " · chuva " + esc(d.rainChance) + "%" : ""}</td></tr>`;
  }).join("");
  const linha = (k, v) => v == null ? "" : `<tr><td class="k">${esc(k)}</td><td class="v">${esc(v)}</td></tr>`;
  return setOut("clima-out",
    `<div class="big">${clima.emoji} ${esc(clima.desc)}</div>` +
    `<div class="dim">${esc(local)}${clima.time ? " · atualizado " + esc(String(clima.time).replace("T", " ").replace(/Z$/, "")) : ""}</div><br>` +
    `<table>` +
    linha("Temperatura", clima.temperature != null ? clima.temperature + " °C" : null) +
    linha("Sensação", clima.apparent != null ? clima.apparent + " °C" : null) +
    linha("Umidade", clima.humidity != null ? clima.humidity + " %" : null) +
    linha("Vento", clima.windKmh != null ? clima.windKmh + " km/h" : null) +
    `</table>` +
    (dias ? `<div class="dim" style="margin:10px 0 4px">Previsão de 3 dias</div><table>${dias}</table>` : "") +
    `<div class="dim" style="margin-top:8px">Fonte: ${esc(clima.source || "")}</div>`
  );
}
$("clima-btn").addEventListener("click", async () => {
  const btn = $("clima-btn"); setBusy(btn, true);
  try { await toolClima($("clima-cidade").value); }
  catch (err) { setOut("clima-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});
$("clima-cidade").addEventListener("keydown", (e) => { if (e.key === "Enter") $("clima-btn").click(); });
document.querySelectorAll("[data-clima-cidade]").forEach((chip) => {
  chip.addEventListener("click", () => { $("clima-cidade").value = chip.dataset.climaCidade; $("clima-btn").click(); });
});

/* ============================================================
   2. CÂMBIO — Frankfurter v2 (EUR/BRL/USD), fallback ExchangeRate-API
   ============================================================ */
const SIMBOLOS = { EUR: "€", BRL: "R$", USD: "US$" };

async function toolCambio(valor, de, para) {
  const amount = parseAmount(valor ?? $("cambio-valor").value);
  de = (de || $("cambio-de").value || "EUR").toUpperCase();
  para = (para || $("cambio-para").value || "BRL").toUpperCase();
  if (!Number.isFinite(amount)) throw new Error("Valor inválido");
  let rate = 1, date = "", provider = "mesma moeda";
  if (de !== para) {
    try {
      const f = parseFrankfurter(await fetchJSON(
        "https://api.frankfurter.dev/v2/rate/" + de.toLowerCase() + "/" + para.toLowerCase()));
      rate = f.rate; date = f.date; provider = "Frankfurter v2 (taxa de referência)";
    } catch (e) {
      const d = await fetchJSON("https://open.er-api.com/v6/latest/" + de);
      if (!d || d.result !== "success" || !d.rates?.[para]) throw new Error("Câmbio indisponível");
      rate = Number(d.rates[para]); provider = "ExchangeRate (fonte de reserva)";
    }
  }
  const convertido = convertCurrency(amount, rate);
  const fmt = (n) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return setOut("cambio-out",
    `<div class="big">${esc(SIMBOLOS[de] || de)} ${esc(fmt(amount))} = ${esc(SIMBOLOS[para] || para)} ${esc(fmt(convertido))}</div>` +
    `<div class="dim" style="margin-top:8px">1 ${esc(de)} = ${esc(rate.toFixed(4))} ${esc(para)}${date ? " · " + esc(date) : ""} · ${esc(provider)}</div>`
  );
}
$("cambio-btn").addEventListener("click", async () => {
  const btn = $("cambio-btn"); setBusy(btn, true, "Convertendo…");
  try { await toolCambio(); }
  catch (err) { setOut("cambio-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});
$("cambio-valor").addEventListener("keydown", (e) => { if (e.key === "Enter") $("cambio-btn").click(); });

/* ============================================================
   2b. LOCALIDADES PT — hexplace (CC BY 4.0, cache 1h)
   ============================================================ */
async function toolHexplace(nome) {
  const slug = slugifyTown(nome ?? $("hexplace-input").value);
  if (!slug) throw new Error("Digite uma localidade de Portugal");
  let data = cacheGet("hexplace:" + slug);
  if (!data) {
    data = await fetchJSON("https://hexplace.org/api/v1/portugal/towns/" + encodeURIComponent(slug));
    cacheSet("hexplace:" + slug, data, 60 * 60 * 1000);
  }
  const t = parseHexplace(data);
  const linha = (k, v) => v == null ? "" : `<tr><td class="k">${esc(k)}</td><td class="v">${esc(v)}</td></tr>`;
  const url = "https://hexplace.org/portugal/" + encodeURIComponent(t.slug || slug) + "/";
  return setOut("hexplace-out",
    `<div class="big">${esc(t.name)}${t.region ? " · " + esc(t.region) : ""}</div><table>` +
    linha("População", t.population?.toLocaleString("pt-PT")) +
    linha("Renda média", t.rentM2 != null ? t.rentM2 + " €/m²/mês" : null) +
    linha("Preço de venda", t.saleM2 != null ? Number(t.saleM2).toLocaleString("pt-PT") + " €/m²" : null) +
    linha("Máxima janeiro / julho", t.janHigh != null && t.julHigh != null ? t.janHigh + " °C / " + t.julHigh + " °C" : null) +
    linha("Dias acima de 35 °C/ano", t.hotDays) +
    linha("Hospital / comboio", [t.hospitalKm != null ? t.hospitalKm + " km" : null, t.trainKm != null ? t.trainKm + " km" : null].filter(Boolean).join(" · ") || null) +
    `</table><div class="dim" style="margin-top:8px">Dados: <a href="${esc(url)}" target="_blank" rel="noopener">hexplace</a> (CC BY 4.0)${t.updated ? " · atualizado " + esc(t.updated) : ""}</div>`
  );
}
$("hexplace-btn").addEventListener("click", async () => {
  const btn = $("hexplace-btn"); setBusy(btn, true, "Buscando…");
  try { await toolHexplace(); }
  catch (err) { setOut("hexplace-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});
$("hexplace-input").addEventListener("keydown", (e) => { if (e.key === "Enter") $("hexplace-btn").click(); });

/* ============================================================
   2c. COMBUSTÍVEL PT/ES — OpenVan.camp (CC BY 4.0, cache 10min)
   ============================================================ */
async function toolCombustivel(pais) {
  const code = (pais || $("combustivel-pais").value || "PT").toUpperCase();
  let data = cacheGet("combustivel:" + code);
  if (!data) {
    data = await fetchJSON("https://openvan.camp/api/fuel/prices?country=" + code.toLowerCase() + "&source=canivete-suico");
    cacheSet("combustivel:" + code, data, 10 * 60 * 1000);
  }
  const f = parseOpenVan(data, code);
  const nomes = { gasoline: "Gasolina", gasoline_premium: "Gasolina premium", diesel: "Gasóleo/diesel", diesel_premium: "Diesel premium", lpg: "GPL/LPG" };
  const rows = Object.entries(nomes)
    .filter(([k]) => f.prices[k] != null)
    .map(([k, nome]) => `<tr><td class="k">${esc(nome)}</td><td class="v">${esc(Number(f.prices[k]).toFixed(3))} €/L</td></tr>`)
    .join("");
  if (!rows) throw new Error("Sem preços para " + code);
  return setOut("combustivel-out",
    `<div class="big">${esc(f.name)} — preços médios</div><table>${rows}</table>` +
    `<div class="dim" style="margin-top:8px">Dados: <a href="https://openvan.camp/" target="_blank" rel="noopener">OpenVan.camp</a> (CC BY 4.0)` +
    `${f.sources.length ? " · fontes: " + esc(f.sources.join(", ")) : ""}${f.fetchedAt ? " · recolhido " + esc(f.fetchedAt.slice(0, 10)) : ""}</div>`
  );
}
$("combustivel-btn").addEventListener("click", async () => {
  const btn = $("combustivel-btn"); setBusy(btn, true, "Buscando…");
  try { await toolCombustivel(); }
  catch (err) { setOut("combustivel-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});

/* ============================================================
   3. CRIPTO — CoinGecko
   ============================================================ */
async function toolCripto() {
  const d = await fetchJSON("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=brl,usd&include_24hr_change=true");
  const linha = (nome, emoji, id) => {
    const c = d[id];
    if (!c) return "";
    const varBrl = c.brl_24h_change;
    const cls = varBrl >= 0 ? "okc" : "err";
    return `<tr><td class="k">${emoji} ${esc(nome)}</td>` +
      `<td class="v">R$ ${esc(Number(c.brl).toLocaleString("pt-BR", { maximumFractionDigits: 0 }))}</td>` +
      `<td class="v">US$ ${esc(Number(c.usd).toLocaleString("en-US", { maximumFractionDigits: 0 }))}</td>` +
      `<td class="${cls}">${varBrl >= 0 ? "▲" : "▼"} ${esc(Math.abs(varBrl).toFixed(2))}%</td></tr>`;
  };
  return setOut("cripto-out",
    `<table>` +
    `<tr><td class="k"></td><td class="v">BRL</td><td class="v">USD</td><td class="v">24h</td></tr>` +
    linha("Bitcoin", "₿", "bitcoin") + linha("Ethereum", "Ξ", "ethereum") +
    `</table><div class="dim" style="margin-top:8px">CoinGecko · variação em reais (24h)</div>`
  );
}
$("cripto-btn").addEventListener("click", async () => {
  const btn = $("cripto-btn"); setBusy(btn, true, "Carregando…");
  try { await toolCripto(); }
  catch (err) { setOut("cripto-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});

/* ============================================================
   4. QR CODE — goqr.me
   ============================================================ */
function toolQR(texto) {
  texto = (texto || "").trim();
  if (!texto) throw new Error("Digite um texto ou URL");
  const url = "https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=10&data=" + encodeURIComponent(texto);
  return setOut("qr-out", `<img src="${esc(url)}" alt="QR Code" width="220" height="220"><div class="dim">${esc(texto.slice(0, 60))}${texto.length > 60 ? "…" : ""}</div>`);
}
$("qr-btn").addEventListener("click", () => {
  try { toolQR($("qr-texto").value); }
  catch (err) { setOut("qr-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
});
$("qr-texto").addEventListener("keydown", (e) => { if (e.key === "Enter") $("qr-btn").click(); });

/* ============================================================
   5. MEU IP — ipwho.is (fallback ipinfo.io)
   ============================================================ */
async function toolIP() {
  try {
    const d = await fetchJSON("https://ipwho.is/");
    if (!d.success) throw new Error("falha");
    const flag = d.flag && d.flag.emoji ? d.flag.emoji : (d.country_flag ? d.country_flag : "🌐");
    return setOut("ip-out",
      `<div class="big">${esc(flag)} ${esc(d.ip)}</div>` +
      `<table>` +
      `<tr><td class="k">Localização</td><td class="v">${esc(d.city || "—")}, ${esc(d.region || "—")}, ${esc(d.country || "—")}</td></tr>` +
      `<tr><td class="k">Provedor</td><td class="v">${esc(d.connection?.isp || d.isp || "—")}</td></tr>` +
      `<tr><td class="k">Organização</td><td class="v">${esc(d.connection?.org || d.org || "—")}</td></tr>` +
      `<tr><td class="k">Fuso horário</td><td class="v">${esc(d.timezone?.id || d.timezone || "—")}</td></tr>` +
      `<tr><td class="k">Coordenadas</td><td class="v">${esc(d.latitude ?? "—")}, ${esc(d.longitude ?? "—")}</td></tr>` +
      `</table>`
    );
  } catch (e) {
    const d = await fetchJSON("https://ipinfo.io/json");
    return setOut("ip-out",
      `<div class="big">🌐 ${esc(d.ip)}</div>` +
      `<table>` +
      `<tr><td class="k">Localização</td><td class="v">${esc(d.city || "—")}, ${esc(d.region || "—")}, ${esc(d.country || "—")}</td></tr>` +
      `<tr><td class="k">Provedor</td><td class="v">${esc(d.org || "—")}</td></tr>` +
      `<tr><td class="k">Fuso horário</td><td class="v">${esc(d.timezone || "—")}</td></tr>` +
      `</table>`
    );
  }
}
$("ip-btn").addEventListener("click", async () => {
  const btn = $("ip-btn"); setBusy(btn, true, "Localizando…");
  try { await toolIP(); }
  catch (err) { setOut("ip-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});

/* ============================================================
   6. CEP — ViaCEP
   ============================================================ */
async function toolCEP(cep) {
  cep = normalizeCep(cep);
  if (cep.length !== 8) throw new Error("CEP deve ter 8 dígitos");
  const d = await fetchJSON("https://viacep.com.br/ws/" + cep + "/json/");
  if (d.erro) throw new Error("CEP não encontrado");
  return setOut("cep-out",
    `<div class="big">${esc(d.logradouro || "—")}</div>` +
    `<table>` +
    `<tr><td class="k">Bairro</td><td class="v">${esc(d.bairro || "—")}</td></tr>` +
    `<tr><td class="k">Cidade</td><td class="v">${esc(d.localidade || "—")} - ${esc(d.uf || "—")}</td></tr>` +
    `<tr><td class="k">Complemento</td><td class="v">${esc(d.complemento || "—")}</td></tr>` +
    `<tr><td class="k">DDD</td><td class="v">${esc(d.ddd || "—")}</td></tr>` +
    `</table>`
  );
}
$("cep-btn").addEventListener("click", async () => {
  const btn = $("cep-btn"); setBusy(btn, true, "Buscando…");
  try { await toolCEP($("cep-input").value); }
  catch (err) { setOut("cep-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});
$("cep-input").addEventListener("keydown", (e) => { if (e.key === "Enter") $("cep-btn").click(); });

/* ============================================================
   7. PIADA — JokeAPI (pt)
   ============================================================ */
async function toolPiada() {
  const d = await fetchJSON("https://v2.jokeapi.dev/joke/Any?lang=pt&blacklistFlags=nsfw,racist,sexist,explicit");
  if (d.error) throw new Error("Não consegui buscar piada");
  const body = d.type === "twopart"
    ? `<div class="quote">${esc(d.setup)}</div><div class="author" style="margin-top:6px">${esc(d.delivery)}</div>`
    : `<div class="quote">${esc(d.joke)}</div>`;
  return setOut("piada-out", body + `<div class="dim" style="margin-top:10px">categoria: ${esc(d.category || "—")} · JokeAPI</div>`);
}
$("piada-btn").addEventListener("click", async () => {
  const btn = $("piada-btn"); setBusy(btn, true, "Pensando…");
  try { await toolPiada(); }
  catch (err) { setOut("piada-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});

/* ============================================================
   8. CHUCK NORRIS
   ============================================================ */
async function toolChuck() {
  const d = await fetchJSON("https://api.chucknorris.io/jokes/random");
  return setOut("chuck-out", `<div class="quote">${esc(d.value)}</div><div class="author" style="margin-top:10px">— Chuck Norris 🥋</div>`);
}
$("chuck-btn").addEventListener("click", async () => {
  const btn = $("chuck-btn"); setBusy(btn, true, "Consultando Chuck…");
  try { await toolChuck(); }
  catch (err) { setOut("chuck-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});

/* ============================================================
   9. CITAÇÃO — DummyJSON
   ============================================================ */
async function toolCitacao() {
  const d = await fetchJSON("https://dummyjson.com/quotes/random");
  return setOut("citacao-out",
    `<div class="quote">“${esc(d.quote)}”</div><div class="author">— ${esc(d.author)}</div>`
  );
}
$("citacao-btn").addEventListener("click", async () => {
  const btn = $("citacao-btn"); setBusy(btn, true, "Buscando…");
  try { await toolCitacao(); }
  catch (err) { setOut("citacao-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});

/* ============================================================
   10. DICIONÁRIO INGLÊS — dictionaryapi.dev
   ============================================================ */
async function toolDicEN(palavra) {
  palavra = (palavra || "").trim().toLowerCase();
  if (!palavra) throw new Error("Digite uma palavra");
  const d = await fetchJSON("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(palavra));
  const entry = d[0];
  const fon = entry.phonetic || (entry.phonetics || []).map((p) => p.text).find(Boolean) || "";
  const defs = (entry.meanings || []).slice(0, 3).map((m) =>
    `<div class="def"><span class="pos">${esc(m.partOfSpeech || "")}</span><br>` +
    (m.definitions || []).slice(0, 3).map((df) =>
      `• ${esc(df.definition)}${df.example ? `<br><span class="dim">ex: ${esc(df.example)}</span>` : ""}`
    ).join("<br>") + `</div>`
  ).join("");
  return setOut("dicen-out",
    `<div class="big">${esc(entry.word)}</div>` +
    (fon ? `<div class="dim">/${esc(fon)}/</div>` : "") +
    `<div style="margin-top:8px">${defs}</div>`
  );
}
$("dicen-btn").addEventListener("click", async () => {
  const btn = $("dicen-btn"); setBusy(btn, true, "Definindo…");
  try { await toolDicEN($("dicen-input").value); }
  catch (err) { setOut("dicen-out", `<span class="err">⚠️ ${esc(err.message)} — palavra não encontrada?</span>`); }
  finally { setBusy(btn, false); }
});
$("dicen-input").addEventListener("keydown", (e) => { if (e.key === "Enter") $("dicen-btn").click(); });

/* ============================================================
   11. DICIONÁRIO PORTUGUÊS — Dicionário Aberto
   ============================================================ */
async function toolDicPT(palavra) {
  palavra = (palavra || "").trim().toLowerCase();
  if (!palavra) throw new Error("Digite uma palavra");
  const d = await fetchJSON("https://api.dicionario-aberto.net/word/" + encodeURIComponent(palavra));
  if (!Array.isArray(d) || !d.length) throw new Error("Palavra não encontrada no Dicionário Aberto");
  const defs = d.slice(0, 3).map((item) => {
    const doc = new DOMParser().parseFromString(item.xml || "", "text/xml");
    const defsEl = [...doc.querySelectorAll("def")].slice(0, 3).map((el) => el.textContent.trim()).filter(Boolean);
    const gram = doc.querySelector("gramGrp")?.textContent?.trim() || "";
    return `<div class="def">${gram ? `<span class="pos">${esc(gram)}</span><br>` : ""}${defsEl.map((t) => "• " + esc(t)).join("<br>")}</div>`;
  }).join("");
  return setOut("dicpt-out", `<div class="big">${esc(palavra)}</div><div style="margin-top:8px">${defs}</div>`);
}
$("dicpt-btn").addEventListener("click", async () => {
  const btn = $("dicpt-btn"); setBusy(btn, true, "Definindo…");
  try { await toolDicPT($("dicpt-input").value); }
  catch (err) { setOut("dicpt-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});
$("dicpt-input").addEventListener("keydown", (e) => { if (e.key === "Enter") $("dicpt-btn").click(); });

/* ============================================================
   12. LOREM IPSUM — Bacon Ipsum
   ============================================================ */
async function toolLorem(qtd) {
  const n = parseInt(qtd, 10) || 2;
  const d = await fetchJSON("https://baconipsum.com/api/?type=meat-and-filler&paras=" + n);
  const texto = (Array.isArray(d) ? d : []).map((p) => `<p style="margin:0 0 8px">${esc(p)}</p>`).join("");
  if (!texto) throw new Error("resposta vazia");
  return setOut("lorem-out", texto);
}
$("lorem-btn").addEventListener("click", async () => {
  const btn = $("lorem-btn"); setBusy(btn, true, "Gerando…");
  try { await toolLorem($("lorem-qtd").value); }
  catch (err) { setOut("lorem-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});

/* ============================================================
   13. CACHORRO — Dog CEO
   ============================================================ */
async function toolDog() {
  const d = await fetchJSON("https://dog.ceo/api/breeds/image/random");
  const url = d.message;
  if (!/^https:\/\//.test(url)) throw new Error("URL inválida");
  const img = new Image();
  img.src = url;
  img.alt = "Cachorro aleatório";
  img.width = 260;
  await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error("falha ao carregar imagem")); });
  return setOut("dog-out", img.outerHTML);
}
$("dog-btn").addEventListener("click", async () => {
  const btn = $("dog-btn"); setBusy(btn, true, "Buscando cão…");
  try { await toolDog(); }
  catch (err) { setOut("dog-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});

/* ============================================================
   14. ENCURTADOR — is.gd
   ============================================================ */
async function toolShort(url) {
  url = (url || "").trim();
  if (!isHttpUrl(url)) throw new Error("URL inválida — inclua http:// ou https://");
  const d = await fetchJSON("https://is.gd/create.php?format=json&url=" + encodeURIComponent(url));
  if (d.shorturl) {
    return setOut("short-out",
      `<div class="big okc">${esc(d.shorturl)}</div>` +
      `<div class="dim">${esc(url.slice(0, 70))}${url.length > 70 ? "…" : ""}</div>`
    );
  }
  throw new Error(d.errormessage || "falha ao encurtar");
}
$("short-btn").addEventListener("click", async () => {
  const btn = $("short-btn"); setBusy(btn, true, "Encurtando…");
  try { await toolShort($("short-input").value); }
  catch (err) { setOut("short-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});
$("short-input").addEventListener("keydown", (e) => { if (e.key === "Enter") $("short-btn").click(); });

/* ============================================================
   15. UUID + SENHA — local (crypto API)
   ============================================================ */
$("uuid-btn").addEventListener("click", () => {
  setOut("uuid-out", `<div class="big">${esc(uuidV4())}</div>`);
});

$("senha-btn").addEventListener("click", () => {
  const tam = parseInt($("senha-tam").value, 10) || 16;
  setOut("senha-out", `<div class="big">${esc(gerarSenha(tam))}</div><div class="dim">${tam} caracteres · letras, números e símbolos</div>`);
});


/* ============================================================
   50 SITES FAVORITOS — links externos com pesquisa e filtros
   Fonte da lista: carrossel @imthegeekjr, verificado em 26/12/2026.
   Estes sites NÃO fazem parte do deck: abrem fora do Canivete.
   ============================================================ */
const SITES_FAVORITOS = [
  { nome: "10 Minute Mail", cat: "Segurança e privacidade", desc: "Email descartável de curta duração para registos pontuais.", url: "https://10minutemail.com", aviso: "privacidade: não usar para contas importantes" },
  { nome: "AlternativeTo", cat: "Utilidades", desc: "Encontra alternativas a programas e serviços conhecidos.", url: "https://alternativeto.net" },
  { nome: "Archive.today", cat: "Utilidades", desc: "Consulta cópias arquivadas de páginas web.", url: "https://archive.today", aviso: "pode falhar; confirma a fonte original" },
  { nome: "Carbon", cat: "Programação", desc: "Transforma código em imagens bonitas para partilhar.", url: "https://carbon.now.sh" },
  { nome: "Cleanup.pictures", cat: "Imagem e design", desc: "Remove objetos, pessoas e defeitos de fotografias.", url: "https://cleanup.pictures", aviso: "freemium" },
  { nome: "Code Beautify", cat: "Programação", desc: "Formata, valida e converte código e dados em vários formatos.", url: "https://codebeautify.org", aviso: "freemium" },
  { nome: "Coffitivity", cat: "Música, vídeo e foco", desc: "Som ambiente de café para trabalhar e concentrar.", url: "https://coffitivity.com" },
  { nome: "Connected Papers", cat: "Estudo e pesquisa", desc: "Mapa visual de artigos científicos relacionados.", url: "https://www.connectedpapers.com", aviso: "freemium" },
  { nome: "Consensus", cat: "Estudo e pesquisa", desc: "Pesquisa respostas em artigos científicos com IA.", url: "https://consensus.app", aviso: "freemium" },
  { nome: "DOAJ", cat: "Estudo e pesquisa", desc: "Diretório de revistas científicas de acesso aberto.", url: "https://doaj.org" },
  { nome: "Downdetector", cat: "Utilidades", desc: "Verifica se um serviço está com falhas reportadas.", url: "https://downdetector.com" },
  { nome: "Elicit", cat: "Estudo e pesquisa", desc: "Ajuda a pesquisar e comparar literatura científica com IA.", url: "https://elicit.com", aviso: "freemium" },
  { nome: "Every Noise at Once", cat: "Música, vídeo e foco", desc: "Mapa enorme de géneros musicais para descobrir sons.", url: "https://everynoise.com" },
  { nome: "ExplainShell", cat: "Programação", desc: "Explica comandos de terminal e cada opção usada.", url: "https://explainshell.com" },
  { nome: "Fast.com", cat: "Utilidades", desc: "Teste rápido da velocidade da ligação à internet.", url: "https://fast.com" },
  { nome: "File.io", cat: "Utilidades", desc: "Partilha temporária de ficheiros por link.", url: "https://www.file.io", aviso: "privacidade: não enviar documentos sensíveis" },
  { nome: "Have I Been Pwned", cat: "Segurança e privacidade", desc: "Verifica se um email apareceu em fugas de dados conhecidas.", url: "https://haveibeenpwned.com" },
  { nome: "iLovePDF", cat: "PDF e documentos", desc: "Junta, divide, comprime e converte ficheiros PDF.", url: "https://www.ilovepdf.com", aviso: "freemium · cuidado com documentos sensíveis" },
  { nome: "Internet Archive", cat: "Estudo e pesquisa", desc: "Biblioteca digital e arquivo histórico da web.", url: "https://archive.org" },
  { nome: "JSON Formatter", cat: "Programação", desc: "Formata e valida JSON de forma legível.", url: "https://jsonformatter.org" },
  { nome: "JustWatch", cat: "Música, vídeo e foco", desc: "Descobre onde um filme ou série está disponível para ver.", url: "https://www.justwatch.com", aviso: "freemium" },
  { nome: "Mockuuups Studio", cat: "Imagem e design", desc: "Mockups para apresentar sites, apps e produtos.", url: "https://mockuuups.studio", aviso: "freemium" },
  { nome: "Music for Programming", cat: "Música, vídeo e foco", desc: "Misturas musicais longas para programar sem distrações.", url: "https://musicforprogramming.net" },
  { nome: "myNoise", cat: "Música, vídeo e foco", desc: "Paisagens sonoras ajustáveis para foco, calma e sono.", url: "https://mynoise.net", aviso: "alguns sons são pagos" },
  { nome: "Open Culture", cat: "Estudo e pesquisa", desc: "Cursos, livros, filmes e recursos culturais gratuitos.", url: "https://www.openculture.com" },
  { nome: "Open Library", cat: "Estudo e pesquisa", desc: "Catálogo aberto de livros e empréstimo digital.", url: "https://openlibrary.org" },
  { nome: "OpenStax", cat: "Estudo e pesquisa", desc: "Manuais académicos gratuitos de várias áreas.", url: "https://openstax.org" },
  { nome: "Perplexity", cat: "Estudo e pesquisa", desc: "Motor de respostas com IA e fontes citadas.", url: "https://www.perplexity.ai", aviso: "freemium" },
  { nome: "Photopea", cat: "Imagem e design", desc: "Editor de imagens avançado diretamente no navegador.", url: "https://www.photopea.com", aviso: "freemium" },
  { nome: "Privnote", cat: "Segurança e privacidade", desc: "Notas que se autodestroem depois de lidas.", url: "https://privnote.com", aviso: "privacidade: não usar para senhas importantes" },
  { nome: "Project Gutenberg", cat: "Estudo e pesquisa", desc: "Livros gratuitos em domínio público.", url: "https://www.gutenberg.org" },
  { nome: "Radio Garden", cat: "Música, vídeo e foco", desc: "Ouve rádios ao vivo de todo o mundo num globo interativo.", url: "https://radio.garden" },
  { nome: "Raindrop.io", cat: "Utilidades", desc: "Organiza favoritos, links e coleções visuais.", url: "https://raindrop.io", aviso: "freemium" },
  { nome: "Ray.so", cat: "Programação", desc: "Cria imagens elegantes de trechos de código.", url: "https://ray.so" },
  { nome: "Regex101", cat: "Programação", desc: "Testa e explica expressões regulares passo a passo.", url: "https://regex101.com" },
  { nome: "Remove.bg", cat: "Imagem e design", desc: "Remove o fundo de imagens; agora redireciona para a Canva.", url: "https://www.remove.bg", aviso: "freemium · redireciona para Canva" },
  { nome: "SciSpace", cat: "Estudo e pesquisa", desc: "Ajuda a ler e compreender artigos científicos com IA.", url: "https://scispace.com", aviso: "freemium" },
  { nome: "Semantic Scholar", cat: "Estudo e pesquisa", desc: "Pesquisa académica com resumos e ligações entre artigos.", url: "https://www.semanticscholar.org" },
  { nome: "Shots", cat: "Imagem e design", desc: "Cria mockups e apresentações visuais de produtos digitais.", url: "https://shots.so", aviso: "freemium" },
  { nome: "SimilarSites", cat: "Utilidades", desc: "Encontra sites semelhantes a um endereço conhecido.", url: "https://www.similarsites.com", aviso: "freemium" },
  { nome: "Smallpdf", cat: "PDF e documentos", desc: "Ferramentas online para editar e converter PDFs.", url: "https://smallpdf.com", aviso: "freemium · cuidado com documentos sensíveis" },
  { nome: "Squoosh", cat: "Imagem e design", desc: "Comprime e converte imagens no navegador.", url: "https://squoosh.app" },
  { nome: "Summarize.tech", cat: "Estudo e pesquisa", desc: "Resume vídeos longos do YouTube por link.", url: "https://summarize.tech", aviso: "instável no teste de 26/12/2026" },
  { nome: "Temp Mail", cat: "Segurança e privacidade", desc: "Caixa de email temporária para registos pontuais.", url: "https://temp-mail.org", aviso: "privacidade: não usar para contas importantes" },
  { nome: "TinEye", cat: "Imagem e design", desc: "Pesquisa reversa para encontrar onde uma imagem aparece.", url: "https://tineye.com", aviso: "freemium" },
  { nome: "Tunefind", cat: "Música, vídeo e foco", desc: "Identifica músicas usadas em filmes, séries e jogos.", url: "https://www.tunefind.com", aviso: "freemium" },
  { nome: "Unpaywall", cat: "Estudo e pesquisa", desc: "Procura versões legais e gratuitas de artigos científicos.", url: "https://unpaywall.org" },
  { nome: "VideoBGRemover", cat: "Imagem e design", desc: "Remove o fundo de vídeos online.", url: "https://videobgremover.com", aviso: "pago por minuto" },
  { nome: "VirusTotal", cat: "Segurança e privacidade", desc: "Analisa ficheiros e links suspeitos com vários motores.", url: "https://www.virustotal.com", aviso: "privacidade: não enviar ficheiros sensíveis" },
  { nome: "WolframAlpha", cat: "Estudo e pesquisa", desc: "Calcula e responde perguntas de matemática, ciência e dados.", url: "https://www.wolframalpha.com", aviso: "freemium" },
];
(function buildSitesFavoritos() {
  const grid = $("sites-grid");
  const search = $("sites-search");
  const count = $("sites-count");
  const empty = $("sites-empty");
  if (!grid || !search || !count || !empty) return;
  let categoriaAtiva = "Todas";
  const normalizar = (texto) => String(texto || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const ordenados = [...SITES_FAVORITOS].sort((a, b) =>
    a.cat.localeCompare(b.cat, "pt") || a.nome.localeCompare(b.nome, "pt"));
  function render() {
    const termo = normalizar(search.value);
    const visiveis = ordenados.filter((site) =>
      (categoriaAtiva === "Todas" || site.cat === categoriaAtiva) &&
      (!termo || normalizar(site.nome + " " + site.cat + " " + site.desc).includes(termo)));
    grid.innerHTML = visiveis.map((site) =>
      `<article class="site-card"><div class="site-cat">${esc(site.cat)}</div>` +
      `<h3 class="site-name">${esc(site.nome)}</h3>` +
      `<p class="site-desc">${esc(site.desc)}</p>` +
      (site.aviso ? `<span class="site-warning">⚠️ ${esc(site.aviso)}</span>` : "") +
      `<a class="site-open" href="${esc(site.url)}" target="_blank" rel="noopener noreferrer">Abrir site ↗</a></article>`
    ).join("");
    count.textContent = visiveis.length + " de " + SITES_FAVORITOS.length + " sites" +
      (categoriaAtiva === "Todas" ? "" : " em " + categoriaAtiva);
    empty.hidden = visiveis.length !== 0;
  }
  search.addEventListener("input", render);
  document.querySelectorAll(".site-filter").forEach((btn) => {
    btn.addEventListener("click", () => {
      categoriaAtiva = btn.dataset.siteFilter || "Todas";
      document.querySelectorAll(".site-filter").forEach((outro) => {
        const ativo = outro === btn;
        outro.classList.toggle("is-active", ativo);
        outro.setAttribute("aria-pressed", ativo ? "true" : "false");
      });
      render();
    });
  });
  render();
})();

/* ============================================================
   SEÇÃO BIBLIOTECAS PYTHON — awesome-python
   ============================================================ */
const LIBS = [
  { nome: "requests", cat: "HTTP Clients", desc: "HTTP para humanos — o padrão de ouro para consumir APIs em Python.", url: "https://github.com/psf/requests" },
  { nome: "httpx", cat: "HTTP Clients", desc: "Cliente HTTP moderno, síncrono e assíncrono, com HTTP/2.", url: "https://github.com/encode/httpx" },
  { nome: "fastapi", cat: "Web Frameworks", desc: "API moderna e rápida com Python 3.8+, tipagem e OpenAPI automático.", url: "https://github.com/fastapi/fastapi" },
  { nome: "beautifulsoup4", cat: "Web Scraping", desc: "Extraia dados de HTML/XML com seletores simples.", url: "https://www.crummy.com/software/BeautifulSoup/" },
  { nome: "scrapy", cat: "Web Scraping", desc: "Framework completo de crawler/scraping em alta escala.", url: "https://github.com/scrapy/scrapy" },
  { nome: "rich", cat: "CLI", desc: "Terminal bonito: cores, tabelas, barras de progresso e markdown.", url: "https://github.com/Textualize/rich" },
  { nome: "typer", cat: "CLI", desc: "CLIs incríveis com type hints, baseado no Click.", url: "https://github.com/fastapi/typer" },
  { nome: "geopy", cat: "Geolocation", desc: "Geocoding com Google, Nominatim, Bing e mais — lat/lon para endereços.", url: "https://github.com/geopy/geopy" },
  { nome: "qrcode", cat: "Imagens", desc: "Gere QR Codes em Python (com Pillow).", url: "https://github.com/lincolnloop/python-qrcode" },
  { nome: "python-dotenv", cat: "Config", desc: "Carregue variáveis de ambiente de arquivos .env.", url: "https://github.com/theskumar/python-dotenv" },
  { nome: "faker", cat: "Test Data", desc: "Gere dados fake realistas: nomes, endereços, CPF, textos e mais.", url: "https://github.com/joke2k/faker" },
  { nome: "arrow", cat: "Datas", desc: "Datas e horas com API humana e fuso horário sem dor.", url: "https://github.com/arrow-py/arrow" },
];
(function buildLibs() {
  const grid = $("libs-grid");
  grid.innerHTML = LIBS.map((l) =>
    `<div class="lib-card"><div class="lcat">${esc(l.cat)}</div><div class="lname">${esc(l.nome)}</div>` +
    `<div class="ldesc">${esc(l.desc)}</div><a href="${esc(l.url)}" target="_blank" rel="noopener">ver no GitHub ↗</a></div>`
  ).join("");
})();

/* ============================================================
   AUTOTESTE — ?autotest=1 roda todas as ferramentas e reporta
   ============================================================ */
async function runAutoTest() {
  const report = $("autotest-report");
  report.hidden = false;
  const linhas = ["🪛 AUTOTESTE do Canivete Suíço — " + new Date().toISOString()];
  const testes = [
    ["clima", () => toolClima("Castelo Branco")],
    ["cambio", () => toolCambio(100, "EUR", "BRL")],
    ["hexplace", () => toolHexplace("Castelo Branco")],
    ["combustivel", () => toolCombustivel("PT")],
    ["cripto", () => toolCripto()],
    ["qr", () => toolQR("https://github.com/public-apis/public-apis")],
    ["ip", () => toolIP()],
    ["cep", () => toolCEP("01001000")],
    ["piada", () => toolPiada()],
    ["chuck", () => toolChuck()],
    ["citacao", () => toolCitacao()],
    ["dicen", () => toolDicEN("serendipity")],
    ["dicpt", () => toolDicPT("saudade")],
    ["lorem", () => toolLorem(1)],
    ["dog", () => toolDog()],
    ["short", () => toolShort("https://github.com/public-apis/public-apis")],
    ["uuid", () => { const v = uuidV4(); setOut("uuid-out", `<div class="big">${esc(v)}</div>`); if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v)) throw new Error("UUID inválido"); }],
    ["senha", () => { const s = gerarSenha(16); setOut("senha-out", `<div class="big">${esc(s)}</div>`); if (s.length !== 16) throw new Error("tamanho errado"); }],
  ];
  let ok = 0;
  for (const [nome, fn] of testes) {
    const card = document.getElementById("card-" + nome);
    try {
      await fn();
      ok++;
      if (card) { card.dataset.status = "ok"; const b = card.querySelector(".badge"); if (b) b.classList.add("ok"); }
      linhas.push(`  ✅ ${nome.padEnd(8)} ok`);
    } catch (err) {
      if (card) { card.dataset.status = "fail"; card.style.borderColor = "var(--danger)"; }
      linhas.push(`  ❌ ${nome.padEnd(8)} FALHOU: ${err.message}`);
    }
  }
  linhas.push(`RESULTADO: ${ok}/${testes.length} ferramentas OK`);
  report.innerHTML = linhas.map((l) => `<div>${esc(l)}</div>`).join("");
  document.title = `AUTOTESTE ${ok}/${testes.length} OK — Canivete Suíço`;
  return { ok, total: testes.length };
}

if (new URLSearchParams(location.search).has("autotest")) {
  runAutoTest();
}
