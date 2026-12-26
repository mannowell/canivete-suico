/* Deck de categorias — lote 1: Animals, Anime, Art & Design (Anti-Malware sem cartões honestos) + modelo teste.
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
    id: "animals", name: "Animals", ico: "🐾", desc: "Animais — factos e fotos",
    cards: sortAZ([
      { name: "Cat Facts", desc: "Um facto curioso sobre gatos, em inglês.", btn: "Ver facto",
        ativar: async () => { const d = await fetchJSON("https://catfact.ninja/fact");
          return `<div class="big">🐱</div><div class="def">${esc(d.fact)}</div><div class="dim">Fonte: Cat Facts</div>`; } },
      { name: "Dog Facts", desc: "Um facto curioso sobre cães, em inglês.", btn: "Ver facto",
        ativar: async () => { const d = await fetchJSON("https://dog-api.kinduff.com/api/facts");
          return `<div class="big">🐶</div><div class="def">${esc((d.facts || [])[0] || "")}</div><div class="dim">Fonte: Dog Facts</div>`; } },
      { name: "Dogs", desc: "Foto aleatória de cão, por raça.", btn: "Ver foto",
        ativar: async () => { const d = await fetchJSON("https://dog.ceo/api/breeds/image/random");
          return `<img class="deck-img" src="${esc(d.message)}" alt="Cão"><div class="dim">Fonte: Dog CEO</div>`; } },
      { name: "HTTP Cat", desc: "Um gato para cada código de estado da web.", btn: "Ver gato",
        ativar: async () => { const codes = [200,201,301,400,401,403,404,418,500,503];
          const c = codes[Math.floor(Math.random() * codes.length)];
          return `<img class="deck-img" src="https://http.cat/${c}.jpg" alt="Gato HTTP ${c}"><div class="dim">Código ${c} · fonte HTTP Cat</div>`; } },
      { name: "PlaceBear", desc: "Foto de urso para usar como imagem de exemplo.", btn: "Ver urso",
        ativar: async () => `<img class="deck-img" src="https://placebear.com/400/300?r=${Date.now()}" alt="Urso"><div class="dim">Fonte: PlaceBear</div>` },
      { name: "RandomDog", desc: "Foto ou vídeo aleatório de cão.", btn: "Ver cão",
        ativar: async () => { const d = await fetchJSON("https://random.dog/woof.json");
          const media = /\.(mp4|webm)$/i.test(d.url)
            ? `<video class="deck-img" src="${esc(d.url)}" autoplay loop muted playsinline></video>`
            : `<img class="deck-img" src="${esc(d.url)}" alt="Cão">`;
          return `${media}<div class="dim">Fonte: RandomDog</div>`; } },
    ], "name"),
  },
  {
    id: "anime", name: "Anime", ico: "🌸", desc: "Anime — filmes, frases e episódios",
    cards: sortAZ([
      { name: "FillerLists", desc: "Naruto: quantos episódios são filler e quais saltar.", btn: "Ver Naruto",
        ativar: async () => { const d = await fetchJSON("https://fillerlists.com/data/naruto.json");
          return `<div class="big">Naruto: ${esc(d.counts.filler)} filler em ${esc(d.episodeCount)} episódios (${fmt(d.fillerPct, 1)}%)</div>` +
            `<div class="def">Saltar: ${esc(d.fillerEpisodes)}</div><div class="dim">Fonte: FillerLists (CC BY-SA 4.0)</div>`; } },
      { name: "Studio Ghibli", desc: "Um filme do Studio Ghibli, com ano e nota.", btn: "Ver filme",
        ativar: async () => { const d = await fetchJSON("https://ghibliapi.vercel.app/films");
          const f = d[Math.floor(Math.random() * d.length)];
          return `<div class="big">${esc(f.title)} (${esc(f.release_date)})</div>` +
            `<div class="def">${esc(f.description)}</div><div class="dim">Nota ${esc(f.rt_score)}/100 · fonte Studio Ghibli API</div>`; } },
    ], "name"),
  },
  {
    id: "art-design", name: "Art & Design", ico: "🎨", desc: "Arte e design — cores, emojis e ícones",
    cards: sortAZ([
      { name: "EmojiHub", desc: "Um emoji aleatório, com nome e grupo.", btn: "Ver emoji",
        ativar: async () => { const d = await fetchJSON("https://emojihub.yurace.pro/api/random");
          const glyph = (d.htmlCode || []).map((h) => {
            const m = /&#(\d+);/.exec(h); return m ? String.fromCodePoint(Number(m[1])) : "";
          }).join("");
          return `<div class="big" style="font-size:64px">${esc(glyph)}</div><div class="dim">${esc(d.name)} · ${esc(d.group)} · fonte EmojiHub</div>`; } },
      { name: "Iconify", desc: "Ícones grátis de centenas de conjuntos — procura «cat».", btn: "Ver ícones",
        ativar: async () => { const d = await fetchJSON("https://api.iconify.design/search?query=cat&limit=6");
          const imgs = (d.icons || []).map((i) =>
            `<img class="deck-icon" src="https://api.iconify.design/${esc(i)}.svg" alt="${esc(i)}" title="${esc(i)}">`).join("");
          return `<div class="deck-icons">${imgs}</div><div class="dim">${esc((d.icons || []).join(" · "))} · fonte Iconify</div>`; } },
      { name: "The Color API", desc: "Identifica uma cor: nome, RGB e HSL.", btn: "Ver cor",
        ativar: async () => { const hex = Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0").toUpperCase();
          const d = await fetchJSON("https://www.thecolorapi.com/id?hex=" + hex);
          return `<div class="deck-swatch" style="background:#${hex}"></div>` +
            `<div class="big">#${hex} — ${esc(d.name.value)}</div>` +
            `<div class="dim">${esc(d.rgb.value)} · ${esc(d.hsl.value)} · fonte The Color API</div>`; } },
    ], "name"),
  },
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


/* Gesto Tinder — funções puras testáveis */
const SWIPE_THRESHOLD = 90;
function swipeDecision(dx, threshold = SWIPE_THRESHOLD) {
  if (dx <= -threshold) return "next";   // arrastar p/ esquerda: seguinte
  if (dx >= threshold) return "prev";    // arrastar p/ direita: voltar atrás
  return "stay";
}
function dragTransform(dx, dy) {
  const rot = Math.max(-16, Math.min(16, dx / 14));
  return `translate(${dx}px, ${dy * 0.35}px) rotate(${rot}deg)`;
}
function isInteractiveTarget(el) {
  return !!(el && el.closest && el.closest("button, a, input, select, textarea, label"));
}

if (typeof module !== "undefined" && module.exports) { module.exports = { CATEGORIES, sortAZ, swipeDecision, dragTransform, SWIPE_THRESHOLD }; return; }

/* ===== UI — pilha Tinder ===== */
const $ = (id) => document.getElementById(id);
const home = $("deck-home"), view = $("deck-view"), stack = $("deck-stack");
const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let atual = null, indice = 0, animando = false;
const resultados = new Map(); // "catId:i" -> HTML, p/ voltar atrás sem perder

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
  home.hidden = true; view.hidden = false;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cardHTML(card, i, cls, top) {
  const guardado = resultados.get(atual.id + ":" + i);
  return `
    <article class="deck-card ${cls}" data-i="${i}" ${top ? "" : 'aria-hidden="true"'}>
      ${top ? '<span class="swipe-tag next">seguinte</span><span class="swipe-tag prev">anterior</span>' : ""}
      <div class="card-head">
        <span class="ico">${atual.ico}</span>
        <div class="card-title"><h2>${esc(card.name)}</h2><p>${esc(card.desc)}</p></div>
        <span class="badge ok">grátis</span>
      </div>
      <div class="card-body">
        <div class="row"><button class="btn" type="button" data-ativar="${i}" ${top ? "" : "tabindex=\"-1\""}>▶ ${esc(card.btn)}</button></div>
        <div class="out" id="deck-out-${i}" aria-live="polite">${guardado || '<span class="dim">Aperta o botão e o resultado aparece aqui mesmo. Arrasta o cartão para o lado para ver o próximo.</span>'}</div>
      </div>
      <div class="card-foot"><span class="api">${esc(atual.name)} · ${i + 1} de ${atual.cards.length}</span></div>
    </article>`;
}

function render() {
  if (!atual) return;
  const n = atual.cards.length;
  let html = "";
  // atrás primeiro (z-order natural): +2, +1, topo
  for (let k = Math.min(indice + 2, n - 1); k > indice; k--) {
    html += cardHTML(atual.cards[k], k, "behind-" + (k - indice), false);
  }
  if (indice < n) {
    html += cardHTML(atual.cards[indice], indice, "top", true);
  } else {
    html += `
    <article class="deck-card top deck-end" data-i="${n}">
      <span class="swipe-tag prev">anterior</span>
      <div class="big-ico">🃏</div>
      <h2>Fim da categoria</h2>
      <p>Viste as ${n} funções de ${esc(atual.name)}. Arrasta para a direita ou usa «anterior» para voltar atrás.</p>
      <button class="btn" type="button" id="deck-restart">↺ Começar de novo</button>
    </article>`;
  }
  stack.innerHTML = html;
  $("deck-dots").innerHTML = atual.cards.map((_, i) =>
    `<span class="${i === indice ? "on" : ""}"></span>`).join("");
  $("deck-count").textContent = Math.min(indice + 1, n) + " / " + n;
  $("deck-prev").disabled = indice <= 0;
  $("deck-next").disabled = indice >= n;
  const top = stack.querySelector(".deck-card.top");
  if (top) ligarArrasto(top);
  const btn = stack.querySelector(".deck-card.top [data-ativar]"); // topo, nunca o cartão de trás
  if (btn) btn.addEventListener("click", () =>
    ativar(atual.cards[Number(btn.dataset.ativar)], Number(btn.dataset.ativar), btn));
  const restart = $("deck-restart");
  if (restart) restart.addEventListener("click", () => { indice = 0; render(); });
}

async function ativar(card, i, btn) {
  const out = $("deck-out-" + i);
  btn.disabled = true; out.innerHTML = '<span class="dim">A buscar…</span>';
  try { out.innerHTML = await card.ativar(); }
  catch (e) { out.innerHTML = `<span class="err">Não consegui buscar agora. ${esc(e.message || "")}</span>`; }
  finally { btn.disabled = false; resultados.set(atual.id + ":" + i, out.innerHTML); }
}

/* Voa para o lado e troca de cartão */
function voar(dir) {
  if (animando || !atual) return;
  const n = atual.cards.length;
  const destino = dir === "next" ? indice + 1 : indice - 1;
  if (destino < 0 || destino > n) return;
  const top = stack.querySelector(".deck-card.top");
  if (!top || reducedMotion) { indice = destino; render(); return; }
  animando = true;
  const x = (dir === "next" ? -1 : 1) * (window.innerWidth + 120);
  top.classList.add("flying");
  top.style.transform = `translate(${x}px, 40px) rotate(${(dir === "next" ? -1 : 1) * 22}deg)`;
  top.style.opacity = "0";
  setTimeout(() => { indice = destino; animando = false; render(); }, 380);
}

function ligarArrasto(card) {
  let startX = 0, startY = 0, dx = 0, dy = 0, dragging = false, viaTouch = false;
  const tagNext = card.querySelector(".swipe-tag.next");
  const tagPrev = card.querySelector(".swipe-tag.prev");
  const comecar = (x, y, target) => {
    if (animando || isInteractiveTarget(target)) return false;
    dragging = true; startX = x; startY = y; dx = 0; dy = 0;
    card.classList.remove("snapback");
    return true;
  };
  const mover = (x, y) => {
    if (!dragging) return;
    dx = x - startX; dy = y - startY;
    card.style.transform = dragTransform(dx, dy);
    if (tagNext) tagNext.style.opacity = dx < 0 ? Math.min(1, -dx / SWIPE_THRESHOLD) : 0;
    if (tagPrev) tagPrev.style.opacity = dx > 0 ? Math.min(1, dx / SWIPE_THRESHOLD) : 0;
  };
  const soltar = () => {
    if (!dragging) return;
    dragging = false;
    const decisao = swipeDecision(dx);
    const n = atual.cards.length;
    if (decisao === "next" && indice < n) { voar("next"); return; }
    if (decisao === "prev" && indice > 0) { voar("prev"); return; }
    card.classList.add("snapback");
    card.style.transform = "";
    if (tagNext) tagNext.style.opacity = 0;
    if (tagPrev) tagPrev.style.opacity = 0;
  };
  // Pointer Events (mouse + toque moderno)
  card.addEventListener("pointerdown", (e) => {
    if (viaTouch) return;
    if (comecar(e.clientX, e.clientY, e.target)) {
      try { card.setPointerCapture(e.pointerId); } catch (_) {}
    }
  });
  card.addEventListener("pointermove", (e) => { if (!viaTouch) mover(e.clientX, e.clientY); });
  card.addEventListener("pointerup", () => { if (!viaTouch) soltar(); });
  card.addEventListener("pointercancel", () => { if (!viaTouch) soltar(); });
  // Touch Events: reserva para Safari/iOS onde pointercancel rouba o gesto.
  // Se o toque começar, ele manda e os pointer events são ignorados.
  card.addEventListener("touchstart", (e) => {
    const t = e.changedTouches[0];
    if (t && comecar(t.clientX, t.clientY, e.target)) viaTouch = true;
  }, { passive: true });
  card.addEventListener("touchmove", (e) => {
    if (!viaTouch || !dragging) return;
    const t = e.changedTouches[0];
    if (!t) return;
    mover(t.clientX, t.clientY);
    if (Math.abs(dx) > Math.abs(dy) && e.cancelable) e.preventDefault(); // horizontal é nosso; vertical rola a página
  }, { passive: false });
  const fimTouch = () => { if (viaTouch) { soltar(); viaTouch = false; } };
  card.addEventListener("touchend", fimTouch);
  card.addEventListener("touchcancel", fimTouch);
}

$("deck-prev").addEventListener("click", () => voar("prev"));
$("deck-next").addEventListener("click", () => voar("next"));
stack.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") voar("next");
  if (e.key === "ArrowLeft") voar("prev");
});
$("deck-back").addEventListener("click", () => {
  view.hidden = true; home.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
});
})();
