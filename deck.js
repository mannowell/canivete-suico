/* Deck de categorias — protótipo (modelo teste, 3 categorias).
   Regra do Manno: só APIs que funcionam dentro do cartão, grátis,
   sem chave e com CORS aberto. Nada de cartão só-documentação.
   Categorias e cartões sempre em ordem alfabética (A-Z). */
(function () {
"use strict";

const esc = (typeof window !== "undefined" && window.CaniveteUtils)
  ? window.CaniveteUtils.esc
  : (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const sortAZ = (arr, key) => [...arr].sort((a, b) => a[key].localeCompare(b[key], "en", { sensitivity: "base" }));

async function fetchJSON(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: "application/json" } });
    if (r.status === 429) throw new Error("Limite de pedidos atingido. Espera um pouco e tenta outra vez.");
    if (!r.ok) throw new Error("A fonte respondeu com erro (" + r.status + "). Tenta outra vez.");
    return await r.json();
  } finally { clearTimeout(t); }
}
const fmt = (n, d = 2) => Number(n).toLocaleString("pt-PT", { minimumFractionDigits: d, maximumFractionDigits: d });
const jobList = (jobs) => jobs.slice(0, 5).map((j) =>
  `<div class="def"><strong>${esc(j.title)}</strong><br><span class="dim">${esc(j.company)}${j.where ? " · " + esc(j.where) : ""}</span><br><a href="${esc(j.url)}" target="_blank" rel="noopener">ver vaga</a></div>`
).join("") || "Sem vagas agora.";

/* Cada cartão: ativar() devolve HTML já escapado com o resultado real. */
const CATEGORIES = sortAZ([
  {
    id: "weather", name: "Weather", ico: "🌦️", desc: "Clima — tempo agora e previsão",
    cards: sortAZ([
      { name: "IPMA", desc: "Instituto Português do Mar e da Atmosfera — previsão oficial de Castelo Branco.", btn: "Ver previsão",
        ativar: async () => {
          const d = await fetchJSON("https://api.ipma.pt/open-data/forecast/meteorology/cities/daily/1050200.json");
          const dias = (d.data || []).slice(0, 3).map((x) =>
            `<div class="def"><strong>${esc(x.forecastDate)}</strong> · ${fmt(x.tMin, 1)}°C a ${fmt(x.tMax, 1)}°C · chuva ${esc(x.precipitaProb)}%</div>`).join("");
          return `<div class="big">Castelo Branco — IPMA</div>${dias}<div class="dim">Fonte oficial: IPMA</div>`;
        } },
      { name: "MET Norway", desc: "Meteorologia da Noruega — tempo atual em Castelo Branco.", btn: "Ver tempo agora",
        ativar: async () => {
          const d = await fetchJSON("https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=39.8217&lon=-7.4957");
          const det = d.properties.timeseries[0].data.instant.details;
          return `<div class="big">Castelo Branco: ${fmt(det.air_temperature, 1)} °C</div>` +
            `<div class="dim">Humidade ${fmt(det.relative_humidity, 0)}% · vento ${fmt(det.wind_speed * 3.6, 1)} km/h · fonte MET Norway</div>`;
        } },
      { name: "wttr.in", desc: "Clima simples e rápido — Castelo Branco agora.", btn: "Ver tempo agora",
        ativar: async () => {
          const d = await fetchJSON("https://wttr.in/Castelo+Branco?format=j1");
          const c = d.current_condition[0];
          return `<div class="big">Castelo Branco: ${esc(c.temp_C)} °C</div>` +
            `<div class="dim">Sensação ${esc(c.FeelsLikeC)} °C · humidade ${esc(c.humidity)}% · vento ${esc(c.windspeedKmph)} km/h · fonte wttr.in</div>`;
        } },
    ], "name"),
  },
  {
    id: "currency-exchange", name: "Currency Exchange", ico: "💱", desc: "Câmbio — euro, real e dólar",
    cards: sortAZ([
      { name: "AwesomeAPI", desc: "Câmbio em português, quase ao vivo: euro e dólar para real.", btn: "Ver câmbio",
        ativar: async () => {
          const d = await fetchJSON("https://economia.awesomeapi.com.br/last/EUR-BRL,USD-BRL");
          return `<div class="big">1 € = R$ ${fmt(d.EURBRL.bid, 4)}</div>` +
            `<div class="big">1 US$ = R$ ${fmt(d.USDBRL.bid, 4)}</div>` +
            `<div class="dim">Atualizado: ${esc(d.EURBRL.create_date)} · fonte AwesomeAPI</div>`;
        } },
      { name: "ExchangeRate-API", desc: "Taxas do dia a partir do euro: real e dólar.", btn: "Ver taxas",
        ativar: async () => {
          const d = await fetchJSON("https://open.er-api.com/v6/latest/EUR");
          return `<div class="big">1 € = R$ ${fmt(d.rates.BRL, 4)}</div>` +
            `<div class="big">1 € = US$ ${fmt(d.rates.USD, 4)}</div>` +
            `<div class="dim">Atualizado: ${esc(d.time_last_update_utc)} · fonte ExchangeRate-API</div>`;
        } },
      { name: "Frankfurter", desc: "Taxa de referência oficial do Banco Central Europeu: euro para real.", btn: "Ver taxa oficial",
        ativar: async () => {
          const d = await fetchJSON("https://api.frankfurter.dev/v2/rate/eur/brl");
          return `<div class="big">1 € = R$ ${fmt(d.rate, 4)}</div>` +
            `<div class="big">100 € = R$ ${fmt(d.rate * 100)}</div>` +
            `<div class="dim">Data da taxa: ${esc(d.date)} · fonte Frankfurter (BCE)</div>`;
        } },
    ], "name"),
  },
  {
    id: "jobs", name: "Jobs", ico: "💼", desc: "Vagas — trabalho remoto e Europa",
    cards: sortAZ([
      { name: "Arbeitnow", desc: "Vagas na Europa, muitas remotas. Mostra as 5 mais recentes.", btn: "Ver vagas",
        ativar: async () => {
          const d = await fetchJSON("https://www.arbeitnow.com/api/job-board-api");
          return jobList((d.data || []).map((j) => ({ title: j.title, company: j.company_name, where: j.location, url: j.url })));
        } },
      { name: "Jobicy", desc: "Vagas remotas do mundo todo. Mostra 5 recentes.", btn: "Ver vagas",
        ativar: async () => {
          const d = await fetchJSON("https://jobicy.com/api/v2/remote-jobs?count=5");
          return jobList((d.jobs || []).map((j) => ({ title: j.jobTitle, company: j.companyName, where: j.jobGeo, url: j.url }))) +
            `<div class="dim">Fonte: Jobicy</div>`;
        } },
      { name: "RemoteOK", desc: "Vagas remotas, com salário quando a empresa mostra.", btn: "Ver vagas",
        ativar: async () => {
          const d = await fetchJSON("https://remoteok.com/api");
          const jobs = (Array.isArray(d) ? d.slice(1) : []).map((j) => ({
            title: j.position, company: j.company,
            where: j.location || "remoto", url: j.url,
          }));
          return jobList(jobs) + `<div class="dim">Fonte: <a href="https://remoteok.com" target="_blank" rel="noopener">Remote OK</a></div>`;
        } },
      { name: "Remotive", desc: "Vagas remotas selecionadas. Mostra 5 recentes.", btn: "Ver vagas",
        ativar: async () => {
          const d = await fetchJSON("https://remotive.com/api/remote-jobs?limit=5");
          return jobList((d.jobs || []).map((j) => ({ title: j.title, company: j.company_name, where: j.candidate_required_location, url: j.url })));
        } },
    ], "name"),
  },
], "name");

if (typeof module !== "undefined" && module.exports) { module.exports = { CATEGORIES, sortAZ }; return; }

/* ===== UI ===== */
const $ = (id) => document.getElementById(id);
const home = $("deck-home"), view = $("deck-view"), track = $("deck-track");
let atual = null, indice = 0;

$("cat-grid").innerHTML = CATEGORIES.map((c) => `
  <button class="cat-card" type="button" data-cat="${esc(c.id)}">
    <span class="ico">${c.ico}</span>
    <div class="cat-n">${c.cards.length} funções grátis</div>
    <h2>${esc(c.name)}</h2>
    <p>${esc(c.desc)}</p>
  </button>`).join("");

document.querySelectorAll("[data-cat]").forEach((b) =>
  b.addEventListener("click", () => abrir(CATEGORIES.find((c) => c.id === b.dataset.cat))));

function abrir(cat) {
  atual = cat; indice = 0;
  $("deck-title").textContent = cat.ico + " " + cat.name;
  track.innerHTML = cat.cards.map((card, i) => `
    <article class="deck-card" data-i="${i}">
      <div class="card-head">
        <span class="ico">${cat.ico}</span>
        <div class="card-title"><h2>${esc(card.name)}</h2><p>${esc(card.desc)}</p></div>
        <span class="badge ok">grátis</span>
      </div>
      <div class="card-body">
        <div class="row"><button class="btn" type="button" data-ativar="${i}">▶ ${esc(card.btn)}</button></div>
        <div class="out" id="deck-out-${i}" aria-live="polite"><span class="dim">Aperta o botão e o resultado aparece aqui mesmo.</span></div>
      </div>
      <div class="card-foot"><span class="api">${esc(cat.name)} · ${i + 1} de ${cat.cards.length}</span></div>
    </article>`).join("");
  $("deck-dots").innerHTML = cat.cards.map(() => "<span></span>").join("");
  track.querySelectorAll("[data-ativar]").forEach((b) =>
    b.addEventListener("click", () => ativar(cat.cards[Number(b.dataset.ativar)], Number(b.dataset.ativar), b)));
  home.hidden = true; view.hidden = false;
  track.scrollLeft = 0; syncDots();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function ativar(card, i, btn) {
  const out = $("deck-out-" + i);
  btn.disabled = true; out.innerHTML = '<span class="dim">A buscar…</span>';
  try { out.innerHTML = await card.ativar(); }
  catch (e) { out.innerHTML = `<span class="err">Não consegui buscar agora. ${esc(e.message || "")}</span>`; }
  finally { btn.disabled = false; }
}

function syncDots() {
  if (!atual) return;
  const cards = track.children;
  let melhor = 0, dist = Infinity;
  [...cards].forEach((el, i) => {
    const d = Math.abs(el.offsetLeft - track.scrollLeft - 4);
    if (d < dist) { dist = d; melhor = i; }
  });
  indice = melhor;
  [...$("deck-dots").children].forEach((d, i) => d.classList.toggle("on", i === indice));
  $("deck-count").textContent = (indice + 1) + " / " + atual.cards.length;
}
let ticking = false;
track.addEventListener("scroll", () => {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => { syncDots(); ticking = false; });
}, { passive: true });

const irPara = (i) => {
  const el = track.children[Math.max(0, Math.min(i, atual.cards.length - 1))];
  if (el) track.scrollTo({ left: el.offsetLeft - 4, behavior: "smooth" });
};
$("deck-prev").addEventListener("click", () => irPara(indice - 1));
$("deck-next").addEventListener("click", () => irPara(indice + 1));
track.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") irPara(indice + 1);
  if (e.key === "ArrowLeft") irPara(indice - 1);
});
$("deck-back").addEventListener("click", () => {
  view.hidden = true; home.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
});
})();
