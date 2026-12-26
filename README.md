# 🪛 Canivete Suíço

Site pessoal de utilitários do dia a dia numa página só — HTML/CSS/JS puro, sem backend, sem build e sem chaves de API. Cada cartão chama uma API pública gratuita (ou corre 100% no browser) e mostra o resultado na hora, com botão de copiar.

![Captura do Canivete Suíço](screenshot.png)

## Utilitários

| Utilitário | Fonte | Notas |
|---|---|---|
| Clima agora + 3 dias | [Open-Meteo](https://open-meteo.com/) (geocoding + forecast) | Sem chave; atalhos Castelo Branco/Cáceres/Lisboa; tier gratuito só uso não comercial |
| Câmbio EUR/BRL/USD | [Frankfurter v2](https://frankfurter.dev/), fallback [ExchangeRate-API](https://www.exchangerate-api.com/) | Valor editável; taxa de referência com data |
| Localidades em Portugal | [hexplace](https://hexplace.org/developers/) | Renda, venda, clima, serviços; CC BY 4.0 com crédito; cache 1h |
| Combustível PT/ES | [OpenVan.camp](https://openvan.camp/docs) | Preços médios €/L; CC BY 4.0 com crédito; cache 10min |
| Cripto ao vivo | [CoinGecko](https://www.coingecko.com/) | BTC/ETH em BRL/USD + variação 24h |
| QR Code | [goqr.me](https://goqr.me/api/) (`api.qrserver.com`) | O texto é enviado à API para gerar a imagem |
| Meu IP | [ipwho.is](https://ipwho.is/), fallback [ipinfo.io](https://ipinfo.io/) | Mostra IP público, localização e ISP |
| Busca CEP | [ViaCEP](https://viacep.com.br/) | CEP brasileiro → endereço |
| Piada em português | [JokeAPI](https://jokeapi.dev/) (`lang=pt`) | Com filtros de conteúdo |
| Chuck Norris | [api.chucknorris.io](https://api.chucknorris.io/) | Piadas clássicas (humor) |
| Citação | [DummyJSON](https://dummyjson.com/) | Citação aleatória |
| Dicionário Inglês | [Free Dictionary API](https://dictionaryapi.dev/) | Definições e fonética |
| Dicionário Português | [Dicionário Aberto](https://api.dicionario-aberto.net/) | Definições em português |
| Lorem ipsum | [Bacon Ipsum](https://baconipsum.com/) | Texto de enchimento |
| Cachorro aleatório | [Dog CEO](https://dog.ceo/dog-api/) | Foto aleatória |
| Encurtador de URL | [is.gd](https://is.gd/) | Só aceita http/https |
| UUID v4 | Local (`crypto.randomUUID()`) | Offline, nada sai do browser |
| Senha forte | Local (`crypto.getRandomValues()`) | Offline, nada sai do browser |

Inclui ainda uma secção de bibliotecas Python recomendadas, curadoria a partir do [awesome-python](https://github.com/vinta/awesome-python). Lista de APIs inspirada no [public-apis](https://github.com/public-apis/public-apis).

## Como correr

Não há build nem dependências. Basta servir a pasta com qualquer servidor estático:

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```

Abrir o `index.html` diretamente (`file://`) também funciona na maioria dos browsers, mas um servidor local evita restrições de CORS/origem em algumas APIs.

Autoteste no browser: abrir `index.html?autotest=1` corre todas as ferramentas e reporta quantas responderam. Nota: o autoteste faz pedidos reais às APIs (inclui encurtar um URL no is.gd).

## PWA (instalar como app)

O site é um PWA instalável (`manifest.webmanifest` + `sw.js`): no iPhone, abrir o endereço publicado no Safari → **Partilhar → Adicionar ao ecrã principal**; no Android/Chrome, menu → **Instalar app**. Abre em ecrã cheio com ícone próprio.

O service worker guarda apenas o app shell (ficheiros próprios). Respostas das APIs de terceiros nunca são cacheadas: sem internet, a página abre e mostra um aviso, mas os utilitários online não buscam dados novos.

## Erros e limites

- Todas as chamadas têm timeout de 15 s e mostram erro legível no cartão (incluindo HTTP 429 — limite de pedidos da API — com pedido para esperar e tentar de novo).
- As APIs são gratuitas e de terceiros: podem ter rate limits, mudar ou cair sem aviso. Câmbio e IP têm API de fallback; as restantes mostram o erro.
- Não há chaves de API no código — todas as fontes usadas são públicas sem chave.
- Privacidade: os utilitários online enviam o que escreves (cidade, CEP, palavra, URL, texto do QR) à API respetiva. UUID e senha são gerados localmente e nunca saem do browser. A página inclui estatísticas próprias com Umami auto-hospedado (`mannostats.duckdns.org`), sem cookies de publicidade.

## Estrutura

```
index.html      página e cartões
style.css       estilos
utils.js        funções puras (escape, CEP, URL, UUID, senha, parsers APIs) — testáveis
app.js          lógica dos cartões e chamadas às APIs
tests/          testes das funções puras (node:test)
screenshot.png  captura da página
manifest.webmanifest  manifesto PWA
sw.js           service worker (cache só do app shell)
scripts/generate-icons.py  gera os ícones PWA em icons/ (build; PNG não commitados)
vercel.json     build de publicação (gera ícones, site estático)
```

## Testes

```bash
node --test tests/utils.test.mjs
```

Cobrem as funções puras de `utils.js`. As chamadas às APIs não são testadas automaticamente (dependem de rede e de terceiros); usa o `?autotest=1` para verificação manual ao vivo.

## Licença

[MIT](LICENSE)
