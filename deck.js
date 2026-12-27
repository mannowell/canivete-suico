/* Deck de categorias — lotes 1-12 da public-apis (Authentication, Anti-Malware, Cloud Storage, CI, Open Source, Patent, Text Analysis, Tracking e URL Shorteners sem cartões honestos; WhiteBIT sem CORS)
   Removidos a pedido do Manno 26/12: Cat/Dog Facts, PlaceBear, Quran Cloud, Iconify, Blockchain e Business. + modelo teste.
   Anime e cartões de cores removidos a pedido do Manno (26/12/2026).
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
async function fetchJSONPost(url, body) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(url, { method: "POST", signal: ctl.signal, headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(body) });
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
    id: "animals", name: "Animals", ico: "🐾", desc: "Animais — fotos de cães e gatos",
    cards: sortAZ([
      { name: "Dogs", desc: "Foto aleatória de cão, por raça.", btn: "Ver foto",
        ativar: async () => { const d = await fetchJSON("https://dog.ceo/api/breeds/image/random");
          return `<img class="deck-img" src="${esc(d.message)}" alt="Cão"><div class="dim">Fonte: Dog CEO</div>`; } },
      { name: "HTTP Cat", desc: "Um gato para cada código de estado da web.", btn: "Ver gato",
        ativar: async () => { const codes = [200,201,301,400,401,403,404,418,500,503];
          const c = codes[Math.floor(Math.random() * codes.length)];
          return `<img class="deck-img" src="https://http.cat/${c}.jpg" alt="Gato HTTP ${c}"><div class="dim">Código ${c} · fonte HTTP Cat</div>`; } },
      { name: "RandomDog", desc: "Foto ou vídeo aleatório de cão.", btn: "Ver cão",
        ativar: async () => { const d = await fetchJSON("https://random.dog/woof.json");
          const media = /\.(mp4|webm)$/i.test(d.url)
            ? `<video class="deck-img" src="${esc(d.url)}" autoplay loop muted playsinline></video>`
            : `<img class="deck-img" src="${esc(d.url)}" alt="Cão">`;
          return `${media}<div class="dim">Fonte: RandomDog</div>`; } },
    ], "name"),
  },
  {
    id: "art-design", name: "Art & Design", ico: "🎨", desc: "Arte e design — emojis",
    cards: sortAZ([
      { name: "EmojiHub", desc: "Um emoji aleatório, com nome e grupo.", btn: "Ver emoji",
        ativar: async () => { const d = await fetchJSON("https://emojihub.yurace.pro/api/random");
          const glyph = (d.htmlCode || []).map((h) => {
            const m = /&#(\d+);/.exec(h); return m ? String.fromCodePoint(Number(m[1])) : "";
          }).join("");
          return `<div class="big" style="font-size:64px">${esc(glyph)}</div><div class="dim">${esc(d.name)} · ${esc(d.group)} · fonte EmojiHub</div>`; } },
    ], "name"),
  },
  {
    id: "books", name: "Books", ico: "📚", desc: "Livros — Bíblia e poesia",
    cards: sortAZ([
      { name: "Bible-api", desc: "Um versículo da Bíblia, em inglês.", btn: "Ver versículo",
        ativar: async () => { const d = await fetchJSON("https://bible-api.com/john%203:16");
          return `<div class="big">${esc(d.reference)}</div><div class="def">${esc(d.text)}</div><div class="dim">Fonte: Bible-api</div>`; } },
      { name: "PoetryDB", desc: "Um poema clássico aleatório, em inglês.", btn: "Ver poema",
        ativar: async () => { const d = await fetchJSON("https://poetrydb.org/random"); const p=d[0];
          return `<div class="big">${esc(p.title)}</div><div class="def">${esc((p.lines||[]).filter(Boolean).slice(0,6).join(" / "))}</div><div class="dim">${esc(p.author)} · fonte PoetryDB</div>`; } },
    ], "name"),
  },
  {
    id: "calendar", name: "Calendar", ico: "📅", desc: "Calendário — feriados de Portugal e contagens",
    cards: sortAZ([
      { name: "caldays", desc: "Feriados de Portugal, em português.", btn: "Ver feriados PT",
        ativar: async () => { const d = await fetchJSON("https://caldays.com/api/holidays/pt");
          const hoje = new Date().toISOString().slice(0, 10);
          const prox = (d.holidays || []).filter((h) => h.date >= hoje);
          const lista = (prox.length ? prox : (d.holidays || []).slice(-3));
          return `<div class="big">Portugal — ${esc(d.count)} feriados em ${esc(d.year)}</div>` +
            lista.slice(0, 5).map((h) => `<div class="def"><strong>${esc(h.date)}</strong> · ${esc(h.name)}</div>`).join("") +
            `<div class="dim">${prox.length ? "Próximos" : "Últimos do ano"} · fonte caldays (CC BY 4.0)</div>`; } },
      { name: "CountdownsHQ", desc: "Próximas datas e feriados do mundo, por ordem.", btn: "Ver próximas datas",
        ativar: async () => { const d = await fetchJSON("https://countdownshq.com/api/v1/holidays?limit=5");
          return (d.data?.holidays || []).map((h) => `<div class="def"><strong>${esc(h.date?.local || h.span?.start || "")}</strong> · ${esc(h.name)}</div>`).join("") +
            `<div class="dim">Fonte: CountdownsHQ</div>`; } },
      { name: "HolidayExplore", desc: "Feriados e fechos bancários de Portugal no próximo ano.", btn: "Ver feriados PT",
        ativar: async () => { const ano = new Date().getFullYear() + (new Date().getMonth() >= 10 ? 1 : 0);
          const d = await fetchJSON(`https://holidayexplore.com/api/v1/holidays?country=PT&year=${ano}`);
          return `<div class="big">Portugal ${ano} — ${esc(d.total_holidays)} datas</div>` +
            (d.holidays || []).slice(0, 5).map((h) => `<div class="def"><strong>${esc(h.date)}</strong> · ${esc(h.name)}</div>`).join("") +
            `<div class="dim">Fonte: <a href="https://holidayexplore.com/" target="_blank" rel="noopener">HolidayExplore</a> (CC BY 4.0)</div>`; } },
      { name: "PublicHolidaysEU", desc: "Feriados nacionais de Portugal, de fontes oficiais europeias.", btn: "Ver feriados PT",
        ativar: async () => { const ano = Math.min(2028, new Date().getFullYear() + (new Date().getMonth() >= 10 ? 1 : 0));
          const d = await fetchJSON(`https://www.publicholidayseu.com/api/holidays?country=PT&year=${ano}`);
          return `<div class="big">Portugal ${ano} — ${esc(d.length)} feriados nacionais</div>` +
            d.slice(0, 5).map((h) => `<div class="def"><strong>${esc(h.date)}</strong> · ${esc(h.name_local || h.name)}</div>`).join("") +
            `<div class="dim">Fonte: PublicHolidaysEU (CC BY 4.0)</div>`; } },
    ], "name"),
  },
  {
    id: "cryptocurrency", name: "Cryptocurrency", ico: "₿", desc: "Cripto — preços e redes, só informação",
    cards: sortAZ([
      { name: "Coinpaprika", desc: "Preço do Bitcoin agora, em dólares. Só informação, sem conselho.", btn: "Ver preço BTC",
        ativar: async () => { const d = await fetchJSON("https://api.coinpaprika.com/v1/tickers/btc-bitcoin"); const q = d.quotes.USD;
          return `<div class="big">Bitcoin: US$ ${fmt(q.price)}</div>` +
            `<div class="def">24h: ${fmt(q.percent_change_24h)}% · 7 dias: ${fmt(q.percent_change_7d)}%</div>` +
            `<div class="dim">Atualizado: ${esc(d.last_updated)} · fonte Coinpaprika</div>`; } },
      { name: "DefiLlama", desc: "Redes cripto com mais valor bloqueado (TVL). Só informação.", btn: "Ver maiores redes",
        ativar: async () => { const d = await fetchJSON("https://api.llama.fi/v2/chains");
          const top = [...d].sort((a, b) => (b.tvl || 0) - (a.tvl || 0)).slice(0, 5);
          return top.map((c) => `<div class="def"><strong>${esc(c.name)}</strong>: US$ ${fmt((c.tvl || 0) / 1e9, 1)} mil milhões</div>`).join("") +
            `<div class="dim">Fonte: DefiLlama</div>`; } },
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
      { name: "Currency-api", desc: "Euro para real, dólar, zloty e centenas de códigos.", btn: "Ver câmbio",
        ativar: async () => { const d = await fetchJSON("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.min.json"); const e=d.eur||{};
          return `<div class="big">1 € = R$ ${fmt(e.brl,4)}</div><div class="def">1 € = US$ ${fmt(e.usd,4)} · 1 € = ${fmt(e.pln,4)} zł</div><div class="dim">Data: ${esc(d.date)} · fonte Currency-api</div>`; } },
      { name: "National Bank of Poland", desc: "Taxa oficial euro/zloty do banco central polaco.", btn: "Ver EUR/PLN",
        ativar: async () => { const d = await fetchJSON("https://api.nbp.pl/api/exchangerates/rates/a/eur/?format=json"); const r=(d.rates||[])[0]||{};
          return `<div class="big">1 € = ${fmt(r.mid,4)} zł</div><div class="def">100 € = ${fmt(r.mid*100)} zł</div><div class="dim">Tabela ${esc(r.no)} · ${esc(r.effectiveDate)} · fonte NBP</div>`; } },
    ], "name"),
  },
{
    id: "data-validation", name: "Data Validation", ico: "✅", desc: "Validação — VAT europeu e IBAN",
    cards: sortAZ([
      { name: "CheckVAT", desc: "Confirma um número VAT europeu no VIES (exemplo: Google Irlanda).", btn: "Validar VAT",
        ativar: async () => { const d = await fetchJSON("https://checkvatnumber.co.uk/api/v1/check/IE6388047V");
          return `<div class="big">${d.valid ? "✅ VAT válido" : "❌ VAT inválido"}</div><div class="def">${esc(d.name||"")}<br>${esc(d.address||"")}</div><div class="dim">${esc(d.vatNumber)} · ${esc(d.countryName)} · fonte CheckVAT/VIES</div>`; } },
      { name: "EU B2B Compliance", desc: "Valida um IBAN português de exemplo e mostra formato/SEPA.", btn: "Validar IBAN",
        ativar: async () => { const d = await fetchJSONPost("https://compliance.bltech.tech/v1/validate/iban", { iban: "PT50000201231234567890154" });
          return `<div class="big">${d.valid ? "✅ IBAN válido" : "❌ IBAN inválido"}</div><div class="def">${esc(d.formatted||"")}</div><div class="dim">País ${esc(d.country_code)} · SEPA ${d.sepa_member ? "sim" : "não"} · fonte EU B2B Compliance</div>`; } },
    ], "name"),
  },
  {
    id: "development", name: "Development", ico: "🧑‍💻", desc: "Desenvolvimento — ferramentas e testes",
    cards: sortAZ([
      { name: "Adivinha pelo nome", desc: "Idade, género e país estimados para o nome «Michael».", btn: "Adivinhar",
        ativar: async () => { const [a,g,n] = await Promise.all([
            fetchJSON("https://api.agify.io?name=michael"),
            fetchJSON("https://api.genderize.io?name=michael"),
            fetchJSON("https://api.nationalize.io?name=michael")]);
          const pais = (n.country||[])[0]||{};
          return `<div class="big">Michael: ~${esc(a.age)} anos</div><div class="def">Género estimado: ${esc(g.gender)} (${fmt((g.probability||0)*100,0)}%) · país mais provável: ${esc(pais.country_id||"")} (${fmt((pais.probability||0)*100,0)}%)</div><div class="dim">Estimativa estatística · fontes Agify/Genderize/Nationalize</div>`; } },
{ name: "DuckDuckGo", desc: "Resumo instantâneo sobre o DuckDuckGo, em inglês.", btn: "Ver resumo",
        ativar: async () => { const d = await fetchJSON("https://api.duckduckgo.com/?q=DuckDuckGo&format=json&no_html=1");
          const txt = d.AbstractText || d.Answer || (d.RelatedTopics||[])[0]?.Text || "Sem resumo agora.";
          return `<div class="big">${esc(d.Heading||"DuckDuckGo")}</div><div class="def">${esc(txt.slice(0,300))}</div><div class="dim">Fonte: DuckDuckGo / ${esc(d.AbstractSource||"Wikipedia")}</div>`; } },
      { name: "GithubTrends", desc: "Repositórios que estiveram em alta no GitHub, com estrelas.", btn: "Ver repositórios",
        ativar: async () => { const d = await fetchJSON("https://githubtrends.app/api/v1/repos.json");
          const top=[...(Array.isArray(d)?d:[])].sort((a,b)=>(b.stars||0)-(a.stars||0)).slice(0,5);
          return top.map(x=>`<div class="def"><strong>${esc(x.slug)}</strong> · ⭐ ${esc(x.stars)} · ${esc(x.language||"")}</div>`).join("")+`<div class="dim">Fonte: GithubTrends</div>`; } },
      { name: "Some Systems Operational", desc: "Estado ao vivo de 253 serviços da internet.", btn: "Ver estado",
        ativar: async () => { const d = await fetchJSON("https://somesystemsoperational.com/api/v2/summary.json"); const c=d.counts||{};
          const maus=(d.components||[]).filter(x=>x.status!=="operational").slice(0,4);
          return `<div class="big">${esc(c.operational)}/${esc(c.total)} operacionais</div>`+
            maus.map(x=>`<div class="def"><strong>${esc(x.name)}</strong>: ${esc(x.status)}</div>`).join("")+
            `<div class="dim">Atualizado: ${esc(d.page?.updated_at||"")} · fonte Some Systems Operational</div>`; } },
      { name: "EndOfLife.date", desc: "Versões do Python e datas de fim de suporte.", btn: "Ver Python",
        ativar: async () => { const d = await fetchJSON("https://endoflife.date/api/python.json");
          return d.slice(0,4).map(x=>`<div class="def"><strong>Python ${esc(x.cycle)}</strong> (${esc(x.latest)}) · suporte até ${esc(x.eol)}</div>`).join("")+`<div class="dim">Fonte: EndOfLife.date</div>`; } },
      { name: "FreeQrly", desc: "Código QR gerado na hora para o site do Canivete.", btn: "Gerar QR",
        ativar: async () => `<img class="deck-img" src="https://freeqrly.com/api/qr?data=https%3A%2F%2Fcanivete-suico-rho.vercel.app&amp;size=512&amp;margin=4&amp;color=000000&amp;bgcolor=ffffff&amp;ecc=M" alt="QR do Canivete"><div class="dim">Fonte: FreeQrly</div>` },
      { name: "Httpbin", desc: "O que um servidor vê do teu pedido: IP e navegador.", btn: "Ver o meu pedido",
        ativar: async () => { const d = await fetchJSON("https://httpbin.org/get");
          return `<div class="big">IP visto: ${esc(d.origin)}</div><div class="def">${esc(d.headers?.["User-Agent"]||"")}</div><div class="dim">Fonte: Httpbin</div>`; } },
      { name: "jsDelivr", desc: "Versão mais recente do pacote jquery no npm.", btn: "Ver versão",
        ativar: async () => { const d = await fetchJSON("https://data.jsdelivr.com/v1/packages/npm/jquery");
          return `<div class="big">jquery ${esc(d.tags?.latest||"")}</div><div class="dim">Fonte: jsDelivr</div>`; } },
      { name: "Kroki", desc: "Diagrama gerado a partir de texto (Graphviz).", btn: "Gerar diagrama",
        ativar: async () => `<img class="deck-img" src="https://kroki.io/graphviz/svg/eNpLyUwvSizIUHBXqPZIzcnJ17ULzy_KSanlAgB1EAjQ" alt="Diagrama Hello World"><div class="dim">Fonte: Kroki</div>` },
      { name: "MacVendorCheck", desc: "Fabricante por trás de um endereço MAC de exemplo.", btn: "Ver fabricante",
        ativar: async () => { const d = await fetchJSON("https://macvendorcheck.com/api/mac/286FB9");
          return `<div class="big">${esc(d.vendor)}</div><div class="def">MAC ${esc(d.mac)} · país ${esc(d.country)}</div><div class="dim">${esc(d.attribution||"Fonte: MacVendorCheck")}</div>`; } },
      { name: "NetworkCalc", desc: "Registos DNS de example.com.", btn: "Ver DNS",
        ativar: async () => { const d = await fetchJSON("https://networkcalc.com/api/dns/lookup/example.com"); const r=d.records||{};
          return `<div class="big">${esc(d.hostname)}</div><div class="def">A: ${esc((r.A||[]).map(x=>x.address).join(", "))}<br>NS: ${esc((r.NS||[]).map(x=>x.nameserver).join(", "))}</div><div class="dim">Fonte: NetworkCalc</div>`; } },
      { name: "QuickChart", desc: "Gráfico de barras gerado a partir de valores.", btn: "Gerar gráfico",
        ativar: async () => `<img class="deck-img" src="https://quickchart.io/chart?c=%7Btype%3A%27bar%27%2Cdata%3A%7Blabels%3A%5B%27Hello%20world%27%2C%27Foo%20bar%27%5D%2Cdatasets%3A%5B%7Blabel%3A%27Foo%27%2Cdata%3A%5B1%2C2%5D%7D%5D%7D%7D&amp;w=500&amp;h=300&amp;bkg=white&amp;f=png" alt="Gráfico de barras"><div class="dim">Fonte: QuickChart</div>` },
    ], "name"),
  },
  {
    id: "dictionaries", name: "Dictionaries", ico: "📖", desc: "Dicionários — palavras em inglês",
    cards: sortAZ([
{ name: "High Valyrian Translators", desc: "Palavra aleatória de alto valiriano (Game of Thrones).", btn: "Palavra valiriana",
        ativar: async () => { const d = await fetchJSON("https://raw.githubusercontent.com/HVTranslators/high-valyrian-api/main/data/high-valyrian-dictionary.json");
          const w=(Array.isArray(d)?d:[])[Math.floor(Math.random()*d.length)]||{};
          return `<div class="big">${esc(w.word)} ${esc(w.pronunciation||"")}</div><div class="def">${esc(w.meaning||"")}</div><div class="dim">${esc(w.pos||"")} · fonte High Valyrian Translators (uso educacional, com atribuição)</div>`; } },
      { name: "Open Dictionary", desc: "Definição e fonética de «hello».", btn: "Definir hello",
        ativar: async () => { const d = await fetchJSON("https://api.opendictionary.dev/api/v2/entries/en/hello"); const e=(Array.isArray(d)?d[0]:d)||{};
          const def = e.meanings?.[0]?.definitions?.[0]?.definition || e.definition || "";
          return `<div class="big">${esc(e.word||"hello")} ${esc(e.phonetic||"")}</div><div class="def">${esc(def)}</div><div class="dim">Fonte: Open Dictionary</div>`; } },
      { name: "Random Lexicon", desc: "Uma palavra inglesa aleatória com definição.", btn: "Palavra aleatória",
        ativar: async () => { const d = await fetchJSON("https://randomlexicon.com/api/random-definition");
          return `<div class="big">${esc(d.word)}</div><div class="def">${esc(d.definition)}</div><div class="dim">${esc(d.pos||"")} · fonte Random Lexicon</div>`; } },
      { name: "WordSoHard", desc: "Definição de «serendipity» e pontos no Scrabble.", btn: "Definir serendipity",
        ativar: async () => { const d = await fetchJSON("https://wordsohard.com/api/v1/define/serendipity");
          return `<div class="big">${esc(d.word)} ${esc(d.phonetic||"")}</div><div class="def">${esc(d.definitions?.[0]?.definition||"")}</div><div class="dim">Scrabble: ${d.scrabble?.valid ? "válida" : "inválida"}, ${esc(d.scrabble?.score)} pontos · ${esc(d.attribution||"Definitions by WordSoHard")}</div>`; } },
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


/* Lotes 5-6 — garimpados e testados ao vivo em 26-27/12/2026 */
const LOTES_05_06 = [
  {
    id: "documents-productivity", name: "Documents & Productivity", ico: "🗳️", desc: "Documentos e produtividade — votação rápida para o grupo",
    cards: sortAZ([
      { name: "TeamSort", desc: "Monte uma votação rápida e partilhe o link com o grupo. Grátis.", btn: "Criar votação de exemplo",
        ativar: async () => { const d = await fetchJSON("https://teamsort.world/api/v1/polls?prompt=Destino+da+viagem&items=Lisboa&items=Porto");
          return `<div class="big">${esc(d.title)}</div><div class="def">Opções: ${esc((d.items || []).join(" · "))}</div>` +
            `<div class="def"><a href="${esc(d.url)}" target="_blank" rel="noopener">abrir a votação e partilhar o link</a></div>` +
            `<div class="dim">Exemplo criado agora · fonte TeamSort</div>`; } },
    ], "name"),
  },
  {
    id: "email", name: "Email", ico: "✉️", desc: "Correio — conferir endereços e a saúde do domínio",
    cards: sortAZ([
      { name: "Disify", desc: "Descubra se um endereço é temporário antes de confiar nele. Grátis.", btn: "Conferir endereço de exemplo",
        ativar: async () => { const d = await fetchJSON("https://disify.com/api/email/test@mailinator.com");
          return `<div class="big">${d.disposable ? "⚠️ Endereço descartável" : "✅ Não parece descartável"}</div>` +
            `<div class="def">test@mailinator.com · domínio ${esc(d.domain)} · recebe correio: ${d.dns ? "sim" : "não"} · confiança ${esc(d.confidence)}%</div>` +
            `<div class="dim">Exemplo · fonte Disify</div>`; } },
      { name: "LifeStep", desc: "Veja se o endereço está bem escrito e receba a correção sugerida. Grátis.", btn: "Conferir e-mail digitado",
        ativar: async () => { const d = await fetchJSON("https://email.lifestep.io/validate?email=test@gamil.com");
          return `<div class="big">${d.suggestion ? "Quis dizer " + esc(d.suggestion) + "?" : "Endereço bem escrito"}</div>` +
            `<div class="def">Digitado: ${esc(d.input)} · formato certo: ${d.syntax_valid ? "sim" : "não"} · nota ${esc(d.score)}/100</div>` +
            `<div class="dim">Exemplo com erro de digitação · fonte LifeStep</div>`; } },
      { name: "MailSenpai", desc: "Veja o que corrigir para as suas mensagens não caírem em spam. Grátis.", btn: "Ver saúde do domínio",
        ativar: async () => { const d = await fetchJSON("https://app.mailsenpai.com/tools/dns-check?domain=example.com");
          const rotulo = { spf: "SPF (quem pode enviar por si)", dkim: "DKIM (assinatura das mensagens)", dmarc: "DMARC (regra contra falsificação)", mx: "MX (receber respostas)" };
          const linhas = Object.entries(d.checks || {}).map(([k, v]) =>
            `<div class="def">${v.result === "ok" ? "✅" : "⚠️"} <strong>${esc(rotulo[k] || k)}</strong>: ${v.result === "ok" ? "tudo certo" : "corrigir"}</div>`).join("");
          return `<div class="big">${esc(d.domain)}: ${esc(d.to_fix)} coisa(s) para corrigir</div>${linhas}` +
            `<div class="dim">Exemplo · detalhes em inglês na fonte MailSenpai</div>`; } },
    ], "name"),
  },
  {
    id: "entertainment", name: "Entertainment", ico: "🎭", desc: "Diversão — piadas, horóscopo, memes e oráculo",
    cards: sortAZ([
      { name: "Bucketlist", desc: "Uma ideia de passeio nova todos os dias, com foto. Grátis.", btn: "Ver sonho do dia",
        ativar: async () => { const d = await fetchJSON("https://bucketlist.nl/api/droom-van-de-dag?scope=nederland&lang=en"); const s = d.dream || {};
          return (s.image?.url ? `<img class="deck-img" src="${esc(s.image.url)}" alt="${esc(s.image.alt || s.title || "")}">` : "") +
            `<div class="big">${esc(s.title)}</div><div class="def">${esc(s.destination || "")} · ${esc(s.theme || "")}</div>` +
            `<div class="dim">Em inglês, foco nos Países Baixos · <a href="${esc(s.canonicalUrl || "https://bucketlist.nl/")}" target="_blank" rel="noopener">Bucketlist.nl</a></div>`; } },
      { name: "CosmyDay", desc: "O seu signo hoje e os próximos movimentos do céu. Grátis.", btn: "Ver horóscopo de Leão",
        ativar: async () => { const [d, ev] = await Promise.all([
            fetchJSON("https://api.cosmyday.com/content/daily/leo"),
            fetchJSON("https://api.cosmyday.com/events/upcoming?days=30&min_importance=60")]);
          const prox = (ev.events || [])[0];
          return `<div class="big">Leão · ${esc(d.date)}</div><div class="def">${esc(String(d.content || "").slice(0, 550))}…</div>` +
            (prox ? `<div class="def">A caminho: <strong>${esc(prox.headline)}</strong> em ${esc(prox.date)}</div>` : "") +
            `<div class="dim">Texto em inglês · fonte CosmyDay</div>`; } },
      { name: "JokeAPI", desc: "Uma piada nova a cada toque, leve e para toda a família. Grátis.", btn: "Contar piada",
        ativar: async () => { const d = await fetchJSON("https://v2.jokeapi.dev/joke/Any?safe-mode&lang=pt");
          const txt = d.type === "twopart" ? `${d.setup} ${d.delivery}` : (d.joke || "");
          return `<div class="big">${esc(txt)}</div><div class="dim">Em português · fonte JokeAPI</div>`; } },
      { name: "justmeme.wtf", desc: "Veja os modelos de meme mais usados agora e procure pelo nome. Grátis.", btn: "Ver memes em alta",
        ativar: async () => { const d = await fetchJSON("https://justmeme.wtf/api/v1/trending"); const top = (d.trending || []).slice(0, 5);
          return (top[0]?.url ? `<img class="deck-img" src="${esc(top[0].url)}" alt="${esc(top[0].name)}">` : "") +
            top.map((m) => `<div class="def"><strong>${esc(m.name)}</strong></div>`).join("") +
            `<div class="dim">Fonte: justmeme.wtf</div>`; } },
      { name: "PotterDB", desc: "Procure personagens, feitiços e poções e veja a ficha de cada um. Grátis.", btn: "Procurar Harry",
        ativar: async () => { const d = await fetchJSON("https://api.potterdb.com/v1/characters?page[size]=5&filter[name_cont]=Harry");
          const lista = (d.data || []).map((x) => x.attributes || {});
          const p = lista.find((x) => x.name === "Harry Potter") || lista.find((x) => x.image) || lista[0] || {};
          return (p.image ? `<img class="deck-img" src="${esc(p.image)}" alt="${esc(p.name)}">` : "") +
            `<div class="big">${esc(p.name)}</div>` +
            `<div class="def">${esc(p.house || "")}${p.born ? " · nasceu: " + esc(p.born) : ""}${p.patronus ? " · patrono: " + esc(p.patronus) : ""}</div>` +
            `<div class="dim">Conteúdo em inglês · fonte PotterDB</div>`; } },
      { name: "Yes or No Oracle", desc: "Faça a pergunta e receba a resposta do oráculo. Grátis.", btn: "Perguntar ao oráculo",
        ativar: async () => { const d = await fetchJSON("https://yesnooracle.app/api/oracle?tool=magic-8-ball");
          const resp = { yes: "Sim", no: "Não", maybe: "Talvez" }[d.answer] || d.answer;
          return `<div class="big">${esc(resp)}</div><div class="def">“${esc(d.word)}” — ${esc(d.phrase)}</div>` +
            `<div class="dim">Frase em inglês · fonte Yes or No Oracle</div>`; } },
    ], "name"),
  },
  {
    id: "environment", name: "Environment", ico: "🌱", desc: "Ambiente — fogo por satélite, solo e preço da luz",
    cards: sortAZ([
      { name: "GrünstromIndex", desc: "Quando a eletricidade vem mais de fontes renováveis, por código postal. Grátis.", btn: "Ver hora mais verde",
        ativar: async () => { const d = await fetchJSON("https://api.corrently.io/v2.0/gsi/prediction?zip=10115");
          const agora = Date.now();
          const prox = (d.forecast || []).filter((f) => f.timeStamp >= agora - 3600000).slice(0, 24);
          const melhor = [...prox].sort((a, b) => (b.gsi || 0) - (a.gsi || 0))[0] || {};
          const hora = (ts) => new Date(ts).toLocaleString("pt-PT", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
          return `<div class="big">Berlim 10115: melhor hora ${esc(hora(melhor.timeStamp))}</div>` +
            `<div class="def">Índice verde ${fmt(melhor.gsi, 1)} · CO₂ ${fmt(melhor.co2_g_standard, 0)} g/kWh nessa hora</div>` +
            `<div class="dim">Hora da Alemanha · fonte GrünstromIndex</div>`; } },
      { name: "kanari", desc: "Veja onde há fogo detectado nas últimas horas. Grátis.", btn: "Ver focos perto de Castelo Branco",
        ativar: async () => { const d = await fetchJSON("https://kanari.io/api/events?hours=24");
          const lat0 = 39.82, lon0 = -7.49, rad = Math.PI / 180;
          const dist = (c) => { const [lon, lat] = c || [0, 0];
            const a = Math.sin((lat - lat0) * rad / 2) ** 2 + Math.cos(lat0 * rad) * Math.cos(lat * rad) * Math.sin((lon - lon0) * rad / 2) ** 2;
            return 12742 * Math.asin(Math.sqrt(a)); };
          const perto = (d.events || []).map((e) => ({ ...e, km: dist(e.centroid) })).filter((e) => e.km <= 500).sort((a, b) => a.km - b.km);
          const linhas = perto.slice(0, 4).map((e) =>
            `<div class="def">🔥 a ${fmt(e.km, 0)} km · ${esc(e.count)} deteção(ões) · visto por último ${esc(String(e.lastSeen || "").slice(0, 16).replace("T", " "))} UTC${e.social?.place ? " · " + esc(e.social.place) : ""}</div>`).join("");
          return `<div class="big">${esc(perto.length)} foco(s) num raio de 500 km de Castelo Branco (24 h)</div>${linhas || '<div class="def">Nada detectado por perto nas últimas 24 horas. 👍</div>'}` +
            `<div class="dim">Não é canal oficial de alerta · fonte <a href="https://kanari.io" target="_blank" rel="noopener">kanari.io</a></div>`; } },
      { name: "PixelGust Soil", desc: "Argila, nutrientes e profundidade do solo em qualquer ponto do mapa. Grátis.", btn: "Ver solo de Castelo Branco",
        ativar: async () => { const d = await fetchJSON("https://pixelgust.com/v1/soil?lat=39.82&lon=-7.49"); const s = d.soil || {};
          const topo = (k) => (s[k] || {})["0-5cm"];
          return `<div class="big">Solo em Castelo Branco (camada de cima)</div>` +
            `<div class="def">Areia ${fmt(topo("sand"), 1)}% · silte ${fmt(topo("silt"), 1)}% · argila ${fmt(topo("clay"), 1)}%</div>` +
            `<div class="def">pH ${fmt(topo("phh2o"), 1)} · nitrogénio ${fmt(topo("nitrogen"), 2)} g/kg</div>` +
            `<div class="dim">Fonte: PixelGust Soil</div>`; } },
      { name: "SpotWave", desc: "Quanto custa a eletricidade neste momento em Portugal e na Europa. Grátis.", btn: "Ver preço da luz agora",
        ativar: async () => { const [pt, es] = await Promise.all([
            fetchJSON("https://spotwave.eu/api/spotprice/current?country=PT"),
            fetchJSON("https://spotwave.eu/api/spotprice/current?country=ES")]);
          return `<div class="big">Portugal: ${fmt(pt.eurPerKwh, 4)} €/kWh</div>` +
            `<div class="def">Espanha: ${fmt(es.eurPerKwh, 4)} €/kWh · hora ${esc(String(pt.hourUtc || "").slice(11, 16))} UTC</div>` +
            `<div class="dim">Preço do mercado, antes de impostos e taxas · fonte SpotWave</div>`; } },
      { name: "Spotwatts", desc: "Preços do dia e as melhores horas para gastar energia. Grátis.", btn: "Ver luz na Dinamarca hoje",
        ativar: async () => { const d = await fetchJSON("https://spotwatts.com/api/v1/dk1/today.json");
          const janela = (d.cheapest_windows || []).find((w) => w.hours === 2) || (d.cheapest_windows || [])[0] || {};
          const hora = (t) => String(t || "").slice(11, 16);
          return `<div class="big">Dinamarca (DK1) hoje: média ${fmt(d.average?.price, 3)} DKK/kWh</div>` +
            `<div class="def">Mais barato às ${esc(hora(d.min?.start))} (${fmt(d.min?.price, 3)}) · mais caro às ${esc(hora(d.max?.start))} (${fmt(d.max?.price, 3)})</div>` +
            `<div class="def">Melhor janela de ${esc(janela.hours)} h: ${esc(hora(janela.start))}–${esc(hora(janela.end))}</div>` +
            `<div class="dim">Sem impostos · fonte <a href="https://spotwatts.com" target="_blank" rel="noopener">Spotwatts</a></div>`; } },
    ], "name"),
  },
  {
    id: "events", name: "Events", ico: "🎟️", desc: "Eventos — bilhetes baratos e o que há hoje",
    cards: sortAZ([
      { name: "NeedATicket", desc: "Procure o espetáculo e veja o menor preço de revenda agora. Grátis.", btn: "Ver bilhetes em Londres",
        ativar: async () => { const d = await fetchJSON("https://needaticket.co.uk/prices.json?city=london&limit=3");
          const linhas = (d.events || []).map((e) =>
            `<div class="def"><strong>${esc(e.name)}</strong><br><span class="dim">${esc(e.startDateLabel)} · ${esc(e.venue)} · desde ${esc(e.priceLabel)}${e.priceWithFeesLabel ? " (" + esc(e.priceWithFeesLabel) + " com taxas)" : ""}</span><br><a href="${esc(e.url)}" target="_blank" rel="noopener">ver evento</a></div>`).join("");
          return `<div class="big">Londres: bilhetes mais baratos agora</div>${linhas}` +
            `<div class="dim">Revenda, preço pode mudar · fonte <a href="https://needaticket.co.uk" target="_blank" rel="noopener">NeedATicket</a></div>`; } },
      { name: "Suumer", desc: "Eventos do dia em cidades dos Estados Unidos, com hora e local. Grátis.", btn: "Ver hoje em Portland",
        ativar: async () => { const d = await fetchJSON("https://suumer.com/api/v1/events?town=Portland,%20OR");
          const linhas = (d.events || []).slice(0, 5).map((e) =>
            `<div class="def"><strong>${esc(e.title)}</strong><br><span class="dim">${esc(e.start?.time || "")} · ${esc(e.venue?.name || "")}</span></div>`).join("");
          return `<div class="big">Portland, OR: ${esc(d.counts?.total)} eventos hoje</div>${linhas}` +
            `<div class="dim">Só cidades dos EUA · fonte Suumer</div>`; } },
    ], "name"),
  },
  {
    id: "finance", name: "Finance", ico: "💰", desc: "Dinheiro — contas do dia a dia, só informação",
    cards: sortAZ([
      { name: "Billionaire Tracker", desc: "Veja quem lidera a lista dos bilionários hoje. Grátis.", btn: "Ver os mais ricos",
        ativar: async () => { const d = await fetchJSON("https://billionairetracker.us/api/v1/rankings?limit=5");
          const linhas = (d.data || []).map((p) =>
            `<div class="def"><strong>${esc(p.rank)}. ${esc(p.name)}</strong> · US$ ${fmt((p.netWorthUsd || 0) / 1e9, 0)} mil milhões <span class="dim">(${esc(p.sourceOfWealth || "")})</span></div>`).join("");
          return `<div class="big">Os mais ricos do mundo agora</div>${linhas}` +
            `<div class="dim">Só informação · fonte Billionaire Tracker (Forbes Real-Time)</div>`; } },
      { name: "Contas da Lia", desc: "Descubra quanto sobra do salário depois dos descontos no Brasil. Grátis.", btn: "Calcular exemplo",
        ativar: async () => { const d = await fetchJSON("https://contasdalia.com.br/api/v1/salario-liquido?salario=6000&dependentes=1"); const r = d.resultado || {};
          return `<div class="big">Líquido: R$ ${fmt(r.liquido)}</div>` +
            `<div class="def">Bruto R$ ${fmt(r.bruto)} · INSS R$ ${fmt(r.inss)} · imposto de renda R$ ${fmt(r.ir?.imposto)}</div>` +
            `<div class="dim">Exemplo: R$ 6.000 com 1 dependente · fonte Contas da Lia</div>`; } },
      { name: "contix", desc: "Veja se o IBAN de Espanha está certo e de qual banco ele é. Grátis.", btn: "Conferir IBAN de exemplo",
        ativar: async () => { const [d, iva] = await Promise.all([
            fetchJSON("https://api.contix.es/api/v1/herramientas/iban?iban=ES9121000418450200051332"),
            fetchJSON("https://api.contix.es/api/v1/herramientas/iva?importe=1000&tipo_iva=21&irpf=15")]);
          const total = iva.total_factura ?? iva.total ?? iva.resultado?.total_factura;
          return `<div class="big">${d.valido ? "✅ IBAN válido" : "❌ IBAN inválido"}</div>` +
            `<div class="def">${esc(d.iban_formateado)} · banco ${esc(d.banco || "")} · BIC ${esc(d.bic || "")}</div>` +
            (total != null ? `<div class="def">Fatura de exemplo: 1.000 € + IVA 21% − IRPF 15% = ${fmt(total)} €</div>` : "") +
            `<div class="dim">Só confere o formato, não se a conta existe · fonte contix</div>`; } },
      { name: "FairBill", desc: "Reparta a conta entre amigos sem briga e sem erro de centavos. Grátis.", btn: "Dividir exemplo",
        ativar: async () => { const d = await fetchJSON("https://fairbill.nuttakul-sv.workers.dev/v1/split/equal?total=90&people=3&currency=EUR&locale=pt-PT");
          const linhas = (d.shares || []).map((s, i) => `<div class="def">Pessoa ${i + 1}: <strong>${esc(s.formatted)}</strong></div>`).join("");
          return `<div class="big">${esc(d.total?.formatted)} ÷ ${esc((d.shares || []).length)} pessoas</div>${linhas}` +
            `<div class="dim">Exemplo · fonte FairBill</div>`; } },
      { name: "Fear Gauge", desc: "Um número simples mostra o humor do mercado hoje. Grátis.", btn: "Ver medo ou ganância",
        ativar: async () => { const d = await fetchJSON("https://trifectasignals.com/fear-gauge.json");
          const zona = { "Extreme Fear": "medo extremo", Fear: "medo", Neutral: "neutro", Greed: "ganância", "Extreme Greed": "ganância extrema" }[d.zone] || d.zone;
          return `<div class="big">${fmt(d.value, 1)}/100 — ${esc(zona)}</div>` +
            `<div class="def">Bolsa americana, fecho de ${esc(d.asOf)} · antes ${fmt(d.prevValue, 1)} (${esc(d.prevDate)})</div>` +
            `<div class="dim">0 = medo extremo, 100 = ganância extrema. Só informação, sem conselho · fonte Fear Gauge</div>`; } },
      { name: "MortgageCalculator", desc: "Descubra quanto pagaria por mês pela casa dos sonhos. Grátis.", btn: "Simular exemplo",
        ativar: async () => { const d = await fetchJSON("https://mortgagecalculator.me/api/v1/calculators/mortgage-payment-calculator/calculate?HomeValue=375000&DownPayment=20&Rate=6.5&Term=30"); const v = d.values || {};
          return `<div class="big">Prestação: US$ ${fmt(v.TotalMonthlyPayment)}/mês</div>` +
            `<div class="def">Casa US$ 375.000 · entrada 20% · empréstimo US$ ${fmt(v.LoanAmount, 0)} · taxa 6,5% · 30 anos</div>` +
            `<div class="def">Juros no total: US$ ${fmt(v.TotalInterest)}</div>` +
            `<div class="dim">Exemplo em dólares, com impostos e seguro estimados · fonte MortgageCalculator</div>`; } },
      { name: "PipAtlas", desc: "Euro, dólar, ouro e bitcoin atualizados num só lugar. Grátis.", btn: "Ver câmbio do dia",
        ativar: async () => { const d = await fetchJSON("https://pipatlas.com/api/rates");
          return `<div class="big">1 € = US$ ${fmt(d.fx?.eurusd, 4)}</div>` +
            `<div class="def">1 £ = US$ ${fmt(d.fx?.gbpusd, 4)} · ouro US$ ${fmt(d.metals?.xauusd, 0)}/onça · bitcoin US$ ${fmt(d.crypto?.btcusd, 0)}</div>` +
            `<div class="dim">Atualizado: ${esc(String(d.updated || "").slice(0, 16).replace("T", " "))} UTC · só informação · fonte PipAtlas</div>`; } },
      { name: "Zahab Today", desc: "Quanto vale um grama de ouro agora, por quilate. Grátis.", btn: "Ver preço do ouro",
        ativar: async () => { const d = await fetchJSON("https://www.zahabtoday.com/api/v1/prices"); const g24 = d.spot_usd_per_gram_24k || 0;
          const linha = (k) => `<div class="def">Ouro ${k}k: <strong>US$ ${fmt(g24 * k / 24)}/g</strong></div>`;
          return `<div class="big">Ouro hoje, por grama</div>${[24, 22, 21, 18].map(linha).join("")}` +
            `<div class="dim">Quilates calculados a partir do 24k · só informação · fonte Zahab Today</div>`; } },
    ], "name"),
  },
  {
    id: "food-drink", name: "Food & Drink", ico: "🍽️", desc: "Comida e bebida — receitas, fibra e validade",
    cards: sortAZ([
      { name: "Daily Food Recalls", desc: "Os avisos mais recentes de produtos retirados das prateleiras. Grátis.", btn: "Ver recolhas recentes",
        ativar: async () => { const d = await fetchJSON("https://dailyfoodrecalls.com/api/recalls-latest.json");
          const linhas = (d.recalls || []).slice(0, 3).map((r) =>
            `<div class="def"><strong>${esc(r.product)}</strong><br><span class="dim">${esc(r.reportDate)} · ${esc(r.agency)} · motivo: ${esc(r.hazard || r.category || "")}</span></div>`).join("");
          return `<div class="big">Alimentos recolhidos nos EUA</div>${linhas}` +
            `<div class="dim">Dados de <a href="https://dailyfoodrecalls.com" target="_blank" rel="noopener">Daily Food Recalls</a> (CC BY 4.0), de FDA/USDA</div>`; } },
      { name: "ExactCup", desc: "Converta receitas americanas para gramas sem errar a mão. Grátis.", btn: "Converter mel",
        ativar: async () => { const d = await fetchJSON("https://exactcup.github.io/api/v1/ingredients/honey.json");
          const conv = ((d.conversions || {}).cups_to_grams || []).filter((c) => ["1/4", "1/2", "1"].includes(c.cups))
            .map((c) => `<div class="def">${esc(c.cups)} chávena = <strong>${fmt(c.grams, 1)} g</strong></div>`).join("");
          return `<div class="big">Mel: 1 chávena = ${fmt(d.grams_per_us_cup, 0)} g</div>${conv}` +
            `<div class="def">1 colher de sopa = ${fmt(d.grams_per_us_tablespoon, 1)} g · 1 colher de chá = ${fmt(d.grams_per_us_teaspoon, 1)} g</div>` +
            `<div class="dim">Fonte: ExactCup</div>`; } },
      { name: "FiberUp", desc: "Veja quais comidas ajudam o intestino a funcionar bem. Grátis.", btn: "Ver fibra das lentilhas",
        ativar: async () => { const d = await fetchJSON("https://fiberup.app/api/v1/foods/lentils.json");
          return `<div class="big">Lentilhas: ${fmt(d.fiber_g, 1)} g de fibra</div>` +
            `<div class="def">Porção: ${esc(d.serving)} (${esc(d.serving_grams)} g) · ${esc(d.daily_value_pct)}% do dia · ${fmt(d.fiber_per_100g, 1)} g por 100 g</div>` +
            `<div class="dim">Fonte: FiberUp Fiber Database (CC BY 4.0)</div>`; } },
      { name: "HealthyFastFood", desc: "Compare o lanche antes de pedir e escolha sem culpa. Grátis.", btn: "Ver calorias do Big Mac",
        ativar: async () => { const d = await fetchJSON("https://healthyfastfood.org/api/v1/search?q=big+mac&limit=2"); const i = (d.items || [])[0] || {};
          return `<div class="big">${esc(i.name)}: ${esc(i.calories)} kcal</div>` +
            `<div class="def">${esc(i.restaurant_name)} · proteína ${esc(i.protein)} g · gordura ${esc(i.fat)} g · sódio ${esc(i.sodium)} mg · açúcar ${esc(i.sugar)} g</div>` +
            `<div class="dim">Fonte: <a href="https://healthyfastfood.org" target="_blank" rel="noopener">HealthyFastFood</a></div>`; } },
      { name: "Racion", desc: "Ideias de comida caseira com tempo, calorias e custo. Grátis.", btn: "Ver ideias com frango",
        ativar: async () => { const d = await fetchJSON("https://racion.app/api/recipes?q=chicken&country=DE&lang=en&limit=3");
          const linhas = (d.items || []).map((r) =>
            `<div class="def"><strong>${esc(r.Title)}</strong><br><span class="dim">${esc(r.TimeLabel)} · ${esc(r.KcalLabel)} · ${esc(r.Money)} por porção</span></div>`).join("");
          return `<div class="big">Receitas com frango</div>${linhas}` +
            `<div class="dim">Custo de referência da Alemanha, não preço local · fonte Racion</div>`; } },
      { name: "ShelfDays", desc: "Saiba até quando guardar cada comida com segurança. Grátis.", btn: "Ver frango na geladeira",
        ativar: async () => { const busca = await fetchJSON("https://shelfdays.nuttakul-sv.workers.dev/v1/foods?q=chicken&limit=2");
          const id = (busca.foods || [])[0]?.id;
          const d = await fetchJSON("https://shelfdays.nuttakul-sv.workers.dev/v1/foods/" + id);
          const faixa = (lugar) => { const p = d.storage?.[lugar]?.purchase; if (!p) return "";
            const un = { Days: "dias", Weeks: "semanas", Months: "meses" }[p.unit] || p.unit;
            return p.min === p.max ? `${p.max} ${un}` : `${p.min}–${p.max} ${un}`; };
          return `<div class="big">Frango inteiro cru</div>` +
            `<div class="def">Na geladeira: <strong>${esc(faixa("fridge"))}</strong> · no congelador: <strong>${esc(faixa("freezer"))}</strong></div>` +
            `<div class="dim">Orientação dos EUA (USDA FoodKeeper); na dúvida, deite fora · fonte ShelfDays</div>`; } },
      { name: "Vietnamese Food", desc: "Um prato novo para experimentar, com receita completa. Grátis.", btn: "Ver prato do dia",
        ativar: async () => { const d = await fetchJSON("https://raw.githubusercontent.com/dangduycuong/vietnamese-food-api/main/vietnamese_foods.json");
          const lista = d.items || d || [];
          const p = lista[Math.floor(Math.random() * lista.length)] || {};
          return `<div class="big">${esc(p.name)}</div>` +
            `<div class="def">${esc(p.category || "")} · ${esc(p.area || "")}</div>` +
            `<div class="def">Ingredientes: ${esc((p.ingredients || []).slice(0, 6).join("; "))}</div>` +
            `<div class="def">${esc(String(p.instructions || "").slice(0, 400))}…</div>` +
            `<div class="dim">Receita em vietnamita · fonte Vietnamese Food</div>`; } },
    ], "name"),
  },
  {
    id: "games-comics", name: "Games & Comics", ico: "🎮", desc: "Jogos e quadrinhos — grátis, cartas e personagens",
    cards: sortAZ([
      { name: "CagePixel", desc: "Um desafio novo de lógica todos os dias. Grátis.", btn: "Ver puzzle do dia",
        ativar: async () => { const d = await fetchJSON("https://cagepixel.com/api/daily.json");
          const g = d.games || {};
          const nono = (g.nonogram || [])[0] || {};
          const pistas = (nono.rows || []).map((r, i) => `Linha ${i + 1}: ${r.join("-")}`).join(" · ");
          return `<div class="big">Puzzles de ${esc(d.date)}</div>` +
            `<div class="def">Killer Sudoku: ${esc((g.killer || []).length)} níveis · Nonogram: ${esc((g.nonogram || []).length)} · Jigsaw: ${esc((g.jigsaw || []).length)} níveis</div>` +
            `<div class="def">Pistas do Nonogram (${esc(nono.size || 15)}×${esc(nono.size || 15)}): ${esc(pistas)}</div>` +
            `<div class="dim">Fonte: CagePixel</div>`; } },
      { name: "Cubeyay", desc: "Os movimentos certos para o cubo mágico, explicados passo a passo. Grátis.", btn: "Resolver exemplo",
        ativar: async () => { const d = await fetchJSON("https://cubeyay.com/api/solve?scramble=R%20U%20R%27");
          const passos = (d.moves || []).map((m, i) => `<div class="def">${i + 1}. <strong>${esc(m.move)}</strong> — ${esc(m.meaning)}</div>`).join("");
          return `<div class="big">Solução: ${esc(d.solution)}</div>${passos}` +
            `<div class="dim">Explicações em inglês · fonte Cubeyay</div>`; } },
      { name: "Disney", desc: "Procure um personagem e veja onde ele aparece. Grátis.", btn: "Procurar Mickey Mouse",
        ativar: async () => { const d = await fetchJSON("https://api.disneyapi.dev/character?name=Mickey%20Mouse");
          const p = (d.data || []).find((x) => x.name === "Mickey Mouse") || (d.data || [])[0] || {};
          return (p.imageUrl ? `<img class="deck-img" src="${esc(p.imageUrl)}" alt="${esc(p.name)}">` : "") +
            `<div class="big">${esc(p.name)}</div>` +
            `<div class="def">Filmes: ${esc((p.films || []).slice(0, 4).join(", "))}</div>` +
            `<div class="dim">Fonte: Disney</div>`; } },
      { name: "FreeToGame", desc: "Uma lista viva de jogos sem custo para PC e navegador. Grátis.", btn: "Ver jogos grátis",
        ativar: async () => { const d = await fetchJSON("https://www.freetogame.com/api/games?platform=pc");
          const top = (Array.isArray(d) ? d : []).slice(0, 5);
          return (top[0]?.thumbnail ? `<img class="deck-img" src="${esc(top[0].thumbnail)}" alt="${esc(top[0].title)}">` : "") +
            top.map((j) => `<div class="def"><strong>${esc(j.title)}</strong> <span class="dim">${esc(j.genre)} · ${esc(j.platform)}</span></div>`).join("") +
            `<div class="dim">Fonte: FreeToGame</div>`; } },
      { name: "GamerPower", desc: "Veja o que está sendo dado agora e até quando resgatar. Grátis.", btn: "Ver ofertas de hoje",
        ativar: async () => { const d = await fetchJSON("https://www.gamerpower.com/api/giveaways");
          const top = (Array.isArray(d) ? d : []).slice(0, 5);
          return top.map((j) =>
            `<div class="def"><strong>${esc(j.title)}</strong><br><span class="dim">valia ${esc(j.worth)} · ${esc(j.platforms)} · até ${esc(j.end_date)}</span><br><a href="${esc(j.open_giveaway_url)}" target="_blank" rel="noopener">resgatar</a></div>`).join("") +
            `<div class="dim">Fonte: GamerPower</div>`; } },
      { name: "Open5e", desc: "Uma criatura nova para a próxima aventura de mesa. Grátis.", btn: "Sortear monstro",
        ativar: async () => { const pagina = 1 + Math.floor(Math.random() * 3000);
          const d = await fetchJSON("https://api.open5e.com/v2/creatures/?limit=1&page=" + pagina);
          const c = (d.results || [])[0] || {};
          return `<div class="big">${esc(c.name)}</div>` +
            `<div class="def">${esc(c.type?.name || "")} · tamanho ${esc(c.size?.name || "")} · desafio ${esc(c.challenge_rating)} · ${esc(c.alignment || "")}</div>` +
            `<div class="dim">De ${esc(d.count)} criaturas, em inglês · fonte Open5e</div>`; } },
      { name: "Rick and Morty", desc: "Conheça um personagem da série a cada toque. Grátis.", btn: "Sortear personagem",
        ativar: async () => { const id = 1 + Math.floor(Math.random() * 826);
          const d = await fetchJSON("https://rickandmortyapi.com/api/character/" + id);
          const estado = { Alive: "vivo", Dead: "morto", unknown: "desconhecido" }[d.status] || d.status;
          return (d.image ? `<img class="deck-img" src="${esc(d.image)}" alt="${esc(d.name)}">` : "") +
            `<div class="big">${esc(d.name)}</div>` +
            `<div class="def">${esc(d.species)} · ${esc(estado)} · origem: ${esc(d.origin?.name || "")} · ${esc((d.episode || []).length)} episódio(s)</div>` +
            `<div class="dim">Fonte: Rick and Morty</div>`; } },
      { name: "Scryfall", desc: "Uma carta Magic nova para admirar ou montar o baralho. Grátis.", btn: "Sortear carta Magic",
        ativar: async () => { const d = await fetchJSON("https://api.scryfall.com/cards/random");
          const img = d.image_uris?.normal || d.card_faces?.[0]?.image_uris?.normal;
          return (img ? `<img class="deck-img" src="${esc(img)}" alt="${esc(d.name)}">` : "") +
            `<div class="big">${esc(d.name)}</div>` +
            `<div class="def">${esc(d.type_line || "")} · ${esc(d.rarity || "")}${d.prices?.eur ? " · € " + esc(d.prices.eur) : ""}</div>` +
            `<div class="dim">Fonte: Scryfall</div>`; } },
      { name: "TCGdex", desc: "Procure a carta Pokémon e veja imagem, raridade e preço. Grátis.", btn: "Ver carta Pokémon",
        ativar: async () => { const d = await fetchJSON("https://api.tcgdex.net/v2/pt/cards/swsh3-136");
          const preco = d.pricing?.cardmarket?.avg;
          return (d.image ? `<img class="deck-img" src="${esc(d.image)}/high.webp" alt="${esc(d.name)}">` : "") +
            `<div class="big">${esc(d.name)} · ${esc(d.rarity || "")}</div>` +
            `<div class="def">Coleção ${esc(d.set?.name || "")} · n.º ${esc(d.localId)}${preco != null ? " · preço médio € " + fmt(preco) : ""}</div>` +
            `<div class="dim">Fonte: TCGdex</div>`; } },
    ], "name"),
  },
];
/* Lotes 7-8 — garimpados e testados ao vivo em 26-27/12/2026 */
const LOTES_07_08 = [
  {
    id: "geocoding", name: "Geocoding", ico: "📍", desc: "Lugares — moradas, códigos postais e mapas",
    cards: sortAZ([
      { name: "ipwhois", desc: "Veja o país e a cidade do seu endereço de internet, grátis.", btn: "Onde estou?",
        ativar: async () => { const d = await fetchJSON("https://ipwho.is/");
          return `<div class="big">${esc(d.flag?.emoji || "")} ${esc(d.city)}, ${esc(d.country)}</div>` +
            `<div class="def">Região: ${esc(d.region)} · capital: ${esc(d.capital)}<br>Endereço: ${esc(d.ip)} · rede: ${esc(d.connection?.org || "")}<br>Fuso: ${esc(d.timezone?.id || "")}</div>` +
            `<div class="dim">Localização aproximada da rede, pode não ser a sua rua · fonte ipwhois</div>`; } },
      { name: "LatLng", desc: "Veja lugares perto do centro de Lisboa, grátis.", btn: "O que há perto?",
        ativar: async () => { const d = await fetchJSON("https://api.latlng.work/v1/places/nearby?lat=38.7223&lon=-9.1393&radius=2000&limit=5");
          const lista = (d.places || []).map((p) => `<div class="def"><strong>${esc(p.name)}</strong> · ${esc(p.category)} · a ${fmt(p.distance_m, 0)} m</div>`).join("");
          return `<div class="big">Perto do centro de Lisboa</div>` + (lista || `<div class="def">Nenhum lugar listado num raio de 2 km.</div>`) +
            `<div class="dim">Fonte: LatLng</div>`; } },
      { name: "Moradas", desc: "Moradas de Portugal: rua, localidade, concelho e distrito, grátis.", btn: "Ver morada",
        ativar: async () => { const [s, c] = await Promise.all([
            fetchJSON("https://moradas.dev/suggest?q=av%20liberdade%20lisboa&count=3"),
            fetchJSON("https://moradas.dev/cp/1000-098")]);
          const sug = (s.suggestions || [])[0] || {};
          const rua = (c.arterias || [])[0] || {};
          return `<div class="big">${esc(sug.value || "")}</div>` +
            `<div class="def">Concelho: ${esc(sug.data?.concelho || "")} · distrito: ${esc(sug.data?.distrito || "")}</div>` +
            `<div class="def">Código 1000-098: <strong>${esc(rua.street || "")}</strong>, ${esc(c.localidade)}, ${esc(c.concelho)} (${esc(c.distrito)})</div>` +
            `<div class="dim">Fonte: Moradas (moradas.dev)</div>`; } },
      { name: "Nominatim", desc: "Escreva uma cidade e veja as coordenadas no mapa, grátis.", btn: "Onde fica?",
        ativar: async () => { const d = await fetchJSON("https://nominatim.openstreetmap.org/search?q=Castelo%20Branco,Portugal&format=jsonv2&limit=1");
          const p = (Array.isArray(d) ? d[0] : null) || {};
          return `<div class="big">Castelo Branco: ${esc(p.lat)}, ${esc(p.lon)}</div>` +
            `<div class="def">${esc(p.display_name || "")}</div>` +
            `<div class="dim">Dados © OpenStreetMap contributors (ODbL) · fonte Nominatim</div>`; } },
      { name: "Postali", desc: "Código postal de Espanha: veja a que cidade pertence, grátis.", btn: "Ver código ES",
        ativar: async () => { const [a, b] = await Promise.all([
            fetchJSON("https://postali.app/api/v1/es/cp/10001"),
            fetchJSON("https://postali.app/api/v1/es/cp/28001")]);
          const linha = (d) => `<div class="def"><strong>${esc(d.cp)}</strong> · ${esc(d.municipio)} · província de ${esc(d.estado)}</div>`;
          return `<div class="big">Códigos postais de Espanha</div>` + linha(a) + linha(b) +
            `<div class="dim">Fonte: Postali</div>`; } },
      { name: "PostalCodeCheck", desc: "Código postal do mundo: país e código, veja onde fica, grátis.", btn: "Ver código",
        ativar: async () => { const d = await fetchJSON("https://postalcodecheck.com/api/postal/PT/1000-100");
          const p = (d.places || [])[0] || {};
          return `<div class="big">${esc(d.code)} · ${esc(p.place)}, ${esc(d.country_name)}</div>` +
            `<div class="def">Região: ${esc(p.admin1)} · coordenadas: ${esc(p.lat)}, ${esc(p.lng)}</div>` +
            `<div class="dim">Fonte: GeoNames (CC BY 4.0), via PostalCodeCheck</div>`; } },
      { name: "Postcodes.io", desc: "Código postal do Reino Unido: veja a zona e as coordenadas, grátis.", btn: "Ver código UK",
        ativar: async () => { const d = await fetchJSON("https://api.postcodes.io/postcodes/SW1A1AA");
          const r = d.result || {};
          return `<div class="big">${esc(r.postcode)} · ${esc(r.admin_district)}, ${esc(r.region)}</div>` +
            `<div class="def">País: ${esc(r.country)} · circunscrição: ${esc(r.parliamentary_constituency)}<br>Coordenadas: ${esc(r.latitude)}, ${esc(r.longitude)}</div>` +
            `<div class="dim">Fonte: Postcodes.io</div>`; } },
      { name: "SLF", desc: "Stop em alemão: sorteie uma letra e veja cidade, país e rio, grátis.", btn: "Sortear letra",
        ativar: async () => { const d = await fetchJSON("https://slftool.github.io/data.json");
          const letras = Object.keys(d).filter((k) => d[k] && d[k].stadt && d[k].land && !String(d[k].land[0]).startsWith("Es gibt"));
          const letra = letras[Math.floor(Math.random() * letras.length)];
          const g = d[letra] || {};
          const um = (arr) => esc((arr || [])[0] || "—");
          return `<div class="big">Letra ${esc(letra.toUpperCase())}</div>` +
            `<div class="def">Cidade: <strong>${um(g.stadt)}</strong><br>País: <strong>${um(g.land)}</strong><br>Rio: <strong>${um(g.fluss)}</strong><br>Nome: ${um(g.name)} · profissão: ${um(g.beruf)}<br>Animal: ${um(g.tier)} · marca: ${um(g.marke)}</div>` +
            `<div class="dim">Respostas em alemão, do jogo Stadt, Land, Fluss · fonte SLF</div>`; } },
    ], "name"),
  },
  {
    id: "government", name: "Government", ico: "🏛️", desc: "Governo — leis, concursos e serviços públicos",
    cards: sortAZ([
      { name: "Bidledger", desc: "Concursos públicos da Europa: obras e serviços do Estado, grátis.", btn: "Ver concursos PT",
        ativar: async () => { const d = await fetchJSON("https://jaydemks.github.io/bidledger/api/c/PRT.json");
          const agora = new Date().toISOString();
          const abertos = (Array.isArray(d) ? d : []).filter((x) => x.deadline && x.deadline >= agora)
            .sort((a, b) => a.deadline.localeCompare(b.deadline));
          return `<div class="big">Portugal: ${fmt(abertos.length, 0)} concursos abertos</div>` +
            abertos.slice(0, 4).map((x) => `<div class="def"><strong>${esc(x.buyer)}</strong><br>${esc(String(x.title || "").slice(0, 110))}…<br><span class="dim">Prazo: ${esc(String(x.deadline).slice(0, 10))}</span> · <a href="${esc(x.ted_url)}" target="_blank" rel="noopener">ver concurso oficial</a></div>`).join("") +
            `<div class="dim">Dados oficiais europeus (TED), atualizados 1 vez por dia · fonte Bidledger</div>`; } },
      { name: "BrasilAPI", desc: "Feriados do Brasil: veja as datas e o dia da semana, grátis.", btn: "Ver feriados BR",
        ativar: async () => { const agora = new Date();
          const ano = agora.getFullYear() + (agora.getMonth() >= 10 ? 1 : 0);
          const d = await fetchJSON(`https://brasilapi.com.br/api/feriados/v1/${ano}`);
          const hoje = agora.toISOString().slice(0, 10);
          const prox = (Array.isArray(d) ? d : []).filter((h) => h.date >= hoje);
          const lista = prox.length ? prox : (Array.isArray(d) ? d : []);
          return `<div class="big">Brasil ${ano} — ${esc((Array.isArray(d) ? d : []).length)} feriados nacionais</div>` +
            lista.slice(0, 5).map((h) => `<div class="def"><strong>${esc(h.date)}</strong> (${esc(h.weekday)}) · ${esc(h.name)}</div>`).join("") +
            `<div class="dim">Fonte: BrasilAPI</div>`; } },
      { name: "Canada Service Map", desc: "Serviços públicos do Canadá: onde tratar de passaporte e papéis, grátis.", btn: "Ver serviço",
        ativar: async () => { const d = await fetchJSON("https://canadaservicemap.ca/api/find?q=passport");
          return `<div class="big">${esc(d.need?.name || "Passport")}</div>` +
            `<div class="def">${esc(d.summary || "")}</div>` +
            `<div class="def">Quem trata: <strong>${esc(d.handledBy?.name || "")}</strong><br><a href="${esc(d.url)}" target="_blank" rel="noopener">ver página oficial do serviço</a></div>` +
            `<div class="dim">Resumo em inglês · fonte Canada Service Map</div>`; } },
      { name: "ContaCLT", desc: "Quanto sobra do salário no Brasil: descontos e valor final, grátis.", btn: "Calcular exemplo",
        ativar: async () => { const d = await fetchJSON("https://contaclt.com/api/v1/salario-liquido?salario=3500");
          const r = d.resultado || {};
          return `<div class="big">R$ ${fmt(r.gross)} bruto → R$ ${fmt(r.net)} líquido</div>` +
            (r.lines || []).map((l) => `<div class="def">${esc(l.label)}: <strong>R$ ${fmt(Math.abs(l.value))}</strong></div>`).join("") +
            `<div class="dim">Exemplo com salário de R$ 3.500 · regras de ${esc(d.ano)} · só informação, não substitui orientação profissional · dados CC BY 4.0, fonte ContaCLT</div>`; } },
      { name: "Kurtaxe", desc: "Taxa turística na Alemanha: quanto custa por noite em cada terra, grátis.", btn: "Ver taxa",
        ativar: async () => { const d = await fetchJSON("https://keyset.cloud/kurtaxe/v1/binz.json");
          const p = (d.levy?.periods || [])[0] || {};
          const crianca = (p.children || [])[0] || {};
          return `<div class="big">${esc(d.name)}: € ${fmt((p.adult?.cents || 0) / 100)} por noite</div>` +
            `<div class="def">Terra turística em ${esc(d.state)} · taxa de visitante para adulto, o ano todo.<br>Crianças até ${esc(crianca.underAge)} anos: € ${fmt((crianca.cents || 0) / 100)}</div>` +
            `<div class="dim">Valor do regulamento municipal · dados CC BY 4.0, fonte Keyset (keyset.cloud/kurtaxe)</div>`; } },
      { name: "nu:legal", desc: "Leis da Alemanha: procure um tema e veja o que diz a lei, grátis.", btn: "Ver lei alemã",
        ativar: async () => { const d = await fetchJSON("https://recht.nulegal.eu/v1/search?q=" + encodeURIComponent("kündigung") + "&limit=3");
          return `<div class="big">Despedimento na lei alemã</div>` +
            (d.results || []).map((x) => `<div class="def"><strong>${esc(x.jurabk)} ${esc(x.ref)}</strong> · ${esc(x.heading)}<br><span class="dim">${esc(String(x.snippet || "").slice(0, 160))}…</span><br><a href="${esc(x.url)}" target="_blank" rel="noopener">ler a lei</a></div>`).join("") +
            `<div class="dim">Texto em alemão · fonte nu:legal</div>`; } },
      { name: "OpenMercantil", desc: "Empresas de Espanha: procure e veja os dados públicos, grátis.", btn: "Ver empresa ES",
        ativar: async () => { const d = await fetchJSON("https://openmercantil.es/api/v1/search?q=mercadona&limit=3");
          const e = (d.items || [])[0] || {};
          return `<div class="big">${esc(e.name)}</div>` +
            `<div class="def">Província: ${esc(e.province)} · registos públicos: ${fmt(e.acts_count, 0)}<br>Primeiro registo: ${esc(e.first_seen)} · último: ${esc(e.last_seen)}</div>` +
            `<div class="dim">Baseado em dados da Agencia Estatal Boletín Oficial del Estado · fonte OpenMercantil</div>`; } },
      { name: "Right to Disconnect", desc: "Direito a desligar: o patrão pode ligar fora do horário? Veja, grátis.", btn: "Ver Portugal e Espanha",
        ativar: async () => { const [pt, es] = await Promise.all([
            fetchJSON("https://righttodisconnect.jdries.nl/api/portugal.json"),
            fetchJSON("https://righttodisconnect.jdries.nl/api/spain.json")]);
          const linha = (d, nome) => `<div class="def"><strong>${nome}</strong>: ${d.status === "binding" ? "direito garantido por lei" : esc(d.status_label || d.status)}<br><span class="dim">${esc(d.statute || "")}</span></div>`;
          return `<div class="big">Desligar fora do horário</div>` + linha(pt, "Portugal") + linha(es, "Espanha") +
            `<div class="dim">Em Portugal, contactar fora do horário é contraordenação grave · fonte Right to Disconnect</div>`; } },
    ], "name"),
  },
  {
    id: "health", name: "Health", ico: "🩺", desc: "Saúde — só informação geral, sem diagnóstico",
    cards: sortAZ([
      { name: "BabyData", desc: "Semanas de gravidez e data provável do parto, grátis e só como estimativa.", btn: "Ver exemplo",
        ativar: async () => { const lmp = new Date(Date.now() - 84 * 864e5).toISOString().slice(0, 10);
          const [d, p] = await Promise.all([
            fetchJSON(`https://babydata.co.uk/api/pregnancy-weeks?lmp=${lmp}`),
            fetchJSON(`https://babydata.co.uk/api/due-date?method=lmp&date=${lmp}`)]);
          const tri = { "First trimester": "1.º trimestre", "Second trimester": "2.º trimestre", "Third trimester": "3.º trimestre" }[d.trimester] || d.trimester;
          return `<div class="big">${esc(d.weeks)} semanas e ${esc(d.days)} dias</div>` +
            `<div class="def">Exemplo: última menstruação há 12 semanas (${esc(lmp)}).<br>${esc(tri)} · ${esc(d.percent_through)}% do caminho · faltam cerca de ${esc(d.weeks_remaining)} semanas<br>Data provável do parto: <strong>${esc(p.due_date)}</strong></div>` +
            `<div class="dim">Só informação geral e estimativa, sem diagnóstico e sem conselho médico — fale com o seu médico ou parteira · dados CC BY 4.0, fonte BabyData</div>`; } },
      { name: "RxNorm", desc: "Confira a escrita oficial de nomes de remédios em inglês, grátis e só para informação.", btn: "Conferir nome",
        ativar: async () => { const d = await fetchJSON("https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term=ibuprofem&maxEntries=5");
          const cands = d.approximateGroup?.candidate || [];
          const cand = cands.find((c) => c.name) || cands[0] || {};
          let nome = cand.name || "";
          if (!nome && cand.rxcui) { const p = await fetchJSON(`https://rxnav.nlm.nih.gov/REST/rxcui/${encodeURIComponent(cand.rxcui)}/property.json?propName=RxNorm%20Name`);
            nome = (p.propConceptGroup?.propConcept || [])[0]?.propValue || ""; }
          return `<div class="big">«ibuprofem» → ${esc(nome || "código " + (cand.rxcui || ""))}</div>` +
            `<div class="def">Mesmo com erro de escrita, a biblioteca médica dos EUA encontra o nome oficial do remédio.</div>` +
            `<div class="dim">Só conferência de nome e informação geral, sem diagnóstico, sem dose e sem recomendação de uso · fonte RxNorm (NLM)</div>`; } },
      { name: "WIMSTA", desc: "Índice de massa corporal e medidas do corpo, grátis e com explicação simples.", btn: "Calcular exemplo",
        ativar: async () => { const d = await fetchJSON("https://wimsta.com/api/calc/bmi?weight_kg=80&height_cm=180");
          const r = d.result || {};
          const banda = { healthy: "faixa considerada saudável, em geral", underweight: "abaixo da faixa de referência", overweight: "acima da faixa de referência", obese: "bem acima da faixa de referência" }[r.band] || r.band;
          return `<div class="big">80 kg e 180 cm: ${fmt(r.low, 1)} a ${fmt(r.high, 1)} kg/m²</div>` +
            `<div class="def">Duas fórmulas conhecidas dão valores um pouco diferentes — por isso o resultado vem em faixa: <strong>${esc(banda)}</strong>.</div>` +
            `<div class="dim">Só estimativa e informação geral, sem diagnóstico — não substitui um profissional de saúde · fonte WIMSTA</div>`; } },
    ], "name"),
  },
  {
    id: "jobs", name: "Jobs", ico: "💼", desc: "Vagas — trabalho remoto e Europa",
    cards: sortAZ([
      { name: "Artificial Intelligence Jobs", desc: "Vagas novas de inteligência artificial no mundo todo, grátis.", btn: "Ver vagas remotas",
        ativar: async () => { const d = await fetchJSON("https://artificialintelligencejobs.co/api/jobs?remote=true&limit=5");
          return `<div class="big">${fmt(d.matched, 0)} vagas remotas de IA</div>` +
            jobList((d.jobs || []).map((j) => ({ title: j.title, company: j.company, where: [j.location, j.salary].filter(Boolean).join(" · "), url: j.url }))) +
            `<div class="dim">Fonte: Artificial Intelligence Jobs</div>`; } },
      { name: "CuratorSearch", desc: "Trabalhos e estágios em museus e galerias de vários países, grátis.", btn: "Ver vagas",
        ativar: async () => { const d = await fetchJSON("https://curatorsearch.com/api/jobs?limit=5");
          return `<div class="big">${fmt(d.total, 0)} vagas em museus</div>` +
            jobList((d.results || []).map((j) => ({ title: j.title, company: j.institution, where: [j.location, j.deadline ? "prazo " + j.deadline : ""].filter(Boolean).join(" · "), url: j.url }))) +
            `<div class="dim">Fonte: CuratorSearch</div>`; } },
      { name: "DevITjobs UK", desc: "Empregos de informática no Reino Unido com salário à mostra, grátis.", btn: "Ver vagas UK",
        ativar: async () => { const ctl = new AbortController();
          const t = setTimeout(() => ctl.abort(), 20000);
          let texto;
          try { const r = await fetch("https://devitjobs.uk/job_feed.xml", { signal: ctl.signal });
            if (!r.ok) throw new Error("A fonte respondeu com erro (" + r.status + "). Tenta outra vez.");
            texto = await r.text();
          } finally { clearTimeout(t); }
          const campo = (bloco, tag) => { const m = new RegExp("<" + tag + ">(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</" + tag + ">").exec(bloco); return m ? m[1].trim() : ""; };
          const blocos = texto.split("<job ").slice(1, 6);
          const jobs = blocos.map((b) => ({ title: campo(b, "title"), company: campo(b, "company"),
            where: [campo(b, "city"), campo(b, "salary")].filter(Boolean).join(" · "), url: campo(b, "link") }));
          return jobList(jobs) + `<div class="dim">Fonte: DevITjobs UK</div>`; } },
    ], "name"),
  },
  {
    id: "machine-learning", name: "Machine Learning", ico: "🤖", desc: "Inteligência artificial — modelos, preços e notícias",
    cards: sortAZ([
      { name: "Modelfax", desc: "Compare preços e tamanhos dos modelos de IA mais conhecidos, grátis.", btn: "Ver modelos",
        ativar: async () => { const d = await fetchJSON("https://bytebrujo.github.io/modelfax/data/openai.json");
          const estado = { deprecated: "descontinuado", retired: "aposentado", active: "ativo", preview: "em teste", available: "disponível" };
          return (d.models || []).slice(0, 4).map((m) =>
            `<div class="def"><strong>${esc(m.display_name)}</strong> · ${esc(estado[m.status] || m.status)}<br>Memória de conversa: ${fmt(m.context_window, 0)} · preço: US$ ${fmt(m.pricing?.input_per_mtok)} / US$ ${fmt(m.pricing?.output_per_mtok)} por milhão de palavras (entrada/saída)</div>`).join("") +
            `<div class="dim">Modelos da OpenAI, atualizado todos os dias · fonte Modelfax</div>`; } },
      { name: "Not Human Search", desc: "Encontre ferramentas e serviços novos na internet pelo tema, grátis.", btn: "Buscar vídeo",
        ativar: async () => { const d = await fetchJSON("https://nothumansearch.ai/api/v1/search?q=video");
          return `<div class="big">${fmt(d.total, 0)} ferramentas de vídeo</div>` +
            (d.results || []).slice(0, 4).map((x) =>
              `<div class="def"><strong>${esc(String(x.name || "").replace(/&amp;/g, "&").slice(0, 70))}</strong> · nota ${esc(x.agentic_score)}<br><span class="dim">${esc(String(x.description || "").slice(0, 140))}…</span><br><a href="${esc(x.url)}" target="_blank" rel="noopener">ver ferramenta</a></div>`).join("") +
            `<div class="dim">Fonte: Not Human Search</div>`; } },
      { name: "ParalonCloud", desc: "Quanto custa alugar uma placa potente por hora, atualizado e grátis.", btn: "Ver preços",
        ativar: async () => { const d = await fetchJSON("https://paraloncloud.com/pricing-api/offers");
          const livres = (d.offers || []).filter((o) => o.in_stock).sort((a, b) => a.price_per_gpu_hour_usd - b.price_per_gpu_hour_usd).slice(0, 4);
          return `<div class="big">Placas livres agora</div>` +
            livres.map((o) => `<div class="def"><strong>${esc(o.name)}</strong> · ${esc(o.vram_gb)} GB de memória · <strong>US$ ${fmt(o.price_per_gpu_hour_usd)}/hora</strong> · <a href="${esc(o.url)}" target="_blank" rel="noopener">ver oferta</a></div>`).join("") +
            `<div class="dim">Preços da ParalonCloud, atualizados a cada meio minuto</div>`; } },
      { name: "QuelLLM", desc: "Modelos de IA livres para o seu computador e a memória que pedem, grátis.", btn: "Ver modelos abertos",
        ativar: async () => { const d = await fetchJSON("https://quelllm.fr/api/models.json");
          return `<div class="big">${fmt(d.count, 0)} modelos abertos</div>` +
            (d.models || []).slice(0, 4).map((m) =>
              `<div class="def"><strong>${esc(m.name)}</strong> · licença ${esc(m.license)}<br>Memória pedida: cerca de ${esc(m.vram?.q4)} GB (versão leve) · conversa até ${fmt(m.ctx, 0)}</div>`).join("") +
            `<div class="dim">Atualizado em ${esc(d.lastUpdated)} · dados CC BY 4.0, fonte <a href="https://quelllm.fr" target="_blank" rel="noopener">QuelLLM</a></div>`; } },
      { name: "TensorFeed", desc: "As manchetes mais novas do mundo da inteligência artificial, grátis.", btn: "Ver manchetes",
        ativar: async () => { const d = await fetchJSON("https://tensorfeed.ai/api/news?limit=4");
          return (d.articles || []).map((a) =>
            `<div class="def"><strong>${esc(a.title)}</strong><br><span class="dim">${esc(a.source)} · ${esc(String(a.publishedAt || "").slice(0, 10))}</span><br><a href="${esc(a.url)}" target="_blank" rel="noopener">ler notícia</a></div>`).join("") +
            `<div class="dim">Fonte: TensorFeed</div>`; } },
    ], "name"),
  },
  {
    id: "music", name: "Music", ico: "🎵", desc: "Música — rádios, mixes e acordes",
    cards: sortAZ([
      { name: "Hearthis", desc: "Descubra mixes de DJs e faixas recentes, grátis.", btn: "Ver mixes novos",
        ativar: async () => { const d = await fetchJSON("https://api-v2.hearthis.at/feed/?page=1&count=4&type=popular");
          return (Array.isArray(d) ? d : []).map((x) =>
            `<div class="def"><strong>${esc(String(x.title || "").slice(0, 80))}</strong><br><span class="dim">${esc(x.user?.username || "")} · ${esc(x.genre || "")} · ${fmt((Number(x.duration) || 0) / 60, 0)} min</span><br><a href="${esc(x.permalink_url)}" target="_blank" rel="noopener">ouvir</a></div>`).join("") +
            `<div class="dim">Fonte: Hearthis</div>`; } },
      { name: "ListenBrainz", desc: "Veja quem a comunidade mais ouve, grátis e atualizado.", btn: "Ver mais ouvidos",
        ativar: async () => { const d = await fetchJSON("https://api.listenbrainz.org/1/stats/sitewide/artists?count=5");
          return `<div class="big">Artistas mais ouvidos de sempre</div>` +
            (d.payload?.artists || []).map((a, i) =>
              `<div class="def"><strong>${i + 1}. ${esc(a.artist_name)}</strong> · ${fmt(a.listen_count, 0)} audições</div>`).join("") +
            `<div class="dim">Contagem da comunidade ListenBrainz</div>`; } },
      { name: "Open Guitar Chords", desc: "Veja como fazer cada acorde no violão, grátis e com os dedos.", btn: "Ver acordes",
        ativar: async () => { const d = await fetchJSON("https://openguitarchords.com/data/chords.json");
          const queridos = ["C", "G", "Am", "F"];
          const escolhidos = queridos.map((s) => (d.chords || []).find((c) => c.symbol === s)).filter(Boolean);
          return escolhidos.map((c) =>
            `<div class="def"><strong>${esc(c.symbol)}</strong> (${esc(c.name)}) · notas ${esc((c.notes || []).join(" "))}<br>Casas por corda: <strong>${esc((c.frets || []).join(" "))}</strong> · dedos: ${esc((c.fingers || []).join(" "))}</div>`).join("") +
            `<div class="dim">0 = corda solta · x = não toca · dedos: 1 indicador, 2 médio, 3 anelar · fonte Open Guitar Chords</div>`; } },
      { name: "Radio Browser", desc: "Ouça rádios de Portugal e de outros países, grátis e direto daqui.", btn: "Ouvir rádios PT",
        ativar: async () => { const d = await fetchJSON("https://de1.api.radio-browser.info/json/stations/bycountry/portugal?order=votes&reverse=true&limit=4&hidebroken=true");
          return (Array.isArray(d) ? d : []).map((s) =>
            `<div class="def"><strong>${esc(s.name)}</strong> <span class="dim">${esc(s.state || "")} · ${esc(s.codec)} ${esc(s.bitrate)} kbps</span><br><audio controls preload="none" src="${esc(s.url_resolved)}"></audio></div>`).join("") +
            `<div class="dim">Fonte: Radio Browser</div>`; } },
    ], "name"),
  },
  {
    id: "news", name: "News", ico: "📰", desc: "Notícias — espaço e lançamentos",
    cards: sortAZ([
      { name: "Spaceflight News", desc: "Lançamentos, foguetes e missões espaciais nas notícias mais novas, grátis.", btn: "Ver notícias do espaço",
        ativar: async () => { const d = await fetchJSON("https://api.spaceflightnewsapi.net/v4/articles/?limit=3");
          const lista = d.results || [];
          const foto = lista[0]?.image_url ? `<img class="deck-img" src="${esc(lista[0].image_url)}" alt="Notícia do espaço">` : "";
          return foto + lista.map((a) =>
            `<div class="def"><strong>${esc(a.title)}</strong><br><span class="dim">${esc(a.news_site)} · ${esc(String(a.published_at || "").slice(0, 10))}</span><br>${esc(String(a.summary || "").slice(0, 160))}…<br><a href="${esc(a.url)}" target="_blank" rel="noopener">ler notícia</a></div>`).join("") +
            `<div class="dim">Fonte: Spaceflight News</div>`; } },
    ], "name"),
  },
];
/* Lotes 9-10 — garimpados e testados ao vivo em 26-27/12/2026 */
const LOTES_09_10 = [
  {
    id: "open-data", name: "Open Data", ico: "🗂️", desc: "Dados abertos — Portugal, Nobel, história e países",
    cards: sortAZ([
      { name: "hexplace", desc: "Portugal vila a vila, grátis: clima, habitantes e o que há a pé em Castelo Branco.", btn: "Ver Castelo Branco",
        ativar: async () => { const d = await fetchJSON("https://hexplace.org/api/v1/portugal/towns/castelo-branco");
          const t = d.town || {}, v = d.values || {};
          return `<div class="big">${esc(t.name)} — ${fmt(t.population, 0)} habitantes</div>` +
            `<div class="def">Máximas: janeiro ${fmt(v.jan_high, 1)} °C · julho ${fmt(v.jul_high, 1)} °C · cerca de ${fmt(v.hot_days, 0)} dias por ano acima de 35 °C<br>` +
            `A pé: ${esc(v.cafes_walk)} cafés, ${esc(v.restaurants_walk)} restaurantes, ${esc(v.schools_walk)} escolas · hospital a ${fmt(v.hospital_km, 2)} km · aeroporto a ${fmt(v.airport_km, 0)} km</div>` +
            `<div class="dim">Dados: <a href="${esc(t.url)}" target="_blank" rel="noopener">hexplace</a> (CC BY 4.0)</div>`; } },
      { name: "Microlink", desc: "Prévia de link, grátis: título, resumo e imagem de uma página sem a abrir (exemplo: Wikipédia).", btn: "Ver prévia",
        ativar: async () => { const d = await fetchJSON("https://api.microlink.io?url=" + encodeURIComponent("https://www.wikipedia.org"));
          const p = d.data || {};
          const img = p.image && p.image.url ? `<img class="deck-img" src="${esc(p.image.url)}" alt="">` : "";
          return `${img}<div class="big">${esc(p.title || "Sem título")}</div><div class="def">${esc((p.description || "").slice(0, 280))}</div>` +
            `<div class="dim">${esc(p.publisher || "")} · <a href="${esc(p.url || "https://www.wikipedia.org")}" target="_blank" rel="noopener">abrir página</a> · fonte Microlink</div>`; } },
      { name: "Nobel Prize", desc: "Prémios Nobel, grátis: quem ganhou, em que ano e por que motivo, desde 1901 (texto em inglês).", btn: "Sortear um Nobel",
        ativar: async () => { const off = Math.floor(Math.random() * 688);
          const d = await fetchJSON("https://api.nobelprize.org/2.1/nobelPrizes?limit=1&offset=" + off);
          const p = (d.nobelPrizes || [])[0] || {}, l = (p.laureates || [])[0] || {};
          const cat = { Chemistry: "Química", Physics: "Física", "Physiology or Medicine": "Medicina", Literature: "Literatura", Peace: "Paz", "Economic Sciences": "Economia" }[p.category && p.category.en] || (p.category && p.category.en) || "";
          return `<div class="big">Nobel de ${esc(cat)} ${esc(p.awardYear)}</div>` +
            `<div class="def"><strong>${esc(l.knownName && l.knownName.en)}</strong><br>${esc(l.motivation && l.motivation.en)}</div>` +
            `<div class="dim">Motivo em inglês · fonte Nobel Prize</div>`; } },
      { name: "ProductGuru", desc: "Código de barras, grátis: descobre o produto e se foi recolhido por segurança (exemplo incluído).", btn: "Ver exemplo",
        ativar: async () => { const d = await fetchJSON("https://myproduct.guru/lookup/4006381333931.json");
          return `<div class="big">${esc(d.name)}</div>` +
            `<div class="def">Código ${esc(d.ean)} · categoria ${esc(d.category_name)}<br>${d.recall_count ? "⚠️ Avisos de recolha: " + esc(d.recall_count) : "✅ Sem avisos de recolha registados"} (verificado em ${esc(d.recall_checked_on || d.checked_at)})</div>` +
            `<div class="dim"><a href="${esc(d.web_url)}" target="_blank" rel="noopener">Data: ProductGuru</a> · dados de produto dos contribuidores do Open Food Facts (ODbL)</div>`; } },
      { name: "repairinfo", desc: "Dá para consertar? grátis: nota europeia de reparação dos telemóveis mais bem classificados.", btn: "Ver os melhores",
        ativar: async () => { const d = await fetchJSON("https://www.repairinfo.app/api/v1/top?category=smartphones");
          const top = (d.results || []).slice(0, 5).map((x) =>
            `<div class="def"><strong>${esc(x.name)}</strong> · nota ${fmt(x.score, 1)} · classe ${esc(x.repairabilityClass)}<br><span class="dim">atualizações até ${esc(x.updatesUntilYear)} · bateria ${x.replaceableBattery ? "substituível" : "não substituível"}</span></div>`).join("");
          return `<div class="big">Telemóveis mais reparáveis</div>${top}` +
            `<div class="dim">Valores declarados pelos fabricantes (registo europeu EPREL e índice francês) · fonte repairinfo.app</div>`; } },
      { name: "SlashYear", desc: "Neste dia na História, grátis: o que aconteceu nesta data em séculos passados (texto em inglês).", btn: "Ver este dia",
        ativar: async () => { const meses = ["january","february","march","april","may","june","july","august","september","october","november","december"];
          const hoje = new Date();
          const d = await fetchJSON("https://slashyear.com/api/date/" + meses[hoje.getMonth()] + "-" + hoje.getDate() + ".json");
          const itens = ((d.groups || [])[0] && d.groups[0].items || []).slice(0, 4).map((x) =>
            `<div class="def"><strong>${esc(x.year_label)}</strong> — ${esc(x.text)}</div>`).join("");
          return `<div class="big">${esc(hoje.getDate())}/${esc(hoje.getMonth() + 1)} na História</div>${itens}` +
            `<div class="dim">Factos em inglês, com fonte na Wikipédia · fonte SlashYear</div>`; } },
      { name: "Statistics of the World", desc: "Países em números, grátis: Portugal, Espanha e Brasil lado a lado.", btn: "Comparar países",
        ativar: async () => { const paises = [["PRT", "Portugal"], ["ESP", "Espanha"], ["BRA", "Brasil"]];
          const dados = await Promise.all(paises.map(([c]) => fetchJSON("https://statisticsoftheworld.com/api/v1/countries/" + c)));
          const linhas = dados.map((d, i) => {
            const ind = d.indicators || [];
            const pib = ind.find((x) => x.id === "NY.GDP.PCAP.KD") || {};
            const vida = ind.find((x) => x.id === "WHO.LIFE_EXP") || {};
            return `<div class="def"><strong>${esc(paises[i][1])}</strong> · capital ${esc(d.country && d.country.capitalCity)}<br>` +
              `<span class="dim">PIB por pessoa US$ ${fmt(pib.value, 0)} (${esc(pib.year)}) · esperança de vida ${fmt(vida.value, 1)} anos (${esc(vida.year)})</span></div>`;
          }).join("");
          return `<div class="big">Portugal × Espanha × Brasil</div>${linhas}` +
            `<div class="dim">Indicadores do Banco Mundial e da OMS · fonte Statistics of the World</div>`; } },
      { name: "w14n", desc: "Brasil no mapa, grátis: coordenadas de municípios brasileiros (exemplo: Sorriso, MT).", btn: "Ver Sorriso/MT",
        ativar: async () => { const d = await fetchJSON("https://api.w14n.dev/v1/geo/municipality?name=Sorriso&state=MT");
          const m = d.data || {};
          return `<div class="big">${esc(m.name)}/${esc(m.state)}</div>` +
            `<div class="def">Latitude ${fmt(m.lat, 4)} · longitude ${fmt(m.lng, 4)}<br>Código IBGE ${esc(m.ibge_code)}</div>` +
            `<div class="dim">Fonte: IBGE e OpenStreetMap/GeoNames, via w14n</div>`; } },
    ], "name"),
  },
  {
    id: "personality", name: "Personality", ico: "🧠", desc: "Personalidade — filosofia do dia e perfis",
    cards: sortAZ([
      { name: "Personality.fyi", desc: "Tipos de personalidade, grátis: um dos 16 perfis, com pontos fortes e lados difíceis (texto em inglês).", btn: "Sortear perfil",
        ativar: async () => { const codigos = ["INTJ","INTP","ENTJ","ENTP","INFJ","INFP","ENFJ","ENFP","ISTJ","ISFJ","ESTJ","ESFJ","ISTP","ISFP","ESTP","ESFP"];
          const c = codigos[Math.floor(Math.random() * codigos.length)];
          const d = await fetchJSON("https://personality.fyi/api/v1/types/" + c);
          return `<div class="big">${esc(d.code)} — ${esc(d.name)}</div>` +
            `<div class="def">${esc(d.cognitive)}<br><strong>Pontos fortes:</strong> ${esc((d.strengths || []).join(", "))}<br><strong>Lados difíceis:</strong> ${esc((d.shadow || []).join(", "))}</div>` +
            `<div class="dim">Texto em inglês · fonte Personality.fyi</div>`; } },
      { name: "Sagius", desc: "Filosofia do dia, grátis: uma frase de um pensador, em português, todos os dias.", btn: "Ver frase do dia",
        ativar: async () => { const d = await fetchJSON("https://sagius.app/api/v1/quote-of-the-day?lang=pt");
          const q = d.quote || {};
          return `<div class="def" style="font-size:18px">“${esc(q.text)}”</div>` +
            `<div class="dim">— ${esc(q.author)} · <a href="https://sagius.app" target="_blank" rel="noopener">Quotes by Sagius</a></div>`; } },
    ], "name"),
  },
  {
    id: "phone", name: "Phone", ico: "📞", desc: "Telefone — de onde é um número",
    cards: sortAZ([
      { name: "prefixkit", desc: "De onde é este número? grátis: país, cidade e tipo de um número de telefone (exemplo de Lisboa).", btn: "Ver exemplo",
        ativar: async () => { const d = await fetchJSON("https://prefixkit.com/api/v1/phone?number=%2B351210000000");
          const tipo = { fixed: "fixo", mobile: "móvel" }[d.type] || d.type;
          const lugar = { Lisbon: "Lisboa" }[d.place] || d.place;
          return `<div class="big">${esc(d.international)}</div>` +
            `<div class="def">${d.valid ? "✅ Número válido" : "❌ Número inválido"} · ${esc(d.country && d.country.name)} · ${esc(tipo)}${lugar ? " · " + esc(lugar) : ""}</div>` +
            `<div class="dim">Só identifica o prefixo, não a pessoa · fonte prefixkit</div>`; } },
    ], "name"),
  },
  {
    id: "photography", name: "Photography", ico: "📷", desc: "Fotografia — tamanhos para redes sociais",
    cards: sortAZ([
      { name: "CropDen", desc: "Tamanhos de imagem para redes sociais, grátis: posts, stories, capas e miniaturas no tamanho certo.", btn: "Ver tamanhos",
        ativar: async () => { const d = await fetchJSON("https://cropden.com/data/social-media-image-sizes.json");
          const nomes = { "instagram-post": "Post do Instagram", "instagram-story": "Story do Instagram", "youtube-thumbnail": "Miniatura do YouTube", "youtube-shorts": "Shorts do YouTube", "tiktok-video": "Vídeo do TikTok", "facebook-cover": "Capa do Facebook" };
          const linhas = (d.groups || []).filter((g) => nomes[g.id]).map((g) => {
            const s = (g.sizes || []).find((x) => x.recommended) || (g.sizes || [])[0] || {};
            return `<div class="def"><strong>${esc(nomes[g.id])}</strong>: ${esc(s.width)} × ${esc(s.height)} px${s.ratio ? " (" + esc(s.ratio) + ")" : ""}</div>`;
          }).join("");
          return `<div class="big">Tamanhos recomendados</div>${linhas}` +
            `<div class="dim">Dados CropDen, CC BY 4.0</div>`; } },
    ], "name"),
  },
  {
    id: "programming", name: "Programming", ico: "💻", desc: "Programação — dicas passo a passo",
    cards: sortAZ([
      { name: "LeekCF Hinter", desc: "Dicas para problemas de programação, grátis: exemplo do Codeforces, uma dica de cada vez.", btn: "Ver dicas",
        ativar: async () => { const d = await fetchJSON("https://leekcf-hinter-api.leekcf.workers.dev/v1/problems/1061/A/hints?client=canivete-suico/1.0");
          const p = d.problem || {};
          const dicas = (d.hints || []).map((h, i) =>
            `<div class="def"><strong>Dica ${i + 1}:</strong> ${esc(String(h.content || "").replace(/\$/g, "").slice(0, 320))}</div>`).join("");
          return `<div class="big">Problema ${esc(p.contestId)}${esc(p.index)} — ${esc(p.name)}</div>${dicas}` +
            `<div class="dim">Dicas em inglês, podem ter erros e só existem depois da prova terminar · fonte LeekCF Hinter</div>`; } },
    ], "name"),
  },
  {
    id: "science-math", name: "Science & Math", ico: "🔬", desc: "Ciência e matemática — Lua, planetas, espécies e contas",
    cards: sortAZ([
      { name: "Astroletra", desc: "Lua de hoje, grátis: a fase, quanto está iluminada e a próxima lua nova ou cheia.", btn: "Ver a Lua",
        ativar: async () => { const d = await fetchJSON("https://api.astroletra.com/api/v1/cielo?tz=Europe/Madrid");
          const m = d.moon || {}, n = d.next_lunation || {};
          const fases = { "New Moon": "lua nova", "Waxing Crescent": "crescente", "First Quarter": "quarto crescente", "Waxing Gibbous": "gibosa crescente", "Full Moon": "lua cheia", "Waning Gibbous": "gibosa minguante", "Last Quarter": "quarto minguante", "Waning Crescent": "minguante" };
          const prox = n.phase === "new" ? "lua nova" : n.phase === "full" ? "lua cheia" : n.phase;
          return `<div class="big">🌙 Lua ${esc(fases[m.phase] || m.phase)} — ${fmt((m.illumination || 0) * 100, 0)}% iluminada</div>` +
            `<div class="def">Próxima ${esc(prox)}: ${esc(n.date_local)}</div>` +
            `<div class="dim">Dados de <a href="https://astroletra.com" target="_blank" rel="noopener">Astroletra</a> (CC BY 4.0)</div>`; } },
      { name: "AuroraOval", desc: "Aurora esta noite, grátis: chance de ver auroras hoje em Tromsø, na Noruega.", btn: "Ver esta noite",
        ativar: async () => { const d = await fetchJSON("https://auroraoval.com/api/v1/tonight?q=Tromso");
          const vereditos = { "WATCH HORIZON": "vale a pena olhar para o horizonte", CLOUDY: "nublado demais", "GO OUT": "sai para ver", "STAY HOME": "melhor ficar em casa" };
          return `<div class="big">Tromsø: nota ${esc(d.tonight_score_0_100)}/100</div>` +
            `<div class="def">${esc(vereditos[d.verdict] || d.verdict)} · nuvens ${esc(d.tonight_cloud_cover_pct)}% no melhor período<br>Atividade mínima necessária (Kp): ${fmt(d.min_kp_required, 1)}</div>` +
            `<div class="dim">Fonte: AuroraOval</div>`; } },
      { name: "Chempirical", desc: "Procurar substâncias, grátis: fórmula e dados básicos (exemplo: cafeína).", btn: "Ver cafeína",
        ativar: async () => { const d = await fetchJSON("https://chempirical.com/api/molecules?q=caffeine&limit=3");
          const m = (d.results || [])[0] || {};
          return `<div class="big">Cafeína — ${esc(m.formula)}</div>` +
            `<div class="def">Massa molar ${fmt(m.molarMass, 2)} g/mol${m.meltingPoint ? " · funde a " + esc(m.meltingPoint.text) : ""}${m.boilingPoint ? " · ferve a " + esc(m.boilingPoint.text) : ""}</div>` +
            `<div class="dim">Só dados básicos, sem instruções de uso · fonte Chempirical</div>`; } },
      { name: "CosmoDex", desc: "Explorar o espaço, grátis: Terra e Marte lado a lado.", btn: "Comparar planetas",
        ativar: async () => { const d = await fetchJSON("https://cosmodex.nuttakul-sv.workers.dev/v1/compare?ids=earth,mars");
          const nomes = { Earth: "Terra", Mars: "Marte" };
          const linhas = (d.objects || []).map((o) =>
            `<div class="def"><strong>${esc(nomes[o.name] || o.name)}</strong> · raio ${fmt(o.radius && o.radius.value, 0)} km · gravidade ${fmt(o.gravity && o.gravity.value, 1)} m/s²<br>` +
            `<span class="dim">dia de ${fmt(o.day && o.day.value, 2)} h · ano de ${fmt(o.year && o.year.value, 1)} dias</span></div>`).join("");
          return `<div class="big">Terra × Marte</div>${linhas}<div class="dim">Fonte: CosmoDex</div>`; } },
      { name: "Europe PMC", desc: "Estudos de saúde, grátis: títulos, autores e ano de estudos científicos (busca em inglês).", btn: "Ver estudos",
        ativar: async () => { const d = await fetchJSON("https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=cancer&format=json&pageSize=3");
          const lista = ((d.resultList && d.resultList.result) || []).map((x) =>
            `<div class="def"><strong>${esc(String(x.title || "").slice(0, 140))}</strong><br><span class="dim">${esc(x.authorString)} · ${esc(x.journalTitle)} · ${esc(x.pubYear)}</span></div>`).join("");
          return `<div class="big">${fmt(d.hitCount, 0)} estudos sobre «cancer»</div>${lista}` +
            `<div class="dim">Informação científica, não é conselho médico · fonte Europe PMC</div>`; } },
      { name: "iNaturalist", desc: "Que animal ou planta é este? grátis: espécie, foto e observações (exemplo: raposa).", btn: "Ver raposa",
        ativar: async () => { const d = await fetchJSON("https://api.inaturalist.org/v1/taxa/autocomplete?q=raposa&per_page=3");
          const t = (d.results || [])[0] || {}, foto = t.default_photo || {};
          const img = foto.medium_url ? `<img class="deck-img" src="${esc(foto.medium_url)}" alt="${esc(t.name)}">` : "";
          return `${img}<div class="big"><em>${esc(t.name)}</em></div>` +
            `<div class="def">${esc(t.preferred_common_name || "")} · observada ${fmt(t.observations_count, 0)} vezes</div>` +
            `<div class="dim">Foto: ${esc(foto.attribution || "")} · fonte iNaturalist</div>`; } },
      { name: "MathJS", desc: "Calculadora de expressões, grátis: contas difíceis resolvidas na hora (exemplo incluído).", btn: "Fazer a conta",
        ativar: async () => { const expr = "sqrt(144) + 2^5 + 15% * 200";
          const d = await fetchJSON("https://api.mathjs.org/v4/?expr=" + encodeURIComponent(expr));
          return `<div class="big">${esc(expr)} = ${esc(d)}</div>` +
            `<div class="dim">Raiz, potência e percentagem numa conta só · fonte MathJS</div>`; } },
      { name: "Toolalize", desc: "Converter medidas, grátis: centímetros para polegadas e muito mais (exemplo incluído).", btn: "Converter",
        ativar: async () => { const [a, b] = await Promise.all([
            fetchJSON("https://toolalize.com/api/convert?value=10&from=cm&to=in"),
            fetchJSON("https://toolalize.com/api/convert?value=70&from=kg&to=lb")]);
          return `<div class="big">10 cm = ${fmt(a.result, 2)} polegadas</div>` +
            `<div class="def">70 kg = ${fmt(b.result, 1)} libras</div>` +
            `<div class="dim">Crédito: <a href="https://toolalize.com" target="_blank" rel="noopener">toolalize.com</a></div>`; } },
    ], "name"),
  },
  {
    id: "security", name: "Security", ico: "🛡️", desc: "Segurança — só consulta defensiva: o que atualizar e proteger",
    cards: sortAZ([
      { name: "DefenceLevel", desc: "Nível de ameaça digital de hoje, grátis: numa escala simples, com o que fazer.", btn: "Ver nível de hoje",
        ativar: async () => { const d = await fetchJSON("https://defencelevel.com/api/status?lang=en");
          const frases = { "Substantial risk": "risco considerável — se usa os produtos sob ataque, atualize-os já" };
          return `<div class="big">Nível ${esc(d.defcon)} de 5</div>` +
            `<div class="def">${esc(frases[d.label] || d.label)}<br>Falhas exploradas em observação: ${esc(d.exploited)}</div>` +
            `<div class="dim">Atualizado em ${esc(String(d.updated_at || "").slice(0, 16).replace("T", " "))} UTC · <a href="https://defencelevel.com" target="_blank" rel="noopener">DefenceLevel</a> (CC BY 4.0)</div>`; } },
      { name: "EPSS", desc: "Risco de uma falha ser explorada, grátis: a chance de um código conhecido ser usado em ataques (exemplo incluído).", btn: "Ver risco",
        ativar: async () => { const d = await fetchJSON("https://api.first.org/data/v1/epss?cve=CVE-2021-44228");
          const x = (d.data || [])[0] || {};
          const pct = Number(x.epss || 0) * 100;
          const leitura = pct >= 90 ? "quase certo que é explorada — atualize já" : pct >= 10 ? "risco real — atualize em breve" : "pouco provável, mas mantenha atualizado";
          return `<div class="big">${esc(x.cve)}: ${fmt(pct, pct >= 99 ? 2 : 1)}%</div>` +
            `<div class="def">${esc(leitura)}</div>` +
            `<div class="dim">Dados de ${esc(x.date)} · fonte EPSS (FIRST)</div>`; } },
      { name: "Fencer Intel", desc: "Falhas críticas recentes, grátis: as mais graves divulgadas agora, para saber o que atualizar primeiro.", btn: "Ver falhas",
        ativar: async () => { const d = await fetchJSON("https://intel.fencer.dev/api/v1/entries?filter=critical&limit=5");
          const lista = (d.entries || []).slice(0, 3).map((x) =>
            `<div class="def"><strong>${esc(x.id)}</strong> · gravidade ${esc(x.severity)} (${fmt(x.cvss && x.cvss.score, 1)})<br><span class="dim">${esc(String(x.title || "").slice(0, 110))} · ${esc(String(x.listed || x.published || "").slice(0, 10))}</span></div>`).join("");
          return `<div class="big">Atualize primeiro isto</div>${lista}` +
            `<div class="dim">Títulos em inglês, resumidos · fonte Fencer Intel</div>`; } },
      { name: "IPLogs", desc: "Este endereço é uma VPN? grátis: veja se um endereço de internet parece VPN, proxy ou rede normal (exemplo incluído).", btn: "Ver exemplo",
        ativar: async () => { const d = await fetchJSON("https://iplogs.com/v1/check/8.8.8.8");
          const info = d.ip_info || {};
          const vereditos = { clean: "✅ limpo, rede normal", suspicious: "⚠️ suspeito", vpn: "provável VPN" };
          return `<div class="big">8.8.8.8 — ${esc(vereditos[d.verdict] || d.verdict)}</div>` +
            `<div class="def">Pontuação de risco ${esc(d.score)} · rede ${esc(info.org)} · ${esc(info.country)}</div>` +
            `<div class="dim">O endereço consultado é enviado ao serviço · fonte IPLogs</div>`; } },
      { name: "OSV", desc: "Consultar uma falha conhecida, grátis: o que é e qual a correção indicada (exemplo incluído).", btn: "Ver falha",
        ativar: async () => { const d = await fetchJSON("https://api.osv.dev/v1/vulns/GHSA-jf85-cpcp-j695");
          const rec = /Recommendation\s*\n?\s*([^\n]+)/.exec(d.details || "");
          return `<div class="big">${esc(d.summary)}</div>` +
            `<div class="def">Código ${esc(d.id)}${d.aliases && d.aliases[0] ? " · " + esc(d.aliases[0]) : ""}<br>Correção indicada: ${esc(rec ? rec[1] : "ver a página da falha")}</div>` +
            `<div class="dim">Só leitura, sem passos de exploração · fonte OSV</div>`; } },
      { name: "SecureXcel", desc: "O meu site está bem protegido? grátis: certificado válido e email protegido (exemplo incluído).", btn: "Ver exemplo",
        ativar: async () => { const [s, m] = await Promise.all([
            fetchJSON("https://securexcel.com/api/v1/ssl?domain=example.com"),
            fetchJSON("https://securexcel.com/api/v1/dmarc?domain=example.com")]);
          const ssl = s.result || {}, dm = m.result || {};
          const cert = ssl.answered ? (ssl.trusted ? "✅ válido" : "⚠️ não confiável") + ", expira em " + String(ssl.not_after || "").slice(0, 10) + " (" + ssl.days_left + " dias)" : "sem resposta — não quer dizer problema";
          const email = dm.answered ? (dm.published ? "✅ protegido (regra: " + dm.policy + ")" : "⚠️ sem proteção publicada") : "sem resposta — não quer dizer problema";
          return `<div class="big">example.com</div>` +
            `<div class="def">Certificado: ${esc(cert)}<br>Email: ${esc(email)}</div>` +
            `<div class="dim">Use só em domínios seus ou sob a sua responsabilidade · fonte SecureXcel</div>`; } },
      { name: "Who Got Hacked", desc: "Esta empresa já sofreu um vazamento? grátis: registo público de vazamentos de dados (exemplo: Adobe).", btn: "Ver Adobe",
        ativar: async () => { const d = await fetchJSON("https://whogothacked.com/api/v1/search?q=adobe&limit=3");
          const x = (d.results || [])[0] || {};
          const fonte = x.latestIncident && x.latestIncident.sources && x.latestIncident.sources[0];
          return `<div class="big">${esc(x.name)}: ${esc(x.incidentCount)} incidente(s)</div>` +
            `<div class="def">Maior registo: ${fmt(x.affectedMax, 0)} contas · primeiro registo em ${esc(x.latestReported)}<br>` +
            `Não encontrar registo não quer dizer que nunca houve vazamento.</div>` +
            `<div class="dim">${fonte ? "Fonte: " + esc(fonte.sourceName) + " · " : ""}<a href="${esc(x.url)}" target="_blank" rel="noopener">ver registo</a> · Who Got Hacked</div>`; } },
    ], "name"),
  },
  {
    id: "shopping", name: "Shopping", ico: "🛒", desc: "Compras — preço por quilo, descontos e taxas",
    cards: sortAZ([
      { name: "CheckedPromo", desc: "Códigos de desconto verificados, grátis: com a data da última verificação (sobretudo alojamento e ferramentas digitais).", btn: "Ver códigos",
        ativar: async () => { const d = await fetchJSON("https://checkedpromo.com/api/v1/search?q=hosting&limit=3");
          const lista = (d.merchants || []).slice(0, 3).map((m) => {
            const o = (m.offers || [])[0] || {};
            return `<div class="def"><strong>${esc(m.name)}</strong> · código <strong>${esc(o.code)}</strong><br><span class="dim">${esc(String(o.title || "").slice(0, 110))} · verificado em ${esc(String(o.lastCheckedAt || "").slice(0, 10))}</span></div>`;
          }).join("");
          return `<div class="big">Descontos verificados</div>${lista}` +
            `<div class="dim">Códigos podem deixar de funcionar · fonte <a href="https://checkedpromo.com" target="_blank" rel="noopener">CheckedPromo</a></div>`; } },
      { name: "SellersCalc", desc: "Quanto fica a plataforma? grátis: taxas que plataformas de venda cobram a quem vende (exemplo: Etsy).", btn: "Ver taxas da Etsy",
        ativar: async () => { const d = await fetchJSON("https://www.sellerscalc.com/data/fees/etsy.json");
          const nomes = { "Transaction fee": "taxa de transação", "Payment processing": "processamento de pagamento", "Payment fixed fee": "taxa fixa de pagamento", "Listing fee": "taxa por anúncio" };
          const lista = (d.fees || []).slice(0, 5).map((f) =>
            `<div class="def"><strong>${esc(nomes[f.label] || f.label)}</strong>: ${f.type === "percent" ? fmt(f.value, 1) + "%" : "US$ " + fmt(f.value)}</div>`).join("");
          return `<div class="big">Etsy — taxas de quem vende</div>${lista}` +
            `<div class="dim">Taxas dos EUA, revistas em ${esc(d.lastReviewed)} — confirme na fonte oficial antes de decidir · Fee data by <a href="https://www.sellerscalc.com" target="_blank" rel="noopener">SellersCalc</a> (CC BY 4.0)</div>`; } },
      { name: "UnitPrice", desc: "Qual embalagem compensa mais? grátis: compare dois preços pelo peso ou volume (exemplo incluído).", btn: "Comparar",
        ativar: async () => { const d = await fetchJSON("https://unitprice.nuttakul-sv.workers.dev/v1/compare?offer=3@750g&offer=3.80@1kg");
          const ofertas = (d.offers || []).map((o) =>
            `<div class="def">Opção ${esc(o.label)}: ${fmt(o.total)} por ${esc(o.size_per_item)} ${esc(o.unit)} → <strong>${fmt(o.unit_price)}/${esc(d.per)}</strong>${o.cheapest ? " ✅ compensa" : ""}</div>`).join("");
          return `<div class="big">A opção ${esc((d.cheapest || [])[0])} sai ${fmt(d.savings && d.savings.percent, 0)}% mais barata por ${esc(d.per)}</div>${ofertas}` +
            `<div class="dim">Fonte: UnitPrice</div>`; } },
    ], "name"),
  },
];
/* Lotes 11-12 — garimpados e testados ao vivo em 26-27/12/2026 */
const LOTES_11_12 = [
  {
    id: "social", name: "Social", ico: "💬", desc: "Redes sociais — pessoas e comunidades",
    cards: sortAZ([
      { name: "Bluesky", desc: "Encontra pessoas no Bluesky pelo nome. Grátis.", btn: "Procurar pessoas",
        ativar: async () => {
          const termo = ["portugal", "lisboa"][Math.floor(Math.random() * 2)];
          const d = await fetchJSON(`https://public.api.bsky.app/xrpc/app.bsky.actor.searchActors?q=${termo}&limit=8`);
          const lista = (d.actors || []).filter((a) => a.handle && a.handle !== "handle.invalid").slice(0, 5);
          if (!lista.length) return `<div class="def">Sem resultados para «${esc(termo)}» agora.</div>`;
          return `<div class="big">Bluesky: «${esc(termo)}»</div>` +
            lista.map((a) => `<div class="def">${a.avatar ? `<img class="deck-img" src="${esc(a.avatar)}" alt="">` : ""}<strong>${esc(a.displayName || a.handle)}</strong><br><span class="dim">@${esc(a.handle)}</span></div>`).join("") +
            `<div class="dim">Fonte: Bluesky</div>`;
        } },
      { name: "disdex", desc: "Procura comunidades do Discord em português e entra pelo convite. Grátis.", btn: "Ver comunidades",
        ativar: async () => {
          const d = await fetchJSON("https://disdex.io/api/v1/servers?q=minecraft&lang=pt&limit=5&nsfw=exclude");
          const lista = (d.data || []).slice(0, 5);
          if (!lista.length) return `<div class="def">Sem comunidades agora.</div>`;
          return `<div class="big">Discord em português: Minecraft</div>` +
            lista.map((s) => `<div class="def">${s.icon_url ? `<img class="deck-img" src="${esc(s.icon_url)}" alt="">` : ""}<strong>${esc(s.name)}</strong><br><span class="dim">${esc(Number(s.members || 0).toLocaleString("pt-PT"))} membros · ${esc(Number(s.online || 0).toLocaleString("pt-PT"))} online</span>${s.vanity_url_code ? `<br><a href="https://discord.gg/${esc(s.vanity_url_code)}" target="_blank" rel="noopener">entrar pelo convite</a>` : ""}</div>`).join("") +
            `<div class="dim">Fonte: disdex</div>`;
        } },
      { name: "Lemmy", desc: "Vê o que está em alta nas comunidades do Lemmy. Grátis.", btn: "Ver em alta",
        ativar: async () => {
          const d = await fetchJSON("https://lemmy.world/api/v3/community/list?limit=10&sort=TopWeek&type_=All");
          const lista = (d.communities || []).filter((c) => c.community && !c.community.nsfw).slice(0, 6);
          if (!lista.length) return `<div class="def">Sem comunidades agora.</div>`;
          return `<div class="big">Lemmy: em alta esta semana</div>` +
            lista.map((c) => `<div class="def"><strong>${esc(c.community.title)}</strong><br><span class="dim">${esc(Number(c.counts?.subscribers || 0).toLocaleString("pt-PT"))} subscritores</span>${c.community.actor_id ? ` · <a href="${esc(c.community.actor_id)}" target="_blank" rel="noopener">abrir</a>` : ""}</div>`).join("") +
            `<div class="dim">Fonte: lemmy.world</div>`;
        } },
    ], "name"),
  },
  {
    id: "sports-fitness", name: "Sports & Fitness", ico: "⚽", desc: "Desporto — futebol, Fórmula 1, neve e disc golf",
    cards: sortAZ([
      { name: "DiscGolf", desc: "Encontra campos de disc golf por país, incluindo Portugal. Grátis.", btn: "Ver campos",
        ativar: async () => {
          const paises = [["PT", "Portugal"], ["ES", "Espanha"], ["BR", "Brasil"]];
          const [cod, nome] = paises[Math.floor(Math.random() * paises.length)];
          const d = await fetchJSON(`https://io.discgolfapi.com/v1/courses?country=${cod}&limit=10`);
          const lista = (d.courses || []).slice(0, 6);
          if (!lista.length) return `<div class="def">Sem campos listados em ${esc(nome)} agora.</div>`;
          return `<div class="big">Disc golf em ${esc(nome)}: ${esc(d.total ?? lista.length)} campos</div>` +
            lista.map((c) => `<div class="def"><strong>${esc(c.name)}</strong><br><span class="dim">${esc(c.locality || "")}${c.holes ? ` · ${esc(c.holes)} buracos` : ""}</span></div>`).join("") +
            `<div class="dim">Dados dos campos: <a href="https://discgolfapi.com/" target="_blank" rel="noopener">DiscGolf</a></div>`;
        } },
      { name: "LiftRadar", desc: "Neve, pistas e teleféricos abertos nas estâncias de Espanha e da Europa. Grátis.", btn: "Ver neve",
        ativar: async () => {
          const ids = ["baqueira-beret", "la-molina", "sierra-nevada", "cerler"];
          const id = ids[Math.floor(Math.random() * ids.length)];
          const d = await fetchJSON(`https://liftradar.eu/json/es/${id}.json`);
          const neve = d.snow || {}, lifts = d.lifts || {}, pistas = d.slopes || {};
          return `<div class="big">${esc(d.name)} — ${d.status === "open" ? "aberta" : esc(d.status || "sem estado")}</div>` +
            `<div class="def">Neve: ${esc(neve.mountain_cm ?? "—")} cm no topo · ${esc(neve.valley_cm ?? "—")} cm na base<br>` +
            `Teleféricos abertos: ${esc(lifts.open ?? "—")} de ${esc(lifts.total ?? "—")}<br>` +
            `Pistas abertas: ${esc(pistas.open ?? "—")} de ${esc(pistas.total ?? "—")}${pistas.open_km ? ` (${fmt(pistas.open_km, 1)} km)` : ""}` +
            `${d.avalanche ? `<br>Risco de avalanche: ${esc(d.avalanche.level ?? d.avalanche)}` : ""}</div>` +
            `<div class="dim">Atualizado: ${esc((d.fetched_at || "").slice(0, 10))} · fonte LiftRadar</div>`;
        } },
      { name: "OpenF1", desc: "Os pilotos e as equipas da última sessão de Fórmula 1. Grátis.", btn: "Ver pilotos",
        ativar: async () => {
          const d = await fetchJSON("https://api.openf1.org/v1/drivers?session_key=latest");
          const lista = (Array.isArray(d) ? d : []).slice(0, 10);
          if (!lista.length) return `<div class="def">Sem pilotos agora.</div>`;
          return `<div class="big">Fórmula 1: pilotos da última sessão</div>` +
            lista.map((p) => `<div class="def"><strong>${esc(p.full_name)}</strong> <span class="dim">(${esc(p.name_acronym)} · n.º ${esc(p.driver_number)})</span><br><span class="dim">${esc(p.team_name)}</span></div>`).join("") +
            `<div class="dim">Fonte: OpenF1</div>`;
        } },
      { name: "OpenLigaDB", desc: "Os jogos e resultados do campeonato alemão. Grátis.", btn: "Ver jogos",
        ativar: async () => {
          const g = await fetchJSON("https://api.openligadb.de/getcurrentgroup/bl1");
          const agora = new Date();
          const epoca = agora.getMonth() >= 6 ? agora.getFullYear() : agora.getFullYear() - 1;
          const jogos = await fetchJSON(`https://api.openligadb.de/getmatchdata/bl1/${epoca}/${g.groupOrderID}`);
          const lista = (Array.isArray(jogos) ? jogos : []).slice(0, 9);
          if (!lista.length) return `<div class="def">Sem jogos nesta jornada agora.</div>`;
          return `<div class="big">Bundesliga: jornada ${esc(g.groupOrderID)}</div>` +
            lista.map((m) => {
              const fim = (m.matchResults || []).find((r) => r.resultTypeID === 2);
              const quando = m.matchDateTimeUTC ? new Date(m.matchDateTimeUTC).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
              return `<div class="def"><strong>${esc(m.team1?.teamName)}</strong> ${fim ? `${esc(fim.pointsTeam1)}–${esc(fim.pointsTeam2)}` : "vs"} <strong>${esc(m.team2?.teamName)}</strong><br><span class="dim">${esc(quando)}${m.matchIsFinished ? " · terminado" : ""}</span></div>`;
            }).join("") +
            `<div class="dim">Fonte: OpenLigaDB</div>`;
        } },
      { name: "Touchline Wire", desc: "A classificação do campeonato inglês, sempre atualizada. Grátis.", btn: "Ver tabela",
        ativar: async () => {
          const d = await fetchJSON("https://touchlinewire.com/api/v1/standings");
          const lista = (d.data || []).slice(0, 10);
          if (!lista.length) return `<div class="def">Sem tabela agora.</div>`;
          return `<div class="big">Premier League ${esc(d.meta?.season || "")}</div>` +
            lista.map((t) => `<div class="def"><strong>${esc(t.rank)}.º ${esc(t.name)}</strong> — ${esc(t.points)} pts <span class="dim">(${esc(t.played)} jogos · ${esc(t.won)}V ${esc(t.drawn)}E ${esc(t.lost)}D)</span></div>`).join("") +
            `<div class="dim">Fonte: <a href="https://touchlinewire.com" target="_blank" rel="noopener">touchlinewire.com</a></div>`;
        } },
      { name: "WhensTheRace", desc: "Quando é a próxima corrida e quem ganhou a última. Grátis.", btn: "Ver corrida",
        ativar: async () => {
          const d = await fetchJSON("https://whenstherace.com/schedule.json");
          const corridas = (Array.isArray(d) ? d : []).filter((r) => r.utc);
          if (!corridas.length) return `<div class="def">Sem calendário agora.</div>`;
          const agora = Date.now();
          const proxima = corridas.find((r) => new Date(r.utc).getTime() > agora);
          const credito = `<div class="dim">Fonte: <a href="https://whenstherace.com" target="_blank" rel="noopener">WhensTheRace</a> (CC BY 4.0)</div>`;
          if (proxima) {
            const quando = new Date(proxima.utc).toLocaleString("pt-PT", { weekday: "long", day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" });
            return `<div class="big">${esc(proxima.flag || "")} ${esc(proxima.name)}</div>` +
              `<div class="def">${esc(proxima.circuit)} · ${esc(proxima.country)}<br>${esc(quando)} (hora local)</div>` + credito;
          }
          const ultima = [...corridas].reverse().find((r) => r.result?.podium?.length) || corridas[corridas.length - 1];
          const quando = new Date(ultima.utc).toLocaleDateString("pt-PT", { day: "2-digit", month: "long", year: "numeric" });
          const podio = (ultima.result?.podium || []).slice(0, 3)
            .map((p) => `<div class="def"><strong>${esc(p.pos)}.º ${esc(p.driver)}</strong> <span class="dim">(${esc(p.constructor)}${p.gap ? ` · ${esc(p.gap)}` : ""})</span></div>`).join("");
          return `<div class="big">Última corrida: ${esc(ultima.flag || "")} ${esc(ultima.name)}</div>` +
            `<div class="def">${esc(ultima.circuit)} · ${esc(quando)}</div>${podio}` +
            `<div class="dim">O calendário da próxima época ainda não foi publicado nesta fonte.</div>` + credito;
        } },
    ], "name"),
  },
  {
    id: "test-data", name: "Test Data", ico: "🧪", desc: "Dados de mentira — produtos, línguas e desenhos",
    cards: sortAZ([
      { name: "DummyJSON", desc: "Um produto inventado, com preço e foto, a cada toque. Grátis.", btn: "Outro produto",
        ativar: async () => {
          const id = 1 + Math.floor(Math.random() * 194);
          const d = await fetchJSON(`https://dummyjson.com/products/${id}`);
          return `${d.thumbnail ? `<img class="deck-img" src="${esc(d.thumbnail)}" alt="">` : ""}` +
            `<div class="big">${esc(d.title)}</div>` +
            `<div class="def">US$ ${fmt(d.price)} · avaliação ${fmt(d.rating, 1)}/5${d.brand ? ` · ${esc(d.brand)}` : ""}</div>` +
            `<div class="dim">Produto inventado, só para brincar · fonte DummyJSON</div>`;
        } },
      { name: "Hello World", desc: "Como se diz «olá mundo» em 183 línguas. Grátis.", btn: "Outra língua",
        ativar: async () => {
          const lista = await fetchJSON("https://vorodev.com/api/helloworld/languages");
          const linguas = lista.languages || [];
          const escolhida = linguas[Math.floor(Math.random() * linguas.length)];
          const d = await fetchJSON(`https://vorodev.com/api/helloworld/${encodeURIComponent(escolhida.code)}`);
          return `<div class="big">${esc(d.greeting?.original || "")}</div>` +
            `<div class="def">«Olá mundo» em ${esc(d.language)} (${esc(d.english_name)})</div>` +
            `<div class="dim">${esc(lista.total || linguas.length)} línguas · fonte Hello World</div>`;
        } },
      { name: "Waldrand Avatar", desc: "Escreve um nome e vê o desenho único que ele cria. Grátis.", btn: "Gerar desenho",
        ativar: async () => {
          const nomes = ["Lisboa", "Porto", "Brasil", "Espanha", "Canivete", "Castelo Branco"];
          const estilos = ["ridge", "grid", "initials", "rings"];
          const nome = nomes[Math.floor(Math.random() * nomes.length)];
          const estilo = estilos[Math.floor(Math.random() * estilos.length)];
          const url = `https://avatar.waldrand.dev/${encodeURIComponent(nome)}.svg?style=${estilo}&radius=50`;
          return `<img class="deck-img" src="${esc(url)}" alt="Desenho gerado para ${esc(nome)}">` +
            `<div class="big">${esc(nome)}</div>` +
            `<div class="dim">O mesmo nome dá sempre o mesmo desenho · fonte Waldrand Avatar</div>`;
        } },
      { name: "What The Commit", desc: "Uma frase engraçada para fingir que trabalhaste. Grátis.", btn: "Outra desculpa",
        ativar: async () => {
          const r = await fetch("https://whatthecommit.com/index.txt", { headers: { Accept: "text/plain" } });
          if (!r.ok) throw new Error("A fonte respondeu com erro (" + r.status + "). Tenta outra vez.");
          const frase = (await r.text()).trim();
          return `<div class="big">${esc(frase)}</div>` +
            `<div class="dim">Desculpa de programador, em inglês · fonte What The Commit</div>`;
        } },
    ], "name"),
  },
  {
    id: "transportation", name: "Transportation", ico: "✈️", desc: "Transportes e viagens — aeroportos, vistos, comboios e combustível",
    cards: sortAZ([
      { name: "AirportMiles", desc: "Vê quantos quilómetros separam dois aeroportos. Grátis.", btn: "Ver distância",
        ativar: async () => {
          const rotas = ["lis-mad", "lis-gru", "opo-mad", "lis-lhr", "lis-cdg"];
          const rota = rotas[Math.floor(Math.random() * rotas.length)];
          const d = await fetchJSON(`https://airportmiles.com/api/v1/routes/${rota}.json`);
          const min = d.flightTime?.estimateMin;
          const tempo = min ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : "";
          return `<div class="big">${esc(d.from?.city)} → ${esc(d.to?.city)}: ${esc(Number(d.distance?.km || 0).toLocaleString("pt-PT"))} km</div>` +
            `<div class="def">${esc(d.from?.name)} (${esc(d.from?.iata)})<br>${esc(d.to?.name)} (${esc(d.to?.iata)})${tempo ? `<br>Tempo de voo estimado: ${esc(tempo)}` : ""}</div>` +
            `<div class="dim">Fonte: AirportMiles (CC0)</div>`;
        } },
      { name: "Can I enter", desc: "Escolha o passaporte e o país de destino e veja a regra de entrada para turismo. Grátis. Confirme sempre na fonte oficial antes de viajar.", btn: "Ver regra de entrada",
        ativar: async () => {
          const pares = [["BRA", "ESP", "passaporte brasileiro → Espanha"], ["BRA", "PRT", "passaporte brasileiro → Portugal"], ["PRT", "ESP", "passaporte português → Espanha"]];
          const [pass, dest, rotulo] = pares[Math.floor(Math.random() * pares.length)];
          let d;
          try {
            d = await fetchJSON(`https://api.canienter.com/free/check?passport=${pass}&destination=${dest}`);
          } catch (e) {
            return `<div class="err">Não consegui verificar agora. O limite grátis é de 5 verificações por dia — tenta amanhã.</div>` +
              `<div class="dim">Confirme sempre na fonte oficial antes de viajar.</div>`;
          }
          const regras = { visa_free: "Não precisa de visto para turismo", visa_required: "Precisa de visto", evisa: "Precisa de visto eletrónico", eta: "Precisa de autorização eletrónica de viagem", visa_on_arrival: "Visto à chegada" };
          const regra = regras[d.requirement] || d.requirement_label || d.requirement || "Regra por confirmar";
          return `<div class="big">${esc(rotulo)}</div>` +
            `<div class="def"><strong>${esc(regra)}</strong>${d.allowed_stay_days ? ` · estadia permitida: ${esc(d.allowed_stay_days)} dias` : ""}</div>` +
            `<div class="dim">Isto é só a regra de entrada para turismo — não é autorização de trabalho nem de residência. Confirme sempre na fonte oficial antes de viajar. Limite grátis: 5 verificações por dia. Fonte: Can I enter</div>`;
        } },
      { name: "iRail", desc: "Veja as próximas partidas de uma estação belga, com plataforma e atrasos. Grátis.", btn: "Ver partidas",
        ativar: async () => {
          const d = await fetchJSON("https://api.irail.be/v1/liveboard/?station=Brussels-Central&format=json&lang=en");
          let partidas = d.departures?.departure || [];
          if (!Array.isArray(partidas)) partidas = [partidas];
          const lista = partidas.slice(0, 6);
          if (!lista.length) return `<div class="def">Sem partidas agora.</div>`;
          return `<div class="big">Comboios: Bruxelas-Central (Bélgica)</div>` +
            lista.map((p) => {
              const hora = new Date(Number(p.time) * 1000).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
              const atraso = Math.round(Number(p.delay || 0) / 60);
              return `<div class="def"><strong>${esc(hora)} → ${esc(p.station)}</strong><br><span class="dim">${esc(p.vehicleinfo?.shortname || "")} · plataforma ${esc(p.platform)}${atraso ? ` · atraso de ${esc(atraso)} min` : " · a horas"}${p.canceled === "1" ? " · CANCELADO" : ""}</span></div>`;
            }).join("") +
            `<div class="dim">Só Bélgica · fonte iRail</div>`;
        } },
      { name: "OpenVan", desc: "Compare gasolina, diesel e GPL em Portugal, Espanha e Brasil. Grátis.", btn: "Comparar preços",
        ativar: async () => {
          const d = await fetchJSON("https://openvan.camp/api/fuel/prices?source=canivete-suico-rho.vercel.app");
          const paises = [["PT", "Portugal", "€"], ["ES", "Espanha", "€"], ["BR", "Brasil", "R$"]];
          const linhas = paises.map(([cod, nome, moeda]) => {
            const p = d.data?.[cod]?.prices || {};
            const v = (x) => (x == null ? "—" : `${moeda} ${fmt(x, 3)}`);
            return `<div class="def"><strong>${esc(nome)}</strong><br><span class="dim">gasolina ${v(p.gasoline)} · diesel ${v(p.diesel)} · GPL ${v(p.lpg)} (por litro)</span></div>`;
          }).join("");
          return `<div class="big">Preço do combustível por país</div>${linhas}` +
            `<div class="dim">Preços recolhidos em ${esc((d.meta?.updated_at || "").slice(0, 10))} · dados: <a href="https://openvan.camp/" target="_blank" rel="noopener">OpenVan.camp</a> (CC BY 4.0)</div>`;
        } },
    ], "name"),
  },
  {
    id: "vehicle", name: "Vehicle", ico: "🚗", desc: "Carros — preços, impostos, avarias e custos",
    cards: sortAZ([
      { name: "GetFreeCarCheck", desc: "Veja como um modelo se sai nas inspeções e quais as avarias mais comuns. Grátis. Dados do Reino Unido.", btn: "Ver modelo",
        ativar: async () => {
          const modelos = ["ford/fiesta", "volkswagen/golf", "toyota/corolla", "renault/clio", "peugeot/208"];
          const m = modelos[Math.floor(Math.random() * modelos.length)];
          const [d, defeitos] = await Promise.all([
            fetchJSON(`https://api.getfreecarcheck.co.uk/v1/models/${m}`),
            fetchJSON(`https://api.getfreecarcheck.co.uk/v1/defects/${m}`).catch(() => null),
          ]);
          const carro = d.data || {};
          const passa = carro.failRate == null ? null : 100 - carro.failRate;
          const avarias = (defeitos?.data?.fails || []).slice(0, 3);
          return `<div class="big">${esc(carro.name)}</div>` +
            `<div class="def">${passa == null ? "" : `Passa à primeira na inspeção britânica: <strong>${fmt(passa, 1)}%</strong><br>`}` +
            `${carro.rank ? `Posição ${esc(carro.rank.overall)} de ${esc(carro.rank.of)} modelos · ` : ""}${esc(Number(carro.tests || 0).toLocaleString("pt-PT"))} inspeções analisadas</div>` +
            (avarias.length ? `<div class="def">Avarias mais comuns (em inglês):<br>${avarias.map((a) => `· ${esc(a.label)} (${fmt(a.rate, 1)}%)`).join("<br>")}</div>` : "") +
            `<div class="dim">Dados do Reino Unido — termómetro do modelo, não estatística portuguesa. Dados: <a href="https://getfreecarcheck.co.uk" target="_blank" rel="noopener">GetFreeCarCheck</a></div>`;
        } },
      { name: "Oil & Miles", desc: "Escreva o código que o leitor do carro mostrou e perceba o que ele indica. Grátis.", btn: "Ver código de avaria",
        ativar: async () => {
          const codigos = ["P0420", "P0300", "P0171"];
          const cod = codigos[Math.floor(Math.random() * codigos.length)];
          const d = await fetchJSON(`https://oilandmiles.com/api/v1/codes/${cod}.json`);
          const c = d.data || {};
          return `<div class="big">${esc(c.code)} — ${esc(c.meaning)}</div>` +
            `<div class="def"><strong>O que o computador viu:</strong> ${esc(c.what_the_computer_saw || "")}<br>` +
            `<strong>O que costuma ser verificado:</strong> ${esc(c.what_gets_checked || "")}<br>` +
            `<strong>O que isto não prova:</strong> ${esc(c.what_it_does_not_prove || "")}</div>` +
            `<div class="dim">Texto da fonte em inglês; não é diagnóstico fechado. Dados: <a href="${esc(c.url || "https://oilandmiles.com")}" target="_blank" rel="noopener">Oil &amp; Miles</a> (CC BY 4.0)</div>`;
        } },
      { name: "RevvedUpCars", desc: "Ranking do custo mensal total de carros novos nos Estados Unidos, em dólares. Grátis.", btn: "Ver mais baratos",
        ativar: async () => {
          const segmentos = [["suv", "SUVs"], ["sedan", "sedãs"], ["electric", "elétricos"], ["hybrid", "híbridos"]];
          const [seg, rotulo] = segmentos[Math.floor(Math.random() * segmentos.length)];
          const d = await fetchJSON(`https://revvedupcars.com/api/v1/cost/ranking?segment=${seg}&limit=3`);
          const linhas = (d.data?.rows || []).slice(0, 3);
          if (!linhas.length) return `<div class="def">Sem ranking agora.</div>`;
          return `<div class="big">Mais baratos de manter: ${esc(rotulo)} (EUA)</div>` +
            linhas.map((r) => {
              const mes = r.cost?.monthly || {};
              return `<div class="def"><strong>${esc(r.rank)}.º ${esc(r.name)}</strong> — US$ ${esc(Number(mes.total || 0).toLocaleString("pt-PT"))}/mês<br><span class="dim">financiamento US$ ${esc(mes.loan)} · seguro US$ ${esc(mes.insurance)} · manutenção US$ ${esc(mes.maintenance)} · combustível US$ ${esc(mes.fuel)}</span></div>`;
            }).join("") +
            `<div class="dim">Estimativa dos Estados Unidos, em dólares — não é preço para Portugal. Dados: <a href="https://revvedupcars.com/cost-to-own" target="_blank" rel="noopener">RevvedUpCars</a> (CC BY 4.0)</div>`;
        } },
      { name: "TransparentCars PT", desc: "Veja a faixa de preço justo de um usado e quanto paga de imposto por ano. Grátis. Estimativa — confirme nos canais oficiais.", btn: "Ver exemplo",
        ativar: async () => {
          const [valor, imposto] = await Promise.all([
            fetchJSON("https://transparent.pt/api/public/valuation?make=Renault&model=Clio&year=2014&km=120000"),
            fetchJSON("https://transparent.pt/api/public/isv?cc=1200&co2=120&fuel=petrol&year=2016"),
          ]);
          return `<div class="big">Renault Clio 2014 · 120 000 km</div>` +
            `<div class="def">Faixa de preço justo em Portugal: <strong>€ ${esc(Number(valor.low || 0).toLocaleString("pt-PT"))} a € ${esc(Number(valor.high || 0).toLocaleString("pt-PT"))}</strong> (mediana € ${esc(Number(valor.median || 0).toLocaleString("pt-PT"))}, ${esc(valor.comps)} carros comparáveis)</div>` +
            `<div class="def">Exemplo de impostos (1200 cc, 120 g/km CO₂, gasolina, 2016): ISV € ${fmt(imposto.isv?.isv)} · IUC € ${fmt(imposto.iuc?.iuc)}/ano</div>` +
            `<div class="dim">Estimativa — confirme no simulador oficial da AT. Fonte: <a href="https://transparent.pt" target="_blank" rel="noopener">transparent.pt</a></div>`;
        } },
      { name: "VIN decoder", desc: "Cole o VIN de 17 caracteres e veja marca, modelo, ano e motor. Grátis.", btn: "Ver exemplo",
        ativar: async () => {
          const d = await fetchJSON("https://data.ai-kit.net/api/v1/vin/1HGCM82633A004352");
          const v = d.data || {};
          return `<div class="big">${esc(v.make)} ${esc(v.model)} ${esc(v.modelYear)}${v.trim ? ` ${esc(v.trim)}` : ""}</div>` +
            `<div class="def">${esc(v.bodyClass || "")}${v.doors ? ` · ${esc(v.doors)} portas` : ""}<br>` +
            `Motor ${v.displacementL ? fmt(v.displacementL, 1) + " L" : ""}${v.engineCylinders ? ` · ${esc(v.engineCylinders)} cilindros` : ""}${v.engineHp ? ` · ${esc(v.engineHp)} cv` : ""} · ${esc(v.fuelType || "")}<br>` +
            `Fabricado em ${esc(v.plantCity || "")}, ${esc(v.plantCountry || "")}</div>` +
            `<div class="dim">Exemplo com um VIN conhecido. Descodifica sobretudo veículos do mercado norte-americano e não prova histórico nem propriedade. Fonte: NHTSA via data.ai-kit.net</div>`;
        } },
    ], "name"),
  },
  {
    id: "video", name: "Video", ico: "🎬", desc: "Filmes e séries — Netflix, Marvel, Star Wars e desenhos",
    cards: sortAZ([
      { name: "Bob's Burgers", desc: "Um personagem da série de cada vez, com imagem e curiosidades. Grátis.", btn: "Outro personagem",
        ativar: async () => {
          const salto = Math.floor(Math.random() * 400);
          let d = await fetchJSON(`https://bobsburgers-api.herokuapp.com/characters?limit=1&skip=${salto}`);
          if (!Array.isArray(d) || !d.length) d = await fetchJSON("https://bobsburgers-api.herokuapp.com/characters?limit=1");
          const p = d[0] || {};
          return `${p.image ? `<img class="deck-img" src="${esc(p.image)}" alt="">` : ""}` +
            `<div class="big">${esc(p.name)}</div>` +
            `<div class="def">${esc(p.occupation || "")}${p.age ? ` · idade: ${esc(p.age)}` : ""}<br>` +
            `${p.firstEpisode ? `Estreia: ${esc(p.firstEpisode)}<br>` : ""}${p.voicedBy ? `Voz original: ${esc(p.voicedBy)}` : ""}</div>` +
            `<div class="dim">Fonte: Bob's Burgers</div>`;
        } },
      { name: "Galaxy Movies", desc: "Estreias a caminho e títulos a sair em breve, com datas. Grátis.", btn: "Ver Netflix",
        ativar: async () => {
          const d = await fetchJSON("https://galaxymovies.app/api/streaming-changes?provider=netflix");
          const bloco = (titulo, lista, comData) => lista.length
            ? `<div class="def"><strong>${esc(titulo)}</strong><br>${lista.map((t) => `· ${esc(t.title)}${comData && t.date ? ` <span class="dim">(${esc(t.date)})</span>` : t.year ? ` <span class="dim">(${esc(t.year)})</span>` : ""}`).join("<br>")}</div>` : "";
          return `<div class="big">Netflix: o que entra e sai</div>` +
            bloco(`Chega em breve (${d.comingCount ?? (d.coming || []).length})`, (d.coming || []).slice(0, 4), true) +
            bloco(`Chegou há pouco (${d.addedCount ?? (d.added || []).length})`, (d.added || []).slice(0, 3), false) +
            bloco(`Sai em breve (${d.leavingSoonCount ?? (d.leavingSoon || []).length})`, (d.leavingSoon || []).slice(0, 4), true) +
            `<div class="dim">Catálogo de referência da fonte — pode diferir do catálogo português. <a href="${esc(d.attribution?.url || "https://www.galaxymovies.app")}" target="_blank" rel="noopener">Powered by Galaxy Movies</a></div>`;
        } },
      { name: "MCU Countdown", desc: "Qual é, quando estreia e quantos dias faltam. Grátis.", btn: "Ver próximo filme",
        ativar: async () => {
          const d = await fetchJSON("https://www.whenisthenextmcufilm.com/api");
          const seg = d.following_production;
          return `${d.poster_url ? `<img class="deck-img" src="${esc(d.poster_url)}" alt="">` : ""}` +
            `<div class="big">${esc(d.title)}</div>` +
            `<div class="def">Estreia: ${esc(d.release_date)} · faltam ${esc(d.days_until)} dias</div>` +
            (seg ? `<div class="dim">A seguir: ${esc(seg.title)} (${esc(seg.release_date)})</div>` : "") +
            `<div class="dim">Fonte: MCU Countdown</div>`;
        } },
      { name: "SWAPI", desc: "Personagens, planetas e naves da saga, um de cada vez. Grátis.", btn: "Outra personagem",
        ativar: async () => {
          let p = null;
          for (let i = 0; i < 3 && !p; i++) {
            const id = 1 + Math.floor(Math.random() * 82);
            p = await fetchJSON(`https://swapi.dev/api/people/${id}/`).catch(() => null);
          }
          if (!p) throw new Error("Não consegui buscar agora. Tenta outra vez.");
          const genero = { male: "masculino", female: "feminino" }[p.gender] || p.gender;
          return `<div class="big">${esc(p.name)}</div>` +
            `<div class="def">Altura ${esc(p.height)} cm · peso ${esc(p.mass)} kg · nasceu em ${esc(p.birth_year)}<br>` +
            `Género: ${esc(genero)} · aparece em ${esc((p.films || []).length)} filmes</div>` +
            `<div class="dim">Fonte: SWAPI (Star Wars)</div>`;
        } },
    ], "name"),
  },
  {
    id: "weather", name: "Weather", ico: "🌦️", desc: "Clima — tempo agora e previsão",
    cards: sortAZ([
      { name: "NASA POWER", desc: "Temperatura, chuva e radiação solar medidos por satélite no seu ponto do mapa. Grátis.", btn: "Ver últimos dias",
        ativar: async () => {
          const fmtData = (d) => d.toISOString().slice(0, 10).replaceAll("-", "");
          const fim = new Date(Date.now() - 3 * 864e5);
          const inicio = new Date(Date.now() - 9 * 864e5);
          const d = await fetchJSON(`https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,PRECTOTCORR,ALLSKY_SFC_SW_DWN&community=RE&longitude=-7.49&latitude=39.82&start=${fmtData(inicio)}&end=${fmtData(fim)}&format=JSON`);
          const par = d.properties?.parameter || {};
          const dias = Object.keys(par.T2M || {}).sort();
          const valor = (serie, dia, casas) => {
            const v = serie?.[dia];
            return v == null || v === -999 ? "—" : fmt(v, casas);
          };
          const linhas = dias.map((dia) =>
            `<div class="def"><strong>${esc(dia.slice(6, 8))}/${esc(dia.slice(4, 6))}</strong> · ${valor(par.T2M, dia, 1)} °C · chuva ${valor(par.PRECTOTCORR, dia, 1)} mm · sol ${valor(par.ALLSKY_SFC_SW_DWN, dia, 2)} kWh/m²</div>`).join("");
          return `<div class="big">Castelo Branco: sol e chuva (NASA)</div>${linhas}` +
            `<div class="dim">Dias recentes ainda por fechar ficam escondidos. Fonte: NASA POWER</div>`;
        } },
      { name: "Open-Meteo", desc: "Temperatura agora e previsão de 3 dias para o sítio que escolher. Grátis.", btn: "Ver tempo",
        ativar: async () => {
          const sitios = [["Castelo Branco", 39.82, -7.49], ["Lisboa", 38.72, -9.14], ["Madrid", 40.42, -3.7], ["São Paulo", -23.55, -46.63]];
          const [nome, lat, lon] = sitios[Math.floor(Math.random() * sitios.length)];
          const d = await fetchJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3`);
          const atual = d.current || {}, diario = d.daily || {};
          const dias = (diario.time || []).map((dia, i) =>
            `<div class="def"><strong>${esc(dia)}</strong> · ${fmt(diario.temperature_2m_min?.[i], 1)}°C a ${fmt(diario.temperature_2m_max?.[i], 1)}°C · chuva ${esc(diario.precipitation_probability_max?.[i] ?? "—")}%</div>`).join("");
          return `<div class="big">${esc(nome)}: ${fmt(atual.temperature_2m, 1)} °C</div>` +
            `<div class="def">Humidade ${esc(atual.relative_humidity_2m)}% · vento ${fmt(atual.wind_speed_10m, 1)} km/h</div>${dias}` +
            `<div class="dim">Dados: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0)</div>`;
        } },
      { name: "openSenseMap", desc: "Medições ao vivo de estações caseiras ligadas à rede, com a hora da última leitura. Grátis.", btn: "Ver estação",
        ativar: async () => {
          const lista = await fetchJSON("https://api.opensensemap.org/boxes?limit=10");
          const caixas = (Array.isArray(lista) ? lista : []).filter((b) => b.id);
          let estacao = null;
          for (let i = 0; i < Math.min(3, caixas.length) && !estacao; i++) {
            const detalhe = await fetchJSON(`https://api.opensensemap.org/boxes/${caixas[i].id}`).catch(() => null);
            if (detalhe && (detalhe.sensors || []).some((s) => s.lastMeasurement)) estacao = detalhe;
          }
          if (!estacao) throw new Error("Sem estações com medições agora. Tenta outra vez.");
          const nomes = { "Temperatur": "Temperatura", "rel. Luftfeuchte": "Humidade", "Lautstärke (LEQ 60s)": "Ruído" };
          const sensores = (estacao.sensors || []).filter((s) => s.lastMeasurement).slice(0, 5);
          const quando = sensores[0]?.lastMeasurement?.createdAt
            ? new Date(sensores[0].lastMeasurement.createdAt).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
          const coords = estacao.currentLocation?.coordinates || [];
          return `<div class="big">${esc(estacao.name)}</div>` +
            sensores.map((s) => `<div class="def"><strong>${esc(nomes[s.title] || s.title)}:</strong> ${esc(s.lastMeasurement.value)} ${esc(s.unit || "")}</div>`).join("") +
            `<div class="dim">Estação de voluntários${coords.length ? ` em ${fmt(coords[1], 2)}, ${fmt(coords[0], 2)}` : ""} · última leitura ${esc(quando)} · fonte openSenseMap</div>`;
        } },
      { name: "Veabird", desc: "Destinos de praia com melhor nota do dia, foto e condições. Grátis.", btn: "Ver praias",
        ativar: async () => {
          const d = await fetchJSON("https://veabird.com/api/v1/beach/resorts");
          const top = [...(d.resorts || [])].sort((a, b) => (b.today?.score || 0) - (a.today?.score || 0)).slice(0, 3);
          if (!top.length) return `<div class="def">Sem praias agora.</div>`;
          const sargaco = { "Very low": "muito baixo", "Low": "baixo", "Moderate": "moderado", "High": "alto" };
          return `<div class="big">Praias em alta hoje</div>` +
            top.map((r, i) => `${i === 0 && r.photoSmall ? `<img class="deck-img" src="${esc(r.photoSmall)}" alt="">` : ""}` +
              `<div class="def"><strong>${esc(r.name)}</strong> <span class="dim">(${esc(r.city)})</span><br>` +
              `<span class="dim">nota do dia ${esc(r.today?.score)}/100${r.today?.tmaxF != null ? ` · máxima ${fmt((r.today.tmaxF - 32) * 5 / 9, 0)} °C` : ""}${r.today?.uv != null ? ` · UV ${fmt(r.today.uv, 1)}` : ""}${r.today?.sargassum ? ` · sargaço ${esc(sargaco[r.today.sargassum] || r.today.sargassum)}` : ""}</span></div>`).join("") +
            `<div class="dim">Maioria fora de Portugal e Espanha; previsões são estimativas, não orientação de segurança. Dados: <a href="https://veabird.com" target="_blank" rel="noopener">Veabird</a></div>`;
        } },
    ], "name"),
  },
];

/* Fusão dos lotes 5-12: categorias novas entram; Jobs e Weather reforçam as existentes. */
for (const nova of [...LOTES_05_06, ...LOTES_07_08, ...LOTES_09_10, ...LOTES_11_12]) {
  const existente = CATEGORIES.find((c) => c.id === nova.id);
  if (existente) {
    existente.cards = sortAZ([...existente.cards, ...nova.cards], "name");
  } else {
    CATEGORIES.push(nova);
  }
}
CATEGORIES.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));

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
