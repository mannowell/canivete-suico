/* ===== Canivete Suíço — app.js ===== */
"use strict";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- helpers ---------- */
async function fetchJSON(url, opts = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), opts.timeout || 15000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, ...opts });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.json();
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

async function toolClima(cidade) {
  cidade = (cidade || "Lisboa").trim();
  const geo = await fetchJSON("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(cidade) + "&count=1&language=pt&format=json");
  if (!geo.results || !geo.results.length) throw new Error("Cidade não encontrada: " + cidade);
  const { latitude, longitude, name, country, admin1 } = geo.results[0];
  const w = await fetchJSON(
    "https://api.open-meteo.com/v1/forecast?latitude=" + latitude + "&longitude=" + longitude +
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto"
  );
  const c = w.current;
  const [desc, emoji] = WMO[c.weather_code] || ["—", "🌡️"];
  const local = name + (admin1 ? ", " + admin1 : "") + (country ? ", " + country : "");
  return setOut("clima-out",
    `<div class="big">${emoji} ${esc(desc)}</div>` +
    `<div class="dim">${esc(local)} · atualizado ${esc((w.current.time || "").replace("T", " "))}</div><br>` +
    `<table>` +
    `<tr><td class="k">Temperatura</td><td class="v">${esc(c.temperature_2m)} °C</td></tr>` +
    `<tr><td class="k">Sensação</td><td class="v">${esc(c.apparent_temperature)} °C</td></tr>` +
    `<tr><td class="k">Umidade</td><td class="v">${esc(c.relative_humidity_2m)} %</td></tr>` +
    `<tr><td class="k">Vento</td><td class="v">${esc(c.wind_speed_10m)} km/h</td></tr>` +
    `</table>`
  );
}
$("clima-btn").addEventListener("click", async () => {
  const btn = $("clima-btn"); setBusy(btn, true);
  try { await toolClima($("clima-cidade").value); }
  catch (err) { setOut("clima-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
  finally { setBusy(btn, false); }
});
$("clima-cidade").addEventListener("keydown", (e) => { if (e.key === "Enter") $("clima-btn").click(); });

/* ============================================================
   2. CÂMBIO — ExchangeRate-API (open.er-api.com), fallback Frankfurter
   ============================================================ */
const MOEDAS = { BRL: "Real brasileiro", EUR: "Euro", GBP: "Libra", JPY: "Iene", CAD: "Dólar canadense", CHF: "Franco suíço" };

async function toolCambio() {
  let data;
  try {
    data = await fetchJSON("https://open.er-api.com/v6/latest/USD");
    if (!data || data.result !== "success") throw new Error("resposta inválida");
  } catch (e) {
    const f = await fetchJSON("https://api.frankfurter.app/latest?from=USD&to=" + Object.keys(MOEDAS).join(","));
    data = { rates: f.rates, date: f.date, provider: "Frankfurter" };
  }
  const rows = Object.entries(MOEDAS)
    .filter(([code]) => data.rates[code])
    .map(([code, nome]) => `<tr><td class="k">${esc(nome)} (${esc(code)})</td><td class="v">${esc(Number(data.rates[code]).toFixed(4))}</td></tr>`)
    .join("");
  return setOut("cambio-out",
    `<div class="big">1 USD =</div><table>${rows}</table>` +
    `<div class="dim" style="margin-top:8px">Base: Dólar americano · ${esc(data.date || "")} · ${esc(data.provider || "ExchangeRate-API")}</div>`
  );
}
$("cambio-btn").addEventListener("click", async () => {
  const btn = $("cambio-btn"); setBusy(btn, true, "Carregando…");
  try { await toolCambio(); }
  catch (err) { setOut("cambio-out", `<span class="err">⚠️ ${esc(err.message)}</span>`); }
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
  cep = (cep || "").replace(/\D/g, "");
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
  let u;
  try { u = new URL(url); } catch { throw new Error("URL inválida — inclua https://"); }
  if (!/^https?:$/.test(u.protocol)) throw new Error("Só aceito http/https");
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
function uuidV4() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
$("uuid-btn").addEventListener("click", () => {
  setOut("uuid-out", `<div class="big">${esc(uuidV4())}</div>`);
});

const SENHA_CHARS = {
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  lower: "abcdefghijkmnopqrstuvwxyz",
  num: "23456789",
  sym: "!@#$%^&*()-_=+[]{};:,.?",
};
function gerarSenha(tam) {
  const rnd = (n) => Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 * n);
  const all = Object.values(SENHA_CHARS).join("");
  const chars = [SENHA_CHARS.upper, SENHA_CHARS.lower, SENHA_CHARS.num, SENHA_CHARS.sym].map((s) => s[rnd(s.length)]);
  for (let i = chars.length; i < tam; i++) chars.push(all[rnd(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) { const j = rnd(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return chars.join("");
}
$("senha-btn").addEventListener("click", () => {
  const tam = parseInt($("senha-tam").value, 10) || 16;
  setOut("senha-out", `<div class="big">${esc(gerarSenha(tam))}</div><div class="dim">${tam} caracteres · letras, números e símbolos</div>`);
});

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
    ["clima", () => toolClima("Lisboa")],
    ["cambio", () => toolCambio()],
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
