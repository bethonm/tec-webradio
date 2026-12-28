"use strict";
// Correção pós-reauditoria v2.45/v1.36 (SW/AVIF): teto
// absoluto de itens/frames do AVIF (máx. 4 itens av01 e
// 4 frames, 1 por item — antes o teto era só relativo a
// itens declarados, milhares de infe liberavam milhares
// de frames pequenos) e vínculo inteiro item<->frame:
// iinf/pitm/iloc/ipma obrigatórios e coerentes, extents
// cobrindo exatamente todos os mdat sem sobreposição,
// cada item com exatamente um ispe e um av1C associados
// (sem órfão) e sequence header casando com o ispe do
// próprio item; tetos absolutos de caixas/extents/OBUs.
// Correção pós-reauditoria v2.44/v1.35 (SW/cache): status
// fora de 200-599 (600/999) nunca serve cópia velha nem
// mascara erro (vira 502 honesto); rota desconhecida sem
// content-length herdado (corpo decodificado com o tamanho
// do comprimido truncava); fotografia aguardada antes da
// rede p/ config/slide/logo e fotografia desconhecida barra
// o put (não sobrescreve mais novo); instância com outro SW
// ativo é "outro" mesmo com state activated e estado é
// reconferido logo antes do put; semente da contabilidade
// mede em fluxo com teto (entrada plantada gigante é
// descartada sem ler inteira); AVIF multi-frame recusado
// (frames > itens av01, av1C com frame, mdat sem frame).
// Correção pós-reauditoria v2.43/v1.34 (SW/cache): AVIF
// estático só com brand compatível em lista branca, sem
// item derivado (grid/iovl/iden), sem idat, extents do iloc
// só dentro de mdat e TODO mdat/av1C parseado OBU a OBU
// inteiro (padding/2º sequence header/5º mdat não escondem
// dimensão nem animação; sem sequence header legível e
// coerente recusa); navegação de rota desconhecida também
// reconstruída na lista branca de headers; fotografia do
// config antes da rede (put segurado não sobrescreve config
// mais novo); quota em put essencial evicta runtime e
// retenta; semente da contabilidade retomável (lenta não
// zera o progresso) e evicção pelo parcial conhecido;
// backup/hash com teto de leitura (entrada plantada gigante
// tratada como ausente, nunca lida/copiada inteira); put
// runtime em estado desconhecido não cria cache, órfão
// pós-put removido por chave e cache vazio órfão limpo no
// match/activate; config/imagem válidos até 16 MB cacheiam
// em runtime (offline não fica velho em silêncio; acima,
// 504 honesto); 204/205/304 devolvidos sem corpo (construtor
// com corpo lançava e caía p/ cópia velha do config).
// Correção seguinte pós-reauditoria v2.42/v1.33 (SW/cache):
// AVIF animado recusado (brand avis/msf1, caixa moov e
// sequence header com still_picture=0) e dimensão do
// bitstream AV1, quando legível (av1C/mdat), coerente com
// algum ispe; resposta reconstruída só com content-type
// (lista branca) + content-length exato dos bytes, status
// 200 exigido em cópia/backup/promoção/runtime e assinatura
// de conferência cobrindo status+content-type+bytes; texto
// essencial de 4-8 MB (config) cacheia em runtime; runtime não
// essencial com teto total e evicção dos mais antigos;
// backup só do que a promoção substitui (config/slides não
// são copiados nem revertidos) e put runtime de config/
// slide segurado durante a promoção e reaplicado depois;
// put runtime não recria cache apagado (caches.has antes do
// open, rechecagem depois do put e órfão removido).
// Correção pós-reauditoria v2.42/v1.33 (parte SW): Vary
// nunca gravado e match/delete com ignoreVary (cópia
// antiga com Vary:* também acerta offline);
// opaqueredirect/opaque/status 0 de arquivo do app ou
// navegação é redirect recusado (cópia boa ou 504,
// fetch sempre redirect:"follow"); mutações do cache
// em fila por chave serializando a operação REAL
// (prazo de quem chama não cancela a fila), sequência
// por conteúdo, barreira de promoção/rollback e delete
// de cópia inválida condicional; imagem com teto de
// dimensão/decode (lado <= 6000, <= 24 MP, frames
// agregados) parseado em PNG/JPEG/GIF/WebP/ICO/AVIF e
// formato casando com a extensão.
// Correção pós-reauditoria v2.38/v1.29 + v2.39/v1.30 (parte
// SW): app.js/style.css só com HASH EXATO (SHA-256) do arquivo
// entregue — lixo válido com âncoras em comentário/string não
// passa. Index com tokenizer de contexto (atributo entre
// aspas, title RCDATA, script texto cru e noscript como texto
// nunca viram estrutura nem escondem tag; fechamento com
// atributo/aspas tokenizado como no navegador — aspa em nome
// de atributo ou valor sem aspas não esconde a tag seguinte;
// atributos em lista branca por tag, defer só nos dois
// scripts ou em nenhum; teto de tamanho/profundidade e
// varredura linear contra DoS) e manifest com tipos estritos,
// chave duplicada recusada, nome visível de verdade (letra/
// dígito, sem invisível/bidi) e ícones exatamente os locais
// entregues. Toda operação da Cache API tem prazo (fetch/
// install/activate nunca penduram) e a promoção do precache
// só toca no vivo depois de backup verificado por hash, com
// rollback/restauração verificados — parcial/misto nunca
// serve offline. Disfarçado nunca é entregue nem cacheado:
// cópia boa ou 504.

// Cache somente da página (nunca do áudio do stream).
//
// Regras (auditoria 2026-12-27, itens 7, 8, 22 e mitigação do alto 2):
// - config.js NÃO entra no precache: instalar o app, sozinho, não
//   grava o config (que pode conter o link do stream com credencial)
//   no aparelho. Ele só é gravado em runtime, depois de uma busca
//   online com sucesso e content-type de JavaScript — sem isso o
//   shell offline abriria sem config e sem stream. Ou seja: a
//   mitigação reduz a persistência, não a elimina; depois da
//   primeira carga controlada pelo SW, o config continua gravado
//   para o offline funcionar. Eliminar de vez exige link de stream
//   sem credencial ou abrir mão do offline.
// - config.js é network-first com prazo LONGO (15 s SEMPRE, com
//   ou sem cópia em cache): dentro do prazo espera a resposta
//   nova (rede lenta de 4,5 s entrega o config novo, nunca o
//   velho por lentidão); vencido o prazo (timeout) ou sem
//   internet, serve a cópia velha do cache, declarado. Timeout
//   vale em QUALQUER fase: headers rápidos com corpo pendurado
//   também caem para a cópia boa (o abort do prazo não é corpo
//   inválido). Erro HTTP explícito (404/500) e 200 inválido/
//   disfarçado NÃO servem cópia velha: devolvem o erro (ou 504),
//   sem mascarar e sem gravar por cima do cache bom.
// - Redirect de arquivo do shell (config inclusive, precache e
//   runtime): a URL FINAL precisa ser da própria origem, sem
//   credencial embutida. Redirect para outra origem (o que
//   inclui http e host local/privado fora da própria origem)
//   com corpo válido NÃO é entregue nem cacheado sob a chave da
//   própria origem: cópia boa do cache ou 504. Redirect dentro
//   da mesma origem para OUTRO caminho é entregue online, mas
//   nunca cacheado sob a chave do caminho pedido (slides/a.png
//   -> slides/b.png não envenena o offline de a.png); no
//   precache, caminho final diferente reprova o arquivo.
//   "./" e "index.html" são o mesmo caminho para esta regra.
// - Os demais arquivos do shell são network-first com prazo de 4 s:
//   rede lenta/sem internet cai para o cache desta estação.
// - 200 disfarçado não envenena: js/css/manifest/imagem só entram
//   no cache com o content-type esperado (ex.: text/html no lugar
//   de app.js nunca é gravado). Se vier disfarçado e houver cópia
//   boa em cache, ela é servida (config é a exceção acima); sem
//   cópia boa, a resposta da rede é devolvida como veio.
// - Precache: arquivo essencial falhando (rede, HTTP != 200,
//   content-type/corpo/hash inválidos, mesmo após 1 nova
//   tentativa dentro do prazo total único de ~12 s, 12 arquivos
//   em paralelo) faz a instalação FALHAR — a versão anterior
//   continua servindo e o navegador tenta de novo na próxima
//   visita, em vez de instalar incompleto em silêncio. Opcional
//   falhando avisa no console e é recuperado depois: ao ser
//   pedido online, entra no cache em runtime. Promoção do
//   temporário p/ o vivo com backup/restauração (ver install);
//   runtime grava arquivo a arquivo, mas app/style pelo hash
//   exato nunca misturam versão nova com SW velho.
// - cache.put não atrasa a exibição: a resposta volta na hora e a
//   gravação segue em waitUntil.
// - Navegação para rota desconhecida dentro do escopo (sem extensão
//   de arquivo, ou .html): online devolve o que o servidor disser
//   (404 continua 404, nada é cacheado); offline serve o shell.
//   Arquivo desconhecido (.txt, .svg etc.) não recebe shell.
// - SVG nunca entra no Cache Storage (pode conter script e seria
//   servido da própria origem): slide/logo .svg só online; offline
//   ele quebra e o restante do app segue.
// - Órfão ao trocar de estação no mesmo caminho: na ativação, cache
//   de prefixo conhecido (das duas estações) cujas entradas são
//   deste escopo e não é o cache atual é apagado — inclusive o
//   config da estação anterior. Cache da outra estação em outro
//   caminho (entradas fora deste escopo) e cache de prefixo
//   desconhecido nunca são tocados. Cache vazio é mantido: não
//   guarda dado nenhum.
const CACHE = "moria-fm-v68";
const CACHE_PREFIX = "moria-fm-";
const PREFIXOS_CONHECIDOS = ["moria-fm-", "ipueira-fm-"];
// Sem config.js de propósito (ver acima).
// Essencial = sem ele o app instalado/offline quebra: shell,
// manifest, logo e ícones de instalação. Opcional = só og/apple
// (compartilhar/iPhone degradam sem quebrar). Slides de exemplo
// NÃO são precacheados: slide do dono entra no cache ao ser
// exibido online (runtime), exemplo removido não gera 404.
// Logo NÃO é essencial com nome fixo: dono pode usar outro
// caminho de logo; sem logo/logo.png o SW instala do mesmo jeito
// e a logo entra no cache ao ser exibida online.
const ESSENCIAIS = [".", "index.html", "style.css", "app.js",
  "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png",
  "icons/maskable-512.png", "icons/favicon-64.png"];
const OPCIONAIS = ["og.png", "icons/apple-touch-icon.png",
  "logo/logo.png",
  "programacao/domingo.txt", "programacao/segunda.txt",
  "programacao/terca.txt", "programacao/quarta.txt",
  "programacao/quinta.txt", "programacao/sexta.txt",
  "programacao/sabado.txt"];

function escopoPath() {
  return self.registration && self.registration.scope
    ? new URL(self.registration.scope).pathname
    : "/";
}

// Caminho relativo ao escopo, ou null se fora dele (outro app na
// mesma origem não é assunto deste SW).
function relDoEscopo(url) {
  const base = escopoPath();
  if (!url.pathname.startsWith(base)) return null;
  return url.pathname.slice(base.length);
}

// Só arquivos do app entram no cache: título de música da mesma
// origem (musicaAtualUrl), JSON e afins nunca são cacheados.
// .svg fora de propósito (ver cabeçalho).
function ehArquivoDoApp(rel) {
  return /^(?:index\.html|style\.css|app\.js|config\.js|manifest\.webmanifest|og\.png|programacao\/[a-z]+\.txt|(?:logo|icons|slides)\/.+\.(?:png|jpe?g|webp|gif|avif|ico)|)$/.test(rel);
}

function tipoConteudo(res) {
  const ct = res && res.headers && res.headers.get
    ? res.headers.get("content-type")
    : null;
  return ct ? ct.split(";")[0].trim().toLowerCase() : "";
}

// Content-type esperado por arquivo; sem content-type, não grava.
function tipoEsperadoOk(rel, res) {
  const ct = tipoConteudo(res);
  if (!ct) return false;
  if (rel === "" || rel === "index.html") {
    return ct === "text/html" || ct === "application/xhtml+xml";
  }
  if (rel === "style.css") return ct === "text/css";
  if (rel === "app.js" || rel === "config.js") {
    return ct === "text/javascript" || ct === "application/javascript" ||
      ct === "application/x-javascript" || ct === "text/x-javascript" ||
      ct === "application/ecmascript" || ct === "text/ecmascript";
  }
  if (rel === "manifest.webmanifest") {
    return ct === "application/manifest+json" || ct === "application/json" ||
      ct === "text/json" || ct === "application/x-web-app-manifest+json";
  }
  if (rel.startsWith("programacao/")) return ct === "text/plain";
  // logo/icons/slides/og: imagem de verdade, nunca SVG.
  return ct.startsWith("image/") && ct !== "image/svg+xml";
}

// Corpo de verdade, COMPLETO, não só content-type/prefixo:
// 200 vazio/disfarçado, imagem truncada, cauda inválida após
// o marcador/assinatura (HTML colado depois do IEND/EOI,
// config quebrado depois de 1 MB) nunca é entregue nem entra
// no cache. A leitura é em fluxo até o FIM do corpo, sob o
// prazo do fetch (abort no meio = timeout, sobe p/ o fallback
// de cópia boa): a cauda lenta/pendurada também está dentro
// do prazo, e a resposta entregue é reconstruída dos bytes já
// validados — não sobra cauda de rede p/ travar depois.
// Tetos declarados: absoluto 16 MB (texto e imagem); cache
// runtime até 8 MB p/ texto essencial e até 4 MB p/
// imagem; precache nos mesmos tetos (8 MB texto / 4 MB
// imagem) — essencial válido dentro do teto não reprova
// por tamanho (config de 4-8 MB entrega E cacheia em
// runtime, p/ o offline não ficar sem config nem com
// config velho; app/style pelo hash exato, sem teto de
// "grande"). Index/manifest têm teto próprio de validação
// anti-DoS bem menor (256 KB/64 KB, ver indexValido/
// manifestValido): acima dele são inválidos, nunca chegam
// ao ramo "grande" — index/manifest legítimo tem ~6 KB/
// ~0,7 KB. "grande" (válido
// acima do teto de cache do seu tipo, dentro do absoluto:
// texto 8-16 MB, imagem 4-16 MB): valida inteiro, entrega
// online SEM cachear, declarado. Acima do absoluto:
// inválido (504/cópia boa), nunca entrega sem conferir.
const _CRC32_TABELA = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function _crc32(buf, ini, fim) {
  let c = -1;
  for (let i = ini; i < fim; i++) {
    c = _CRC32_TABELA[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ -1) >>> 0;
}
function _u32be(buf, i) {
  return ((buf[i] << 24) | (buf[i + 1] << 16) |
    (buf[i + 2] << 8) | buf[i + 3]) >>> 0;
}
function _ascii(buf, ini, fim) {
  return String.fromCharCode.apply(null, buf.slice(ini, fim));
}
// Imagem completa E com teto de decode (reauditoria
// v2.42/v1.33): arquivo pequeno não vira bomba no celular.
// Teto alinhado ao editor: lado <= 6000 e total <= 24 MP por
// imagem (logo/ícone/slide/og legítimos passam folgados),
// estimativa de bytes decodificados <= 128 MiB e frames de
// animação (APNG/GIF/WebP) com teto agregado de 72 MP. A
// dimensão é parseada em TODOS os formatos (PNG IHDR, JPEG
// SOF, GIF tela lógica + frames, WebP VP8/VP8L/VP8X/ANMF,
// ICO entradas + embutido, AVIF ispe em meta/iprp/ipco; sem
// ispe recusa) e o formato dos bytes tem que casar com a
// extensão do rel (PNG em .jpg recusa). Estrutura inteira
// conferida: truncada ou com cauda após o marcador final
// (HTML colado depois do IEND/EOI/trailer) nunca passa.
const IMG_LADO_MAX = 6000;
const IMG_PIXELS_MAX = 24000000;
const IMG_PIXELS_FRAMES_MAX = 72000000;
const IMG_DECODE_MAX = 128 * 1024 * 1024;
const IMG_FRAMES_MAX = 4096;
function _dimensaoOk(w, h) {
  return Number.isInteger(w) && Number.isInteger(h) &&
    w > 0 && h > 0 && w <= IMG_LADO_MAX && h <= IMG_LADO_MAX &&
    w * h <= IMG_PIXELS_MAX;
}
function _u16le(buf, i) { return buf[i] | (buf[i + 1] << 8); }
function _u32le(buf, i) {
  return (buf[i] | (buf[i + 1] << 8) | (buf[i + 2] << 16) |
    (buf[i + 3] << 24)) >>> 0;
}
function _u24le(buf, i) {
  return buf[i] | (buf[i + 1] << 8) | (buf[i + 2] << 16);
}
// PNG: assinatura inteira, chunks com CRC e nome válido,
// IHDR 1º (dimensão, bit depth/color type em combinação
// válida, compressão/filtro/interlace), PLTE exigido p/
// paleta, IDAT presente, IEND exato no fim. APNG: acTL
// antes do IDAT, fcTL/fdAT com sequência consecutiva,
// frame dentro da tela e agregado com teto. Devolve
// { largura, altura } ou null (o ICO confere o embutido).
function _pngInfo(buf) {
  if (buf.length < 8 || buf[0] !== 0x89 || buf[1] !== 0x50 ||
      buf[2] !== 0x4e || buf[3] !== 0x47 || buf[4] !== 0x0d ||
      buf[5] !== 0x0a || buf[6] !== 0x1a || buf[7] !== 0x0a) {
    return null;
  }
  let pos = 8, primeiro = true, viuIdat = false, viuPlte = false;
  let viuActl = false, largura = 0, altura = 0, tipoCor = -1;
  let bytesPorPixel = 0, framesEsperados = 0, framesVistos = 0;
  let pixelsFrames = 0, seqEsperada = 0;
  while (pos + 12 <= buf.length) {
    const tam = _u32be(buf, pos);
    const nome = _ascii(buf, pos + 4, pos + 8);
    if (tam > 0x7fffffff || pos + 12 + tam > buf.length) return null;
    if (!/^[A-Za-z]{4}$/.test(nome)) return null;
    if (_crc32(buf, pos + 4, pos + 8 + tam) !==
        _u32be(buf, pos + 8 + tam)) return null;
    const dados = pos + 8;
    if (primeiro) {
      if (nome !== "IHDR" || tam !== 13) return null;
      largura = _u32be(buf, dados);
      altura = _u32be(buf, dados + 4);
      if (!_dimensaoOk(largura, altura)) return null;
      const bitDepth = buf[dados + 8];
      tipoCor = buf[dados + 9];
      const canais = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[tipoCor];
      const depths = { 0: [1, 2, 4, 8, 16], 2: [8, 16],
        3: [1, 2, 4, 8], 4: [8, 16], 6: [8, 16] }[tipoCor];
      if (!canais || !depths.includes(bitDepth)) return null;
      if (buf[dados + 10] !== 0 || buf[dados + 11] !== 0 ||
          buf[dados + 12] > 1) return null;
      bytesPorPixel = Math.max(1, Math.ceil(canais * bitDepth / 8));
      if (largura * altura * bytesPorPixel > IMG_DECODE_MAX) {
        return null;
      }
      primeiro = false;
    } else if (nome === "IHDR") {
      return null;
    } else if (nome === "PLTE") {
      if (viuIdat || viuPlte || tipoCor === 0 || tipoCor === 4 ||
          tam === 0 || tam % 3 !== 0 || tam > 768) return null;
      viuPlte = true;
    } else if (nome === "acTL") {
      if (viuActl || viuIdat || tam !== 8) return null;
      viuActl = true;
      framesEsperados = _u32be(buf, dados);
      if (!framesEsperados || framesEsperados > IMG_FRAMES_MAX) {
        return null;
      }
    } else if (nome === "fcTL") {
      if (!viuActl || tam !== 26) return null;
      if (_u32be(buf, dados) !== seqEsperada) return null;
      seqEsperada += 1;
      const fw = _u32be(buf, dados + 4), fh = _u32be(buf, dados + 8);
      const fx = _u32be(buf, dados + 12), fy = _u32be(buf, dados + 16);
      if (!_dimensaoOk(fw, fh) || fx + fw > largura ||
          fy + fh > altura) return null;
      framesVistos += 1;
      pixelsFrames += fw * fh;
      if (framesVistos > IMG_FRAMES_MAX ||
          pixelsFrames > IMG_PIXELS_FRAMES_MAX ||
          pixelsFrames * bytesPorPixel > IMG_DECODE_MAX * 3) {
        return null;
      }
    } else if (nome === "IDAT") {
      if (tipoCor === 3 && !viuPlte) return null;
      viuIdat = true;
    } else if (nome === "fdAT") {
      if (!viuActl || tam < 4 ||
          _u32be(buf, dados) !== seqEsperada) return null;
      seqEsperada += 1;
    } else if (nome === "IEND") {
      if (tam !== 0 || pos + 12 !== buf.length || !viuIdat) return null;
      if (viuActl && framesVistos !== framesEsperados) return null;
      return { largura, altura };
    }
    pos += 12 + tam;
  }
  return null;
}
// JPEG: SOI, segmentos e varreduras (entropia com FF00/RST)
// até o EOI exato. SOF único, antes do SOS, com dimensão/
// precisão/componentes conferidos (amostragem e tabela em
// faixa); SOS com cabeçalho coerente com o SOF. Sem SOF ou
// SOF duplicado recusa — dimensão gigante não passa.
function _jpegValido(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return false;
  const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7,
    0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  let pos = 2, viuSof = false, viuSos = false, componentes = 0;
  while (pos < buf.length) {
    if (buf[pos] !== 0xff || pos + 1 >= buf.length) return false;
    let marcador = buf[pos + 1];
    while (marcador === 0xff) { // bytes de preenchimento
      pos += 1;
      if (pos + 1 >= buf.length) return false;
      marcador = buf[pos + 1];
    }
    if (marcador === 0x00 || marcador === 0xd8) return false;
    if (marcador === 0xd9) {
      return viuSof && viuSos && pos + 2 === buf.length;
    }
    if (marcador === 0x01) { pos += 2; continue; } // TEM
    if (marcador >= 0xd0 && marcador <= 0xd7) return false;
    if (pos + 4 > buf.length) return false;
    const tam = (buf[pos + 2] << 8) | buf[pos + 3];
    if (tam < 2 || pos + 2 + tam > buf.length) return false;
    const dados = pos + 4;
    if (SOF.has(marcador)) {
      if (viuSof || viuSos || tam < 8) return false;
      const precisao = buf[dados];
      const h = (buf[dados + 1] << 8) | buf[dados + 2];
      const w = (buf[dados + 3] << 8) | buf[dados + 4];
      componentes = buf[dados + 5];
      if (![8, 9, 12, 16].includes(precisao)) return false;
      if (!_dimensaoOk(w, h)) return false;
      if (componentes < 1 || componentes > 4 ||
          tam !== 8 + 3 * componentes) return false;
      if (w * h * componentes * Math.ceil(precisao / 8) >
          IMG_DECODE_MAX) return false;
      const ids = new Set();
      let somaAmostragem = 0;
      for (let i = 0; i < componentes; i++) {
        const id = buf[dados + 6 + i * 3];
        const amostragem = buf[dados + 7 + i * 3];
        const tq = buf[dados + 8 + i * 3];
        if (ids.has(id)) return false;
        ids.add(id);
        const ah = amostragem >> 4, av = amostragem & 15;
        if (ah < 1 || ah > 4 || av < 1 || av > 4 || tq > 3) return false;
        somaAmostragem += ah * av;
      }
      if (somaAmostragem > 10) return false;
      viuSof = true;
    }
    if (marcador === 0xda) { // SOS
      if (!viuSof || tam < 6) return false;
      const ns = buf[dados];
      if (ns < 1 || ns > 4 || ns > componentes ||
          tam !== 6 + 2 * ns) return false;
    }
    pos += 2 + tam;
    if (marcador === 0xda) {
      viuSos = true;
      while (pos < buf.length) { // entropia até o próximo marcador
        if (buf[pos] !== 0xff) { pos += 1; continue; }
        if (pos + 1 >= buf.length) return false;
        const prox = buf[pos + 1];
        if (prox === 0x00 || (prox >= 0xd0 && prox <= 0xd7)) {
          pos += 2; continue;
        }
        if (prox === 0xff) { pos += 1; continue; }
        break;
      }
      if (pos >= buf.length) return false;
    }
  }
  return false;
}
// GIF: versão exata, tela lógica com teto, blocos parseados
// (extensões com sub-blocos, imagem com descritor dentro da
// tela, LZW em faixa), trailer 0x3B exato no fim e frames
// agregados com teto.
function _gifValido(buf) {
  if (buf.length < 14) return false;
  const cabecalho = _ascii(buf, 0, 6);
  if (cabecalho !== "GIF87a" && cabecalho !== "GIF89a") return false;
  const w = _u16le(buf, 6), h = _u16le(buf, 8);
  if (!_dimensaoOk(w, h)) return false;
  let pos = 13;
  if (buf[10] & 0x80) { // tabela de cores global
    pos += 3 * (1 << ((buf[10] & 7) + 1));
    if (pos > buf.length) return false;
  }
  let frames = 0, pixelsFrames = 0;
  const subBlocos = () => {
    for (;;) {
      if (pos >= buf.length) return false;
      const tam = buf[pos];
      pos += 1;
      if (tam === 0) return true;
      pos += tam;
      if (pos > buf.length) return false;
    }
  };
  while (pos < buf.length) {
    const tipo = buf[pos];
    pos += 1;
    if (tipo === 0x3b) return frames > 0 && pos === buf.length;
    if (tipo === 0x21) { // extensão
      if (pos >= buf.length) return false;
      const rotulo = buf[pos];
      pos += 1;
      // Primeiro sub-bloco de tamanho fixo conhecido: controle
      // gráfico 4, aplicativo 11, texto puro 12.
      const esperado = rotulo === 0xf9 ? 4
        : rotulo === 0xff ? 11 : rotulo === 0x01 ? 12 : -1;
      if (esperado >= 0 &&
          (pos >= buf.length || buf[pos] !== esperado)) return false;
      if (!subBlocos()) return false;
      continue;
    }
    if (tipo === 0x2c) { // descritor de imagem
      if (pos + 9 > buf.length) return false;
      const left = _u16le(buf, pos), top = _u16le(buf, pos + 2);
      const fw = _u16le(buf, pos + 4), fh = _u16le(buf, pos + 6);
      const packed = buf[pos + 8];
      pos += 9;
      if (!_dimensaoOk(fw, fh) || left + fw > w || top + fh > h) {
        return false;
      }
      if (packed & 0x80) { // tabela de cores local
        pos += 3 * (1 << ((packed & 7) + 1));
        if (pos > buf.length) return false;
      }
      if (pos >= buf.length) return false;
      const lzw = buf[pos];
      pos += 1;
      if (lzw < 2 || lzw > 8) return false;
      if (!subBlocos()) return false;
      frames += 1;
      pixelsFrames += fw * fh;
      if (frames > IMG_FRAMES_MAX ||
          pixelsFrames > IMG_PIXELS_FRAMES_MAX) return false;
      continue;
    }
    return false;
  }
  return false;
}
// WebP: RIFF com tamanho exato e chunks dentro do arquivo.
// Dimensão do VP8 (keyframe), VP8L (versão 0) e VP8X (tela);
// animado exige ANIM + ANMF com frame dentro da tela,
// bitstream casando com o frame e agregado com teto.
function _webpDimensaoBitstream(nome, buf, inicio, tam) {
  if (nome === "VP8 ") {
    if (tam < 10 || (buf[inicio] & 1)) return null; // keyframe
    if (buf[inicio + 3] !== 0x9d || buf[inicio + 4] !== 0x01 ||
        buf[inicio + 5] !== 0x2a) return null;
    const w = _u16le(buf, inicio + 6) & 0x3fff;
    const h = _u16le(buf, inicio + 8) & 0x3fff;
    return _dimensaoOk(w, h) ? { w, h } : null;
  }
  if (nome === "VP8L") {
    if (tam < 5 || buf[inicio] !== 0x2f) return null;
    const v = _u32le(buf, inicio + 1);
    if (((v >>> 29) & 7) !== 0) return null; // versão (alpha é o bit 28)
    const w = (v & 0x3fff) + 1, h = ((v >>> 14) & 0x3fff) + 1;
    return _dimensaoOk(w, h) ? { w, h } : null;
  }
  return null;
}
function _webpValido(buf) {
  if (buf.length < 20 || _ascii(buf, 0, 4) !== "RIFF" ||
      _ascii(buf, 8, 12) !== "WEBP") return false;
  if (_u32le(buf, 4) !== buf.length - 8) return false;
  const chunks = [];
  let pos = 12;
  while (pos + 8 <= buf.length) {
    const nome = _ascii(buf, pos, pos + 4);
    const tam = _u32le(buf, pos + 4);
    if (pos + 8 + tam > buf.length) return false;
    chunks.push({ nome, inicio: pos + 8, tam });
    pos += 8 + tam + (tam & 1);
  }
  if (pos !== buf.length || !chunks.length) return false;
  const primeiro = chunks[0];
  if (primeiro.nome === "VP8 " || primeiro.nome === "VP8L") {
    return chunks.length === 1 && !!_webpDimensaoBitstream(
      primeiro.nome, buf, primeiro.inicio, primeiro.tam);
  }
  if (primeiro.nome !== "VP8X" || primeiro.tam !== 10) return false;
  const flags = buf[primeiro.inicio];
  if (flags & 0xc1) return false; // bits reservados
  const animado = !!(flags & 0x02);
  const canvasW = _u24le(buf, primeiro.inicio + 4) + 1;
  const canvasH = _u24le(buf, primeiro.inicio + 7) + 1;
  if (!_dimensaoOk(canvasW, canvasH)) return false;
  let viuAnim = false, viuImagem = false, frames = 0;
  let pixelsFrames = 0;
  for (let i = 1; i < chunks.length; i++) {
    const c = chunks[i];
    if (c.nome === "VP8X") return false;
    if (c.nome === "ANIM") {
      if (!animado || viuAnim || c.tam !== 6) return false;
      viuAnim = true;
      continue;
    }
    if (c.nome === "ANMF") {
      if (!animado || !viuAnim || c.tam < 16) return false;
      const fx = _u24le(buf, c.inicio) * 2;
      const fy = _u24le(buf, c.inicio + 3) * 2;
      const fw = _u24le(buf, c.inicio + 6) + 1;
      const fh = _u24le(buf, c.inicio + 9) + 1;
      if (!_dimensaoOk(fw, fh) || fx + fw > canvasW ||
          fy + fh > canvasH) return false;
      let p = c.inicio + 16;
      const fim = c.inicio + c.tam;
      let imagensFrame = 0;
      while (p + 8 <= fim) {
        const snome = _ascii(buf, p, p + 4);
        const stam = _u32le(buf, p + 4);
        if (p + 8 + stam > fim) return false;
        if (snome === "VP8 " || snome === "VP8L") {
          const d = _webpDimensaoBitstream(snome, buf, p + 8, stam);
          if (!d || d.w !== fw || d.h !== fh) return false;
          imagensFrame += 1;
        } else if (snome !== "ALPH") {
          return false;
        }
        p += 8 + stam + (stam & 1);
      }
      if (p !== fim || imagensFrame !== 1) return false;
      frames += 1;
      pixelsFrames += fw * fh;
      if (frames > IMG_FRAMES_MAX ||
          pixelsFrames > IMG_PIXELS_FRAMES_MAX) return false;
      continue;
    }
    if (c.nome === "VP8 " || c.nome === "VP8L") {
      if (animado || viuImagem) return false;
      const d = _webpDimensaoBitstream(c.nome, buf, c.inicio, c.tam);
      if (!d || d.w !== canvasW || d.h !== canvasH) return false;
      viuImagem = true;
      continue;
    }
    if (["ALPH", "ICCP", "EXIF", "XMP "].includes(c.nome)) continue;
    return false;
  }
  return animado ? (viuAnim && frames > 0) : viuImagem;
}
// ICO: diretório inteiro dentro do arquivo, entradas sem
// sobreposição e embutido válido casando com a entrada —
// PNG pela conferência completa, BMP/DIB pelo cabeçalho
// (largura = entrada, altura = 2x entrada, pixels+paleta+
// máscara cabendo no tamanho declarado).
function _icoValido(buf) {
  if (buf.length < 6 || buf[0] !== 0 || buf[1] !== 0 ||
      buf[2] !== 1 || buf[3] !== 0) return false;
  const qtd = _u16le(buf, 4);
  if (!qtd || qtd > 128 || 6 + qtd * 16 > buf.length) return false;
  const faixas = [];
  for (let i = 0; i < qtd; i++) {
    const base = 6 + i * 16;
    const w = buf[base] || 256, h = buf[base + 1] || 256;
    if (buf[base + 3] !== 0) return false;
    const planos = _u16le(buf, base + 4);
    const bits = _u16le(buf, base + 6);
    const tam = _u32le(buf, base + 8);
    const off = _u32le(buf, base + 12);
    if (planos > 1 || ![0, 1, 4, 8, 16, 24, 32].includes(bits)) {
      return false;
    }
    if (!tam || off < 6 + qtd * 16 || off + tam > buf.length) {
      return false;
    }
    faixas.push([off, off + tam]);
    const embutido = buf.subarray(off, off + tam);
    if (embutido.length >= 8 && embutido[0] === 0x89 &&
        embutido[1] === 0x50) {
      const info = _pngInfo(embutido);
      if (!info || info.largura !== w || info.altura !== h) {
        return false;
      }
    } else {
      if (embutido.length < 40) return false;
      const tamCab = _u32le(embutido, 0);
      if (![40, 108, 124].includes(tamCab) ||
          tamCab > embutido.length) return false;
      if (_u32le(embutido, 4) !== w ||
          _u32le(embutido, 8) !== 2 * h) return false;
      if (_u16le(embutido, 12) !== 1) return false;
      const bpp = _u16le(embutido, 14);
      if (![1, 4, 8, 16, 24, 32].includes(bpp)) return false;
      if (bits && bits !== bpp) return false;
      if (_u32le(embutido, 16) !== 0) return false; // BI_RGB
      const coresUsadas = _u32le(embutido, 32);
      if (bpp <= 8 && coresUsadas > (1 << bpp)) return false;
      const paleta = bpp <= 8 ? (coresUsadas || (1 << bpp)) * 4 : 0;
      const linhaXor = Math.floor((w * bpp + 31) / 32) * 4;
      const linhaAnd = Math.floor((w + 31) / 32) * 4;
      if (tamCab + paleta + (linhaXor + linhaAnd) * h >
          embutido.length) return false;
    }
  }
  faixas.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < faixas.length; i++) {
    if (faixas[i][0] < faixas[i - 1][1]) return false;
  }
  return true;
}
// AVIF ESTÁTICO: caixas ISO-BMFF exatas, ftyp de AVIF
// primeiro, mdat presente e ispe dentro de meta/iprp/ipco
// com dimensão no teto — sem ispe recusa (não dá para
// provar o decode). Animado recusa sempre, em qualquer
// grafia: brand avis/msf1 (major ou compatível), caixa
// moov/trak de sequência e sequence header AV1 legível
// com still_picture=0 — animado não tem teto de frames
// aqui, então não entra (slide animado vira GIF/WebP, que
// têm teto agregado). Coerência do estático: quando o
// sequence header é legível (configOBUs do av1C em ipco
// ou OBUs no início do mdat), a dimensão máxima do
// bitstream tem que caber no teto de decode E casar com
// algum ispe (ispe <= bitstream <= ispe+256 por lado:
// folga p/ encoder que declara máximo um pouco maior que
// o quadro; grade casa com o ispe do tile, alfa com o do
// alfa). ispe mentindo p/ cima (bitstream menor que o
// ispe) ou p/ baixo (bitstream muito maior) recusa.
// Fail-closed (reauditoria v2.43/v1.34): brand compatível
// fora da lista branca (avis/msf1/heis e qualquer outro),
// item derivado grid/iovl/iden, caixa idat, extent do iloc
// fora de mdat ou construction_method != 0, av1C sem
// sequence header e mdat cuja sequência de OBUs não fecha
// inteira ou sem sequence header recusam — padding grande,
// segundo sequence header e mdat extra são parseados, não
// pulados. Resíduo: mentira de dimensão dentro da folga
// de 256/lado só o decode do navegador prova.
// Teto absoluto + vínculo (reauditoria v2.45/v1.36): o
// teto antigo era só RELATIVO (frames <= itens av01), sem
// teto absoluto — declarar milhares de itens av01 (infe
// mínimo) liberava milhares de frames pequenos dentro do
// agregado de pixels, e nada amarrava frame a item: iinf/
// iloc/pitm/ipma ausentes ou apontando p/ outro item
// passavam, extent podia repetir o mesmo quadro, mdat sem
// item dono e ispe/av1C órfãos idem. Agora: no máximo 4
// itens (todos av01; cor+alfa+miniatura+gain map cabem),
// 4 frames no total, exatamente 1 frame por item, e o
// vínculo inteiro confere — iinf (contagem e IDs únicos),
// pitm apontando p/ item av01, iloc com entrada p/ cada
// item (data_reference_index 0, extents sem sobreposição
// cobrindo EXATAMENTE todos os bytes de todos os mdat:
// nenhum byte sem dono, nenhum quadro contado duas
// vezes), ipma associando a cada item exatamente um ispe
// e um av1C (sem ispe/av1C órfão) e o sequence header de
// cada item casando com o ispe DELE. Tetos absolutos
// também em caixas por nível, mdat, extents, sequence
// headers e OBUs por item — arquivo pequeno não vira
// bomba de decode/CPU no celular. Item que não é av01
// (Exif/mime/uri) recusa: o dado dele moraria no mdat sem
// ser OBU (já recusava na prática) ou fora do mdat sem
// vínculo provado; iref (alfa/miniatura referenciados)
// continua fora, como antes.
// Sequence header AV1 (só até max_frame_width/height):
// devolve { w, h, still } ou null se não parsear.
function _av1SeqHeader(buf, inicio, fim) {
  let pos = inicio, bit = 0;
  const ler = (n) => {
    let v = 0;
    for (let i = 0; i < n; i++) {
      if (pos >= fim) throw new Error("seq curta");
      v = v * 2 + ((buf[pos] >> (7 - bit)) & 1);
      bit += 1;
      if (bit === 8) { bit = 0; pos += 1; }
    }
    return v;
  };
  const uvlc = () => {
    let zeros = 0;
    while (!ler(1)) {
      zeros += 1;
      if (zeros > 31) throw new Error("uvlc");
    }
    return zeros ? (Math.pow(2, zeros) - 1) + ler(zeros) : 0;
  };
  try {
    ler(3); // seq_profile
    const still = ler(1);
    const reduzido = ler(1);
    if (reduzido) {
      const nivel = ler(5);
      if (nivel > 7) ler(1); // seq_tier
    } else {
      let modeloDecodificador = false, tamAtraso = 0;
      if (ler(1)) { // timing_info_present
        ler(32); ler(32);
        if (ler(1)) uvlc(); // num_ticks_per_picture
        modeloDecodificador = !!ler(1);
        if (modeloDecodificador) {
          tamAtraso = ler(5) + 1;
          ler(32); ler(5); ler(5);
        }
      }
      const atrasoInicial = !!ler(1);
      const pontos = ler(5) + 1;
      for (let i = 0; i < pontos; i++) {
        ler(12); // operating_point_idc
        const nivel = ler(5);
        if (nivel > 7) ler(1);
        if (modeloDecodificador && ler(1)) {
          ler(tamAtraso); ler(tamAtraso); ler(1);
        }
        if (atrasoInicial && ler(1)) ler(4);
      }
    }
    const wBits = ler(4) + 1, hBits = ler(4) + 1;
    return { w: ler(wBits) + 1, h: ler(hBits) + 1,
      still: !!still };
  } catch (_) {
    return null;
  }
}
// Parseia a sequência de OBUs INTEIRA do trecho (sem teto
// de varredura: padding de 70 KB não esconde o que vem
// depois) e devolve { seqs, frames }: TODOS os sequence
// headers achados e a contagem de quadros (OBU frame=6 ou
// frame header=3; tile group/redundant não contam de novo),
// ou null se a estrutura não fecha (tipo reservado, tamanho
// leb128 quebrado, OBU estourando o trecho, OBU sem tamanho
// que não é o último). Segundo sequence header escondido
// depois de frame/padding entra na lista e é conferido;
// multi-frame com still_picture=1 também é contado (dois
// quadros concatenados não viram "estático" sem teto).
// Tetos absolutos por trecho (frames/seqs/OBUs): estourou,
// recusa na hora sem varrer o resto.
function _av1SeqsNosObus(buf, inicio, fim, tetos) {
  const maxFrames = tetos ? tetos.frames : 1;
  const maxSeqs = tetos ? tetos.seqs : 4;
  const maxObus = tetos ? tetos.obus : 4096;
  const seqs = [];
  let frames = 0, obus = 0;
  let p = inicio;
  const TIPOS_OK = new Set([1, 2, 3, 4, 5, 6, 7, 8, 15]);
  while (p < fim) {
    obus += 1;
    if (obus > maxObus) return null;
    const cab = buf[p];
    if (cab & 0x80) return null; // forbidden bit
    const tipo = (cab >> 3) & 15;
    if (!TIPOS_OK.has(tipo)) return null;
    const extensao = (cab >> 2) & 1;
    const temTam = (cab >> 1) & 1;
    p += 1;
    if (extensao) {
      if (p >= fim) return null;
      p += 1;
    }
    let tam = fim - p;
    if (temTam) {
      let valor = 0, desloc = 0, lidos = 0;
      for (;;) {
        if (p >= fim || lidos >= 8) return null;
        const b = buf[p]; p += 1; lidos += 1;
        valor += (b & 0x7f) * Math.pow(2, desloc);
        desloc += 7;
        if (!(b & 0x80)) break;
      }
      tam = valor;
    }
    if (tam < 0 || p + tam > fim) return null;
    if (tipo === 1) {
      if (seqs.length >= maxSeqs) return null;
      const seq = _av1SeqHeader(buf, p, p + tam);
      if (!seq) return null;
      seqs.push(seq);
    }
    if (tipo === 3 || tipo === 6) {
      frames += 1;
      if (frames > maxFrames) return null;
    }
    p += tam;
    if (!temTam && p !== fim) return null;
  }
  return p === fim ? { seqs, frames } : null;
}
const AVIF_ITENS_MAX = 4;
const AVIF_FRAMES_MAX = 4;
function _avifValido(buf) {
  if (buf.length < 16 || _ascii(buf, 4, 8) !== "ftyp") return false;
  const lerCaixas = (inicio, fim, topo, maximo) => {
    const lista = [];
    let p = inicio;
    while (p + 8 <= fim) {
      if (lista.length >= maximo) return null;
      let tam = _u32be(buf, p);
      const nome = _ascii(buf, p + 4, p + 8);
      let cab = 8;
      if (tam === 1) { // largesize 64 bits: só se couber
        if (p + 16 > fim || _u32be(buf, p + 8) !== 0) return null;
        tam = _u32be(buf, p + 12);
        cab = 16;
        if (tam < 16) return null;
      } else if (tam === 0) {
        if (!topo || nome !== "mdat") return null;
        tam = fim - p;
      }
      if (tam < cab || p + tam > fim) return null;
      lista.push({ nome, inicio: p, tam, cab });
      p += tam;
    }
    return p === fim ? lista : null;
  };
  const caixas = lerCaixas(0, buf.length, true, 16);
  if (!caixas || !caixas.length || caixas[0].nome !== "ftyp") {
    return false;
  }
  const ftyp = caixas[0];
  if (ftyp.tam < ftyp.cab + 8 || ftyp.tam > ftyp.cab + 40 ||
      (ftyp.tam - ftyp.cab) % 4 !== 0) return false;
  const major = _ascii(buf, ftyp.inicio + ftyp.cab,
    ftyp.inicio + ftyp.cab + 4);
  // avis/msf1/heis = sequência (animado): fora, sem exceção,
  // no major E em qualquer compatível. Compatível fora da
  // lista branca de AVIF estático também recusa (fail-closed:
  // brand desconhecido pode ser sequência/derivado).
  if (!/^(?:avif|avio|mif1|mif2)$/.test(major)) return false;
  for (let p = ftyp.inicio + ftyp.cab + 8;
       p + 4 <= ftyp.inicio + ftyp.tam; p += 4) {
    if (!/^(?:avif|avio|mif1|mif2|miaf|MA1A|MA1B)$/
        .test(_ascii(buf, p, p + 4))) return false;
  }
  const unica = (lista, nome) => {
    const achadas = lista.filter((c) => c.nome === nome);
    return achadas.length === 1 ? achadas[0] : null;
  };
  if (!unica(caixas, "ftyp") || !unica(caixas, "meta")) {
    return false;
  }
  // moov = trilha de sequência (animado disfarçado de
  // brand estático): fora.
  if (caixas.some((c) => c.nome === "moov")) return false;
  const mdats = caixas.filter((c) => c.nome === "mdat");
  if (!mdats.length || mdats.length > 8 ||
      mdats.some((c) => c.tam <= c.cab)) return false;
  const meta = unica(caixas, "meta");
  if (meta.tam < meta.cab + 4) return false; // version/flags
  if (_u32be(buf, meta.inicio + meta.cab) !== 0) return false;
  const filhosMeta = lerCaixas(meta.inicio + meta.cab + 4,
    meta.inicio + meta.tam, false, 16);
  if (!filhosMeta) return false;
  // idat = dado de item escondido dentro do meta, fora do
  // mdat parseado: fora. iref = referência p/ item derivado
  // (alfa/miniatura): fora, como antes.
  if (filhosMeta.some((c) => c.nome === "idat" ||
      c.nome === "iref")) return false;
  // Vínculo do meta: hdlr pict, pitm, iloc, iinf e iprp
  // únicos e presentes — sem um deles não dá para amarrar
  // frame a item/propriedade, e AVIF estático de verdade
  // (MIAF) traz todos.
  const hdlr = unica(filhosMeta, "hdlr");
  const pitm = unica(filhosMeta, "pitm");
  const iloc = unica(filhosMeta, "iloc");
  const iinf = unica(filhosMeta, "iinf");
  const iprp = unica(filhosMeta, "iprp");
  if (!hdlr || !pitm || !iloc || !iinf || !iprp) return false;
  if (hdlr.tam < hdlr.cab + 12 ||
      _ascii(buf, hdlr.inicio + hdlr.cab + 8,
        hdlr.inicio + hdlr.cab + 12) !== "pict") return false;
  // Itens: contagem do iinf casando com os infe, IDs únicos
  // não-zero, teto absoluto e só av01 (derivado grid/iovl/
  // iden/tmap e Exif/mime/uri fora — ver cabeçalho).
  if (iinf.tam < iinf.cab + 6) return false;
  const versaoIinf = buf[iinf.inicio + iinf.cab];
  if (versaoIinf > 1) return false;
  const iniEntradas = iinf.inicio + iinf.cab + 4 +
    (versaoIinf === 0 ? 2 : 4);
  if (iniEntradas > iinf.inicio + iinf.tam) return false;
  const contagemIinf = versaoIinf === 0
    ? (buf[iinf.inicio + iinf.cab + 4] << 8) |
      buf[iinf.inicio + iinf.cab + 5]
    : _u32be(buf, iinf.inicio + iinf.cab + 4);
  const infes = lerCaixas(iniEntradas, iinf.inicio + iinf.tam,
    false, AVIF_ITENS_MAX);
  if (!infes || !infes.length ||
      infes.length !== contagemIinf) return false;
  const itens = new Map(); // id -> { extents: [] }
  for (const infe of infes) {
    if (infe.nome !== "infe" || infe.tam < infe.cab + 4) {
      return false;
    }
    const versaoInfe = buf[infe.inicio + infe.cab];
    if (versaoInfe !== 2 && versaoInfe !== 3) return false;
    // v2: version/flags(4) item_ID(2) protection(2) type(4)
    // v3: item_ID(4) protection(2) type(4)
    const iniId = infe.inicio + infe.cab + 4;
    const id = versaoInfe === 2
      ? (buf[iniId] << 8) | buf[iniId + 1]
      : _u32be(buf, iniId);
    const offTipo = iniId + (versaoInfe === 2 ? 4 : 6);
    if (!id || itens.has(id) ||
        offTipo + 4 > infe.inicio + infe.tam) return false;
    if (_ascii(buf, offTipo, offTipo + 4) !== "av01") {
      return false;
    }
    itens.set(id, { extents: [] });
  }
  // pitm: item primário tem que ser um dos av01 declarados.
  if (pitm.tam < pitm.cab + 6) return false;
  const versaoPitm = buf[pitm.inicio + pitm.cab];
  if (versaoPitm > 1) return false;
  const idPrimario = versaoPitm === 0
    ? (buf[pitm.inicio + pitm.cab + 4] << 8) |
      buf[pitm.inicio + pitm.cab + 5]
    : (pitm.tam >= pitm.cab + 8
      ? _u32be(buf, pitm.inicio + pitm.cab + 4) : 0);
  if (!itens.has(idPrimario)) return false;
  // iloc: entrada p/ cada item e só p/ item declarado,
  // data_reference_index 0 (dado neste arquivo, não em
  // referência externa), construction_method 0, todo
  // extent dentro de um mdat, tetos de itens/extents.
  {
    let p = iloc.inicio + iloc.cab;
    const fimIloc = iloc.inicio + iloc.tam;
    if (p + 6 > fimIloc) return false;
    const versaoIloc = buf[p];
    const tamanhos = buf[p + 4], tamanhos2 = buf[p + 5];
    const offsetSize = tamanhos >> 4, lengthSize = tamanhos & 15;
    const baseOffsetSize = tamanhos2 >> 4;
    const indexSize = versaoIloc === 1 || versaoIloc === 2
      ? tamanhos2 & 15 : 0;
    if (![0, 1, 2].includes(versaoIloc) ||
        ![0, 4, 8].includes(offsetSize) ||
        ![0, 4, 8].includes(lengthSize) ||
        ![0, 4, 8].includes(baseOffsetSize) ||
        ![0, 4, 8].includes(indexSize)) return false;
    p += 6;
    const lerN = (n) => {
      let v = 0;
      for (let i = 0; i < n; i++) {
        if (p >= fimIloc) throw new Error("iloc curto");
        v = v * 256 + buf[p]; p += 1;
      }
      return v;
    };
    try {
      const qtdItens = versaoIloc < 2 ? lerN(2) : lerN(4);
      if (qtdItens !== itens.size) return false;
      let totalExtents = 0;
      for (let item = 0; item < qtdItens; item++) {
        const id = lerN(versaoIloc < 2 ? 2 : 4);
        const dono = itens.get(id);
        if (!dono || dono.extents.length) return false;
        let metodo = 0;
        if (versaoIloc === 1 || versaoIloc === 2) {
          metodo = lerN(2) & 15;
        }
        if (metodo !== 0) return false;
        if (lerN(2) !== 0) return false; // data_reference_index
        const baseOffset = lerN(baseOffsetSize);
        const qtdExtents = lerN(2);
        if (!qtdExtents || qtdExtents > 16) return false;
        totalExtents += qtdExtents;
        if (totalExtents > 16) return false;
        for (let e = 0; e < qtdExtents; e++) {
          if (indexSize) lerN(indexSize);
          const off = baseOffset + lerN(offsetSize);
          const len = lerN(lengthSize);
          if (len <= 0 || off < 0 || off + len > buf.length) {
            return false;
          }
          const dentroMdat = mdats.some((m) =>
            off >= m.inicio + m.cab &&
            off + len <= m.inicio + m.tam);
          if (!dentroMdat) return false;
          dono.extents.push([off, len]);
        }
      }
    } catch (_) {
      return false;
    }
    if (p !== fimIloc) return false;
  }
  // Cobertura exata: extents de todos os itens, ordenados,
  // sem sobreposição e cobrindo cada byte de cada mdat —
  // frame sem dono, byte escondido entre extents e mesmo
  // quadro apontado por dois itens recusam.
  {
    const todos = [];
    for (const dono of itens.values()) {
      if (!dono.extents.length) return false;
      todos.push(...dono.extents);
    }
    todos.sort((a, b) => a[0] - b[0]);
    let i = 0;
    for (const mdat of mdats.slice()
        .sort((a, b) => a.inicio - b.inicio)) {
      let cursor = mdat.inicio + mdat.cab;
      const fimMdat = mdat.inicio + mdat.tam;
      while (cursor < fimMdat) {
        if (i >= todos.length || todos[i][0] !== cursor) {
          return false;
        }
        cursor += todos[i][1];
        i += 1;
        if (cursor > fimMdat) return false;
      }
    }
    if (i !== todos.length) return false;
  }
  // Propriedades: ipco único com teto, ipma(s) associando
  // cada item a exatamente um ispe e um av1C, sem órfão.
  const filhosIprp = lerCaixas(iprp.inicio + iprp.cab,
    iprp.inicio + iprp.tam, false, 4);
  if (!filhosIprp) return false;
  const ipco = unica(filhosIprp, "ipco");
  const ipmas = filhosIprp.filter((c) => c.nome === "ipma");
  if (!ipco || !ipmas.length || ipmas.length > 2 ||
      filhosIprp.some((c) => c.nome !== "ipco" &&
        c.nome !== "ipma")) return false;
  const filhosIpco = lerCaixas(ipco.inicio + ipco.cab,
    ipco.inicio + ipco.tam, false, 32);
  if (!filhosIpco || !filhosIpco.length) return false;
  const ispes = filhosIpco.filter((c) => c.nome === "ispe");
  const av1cs = filhosIpco.filter((c) => c.nome === "av1C");
  if (!ispes.length || ispes.length > AVIF_ITENS_MAX ||
      !av1cs.length || av1cs.length > AVIF_ITENS_MAX) {
    return false;
  }
  const dimensaoIspe = new Map(); // caixa -> [w, h]
  for (const ispe of ispes) {
    if (ispe.tam < ispe.cab + 12) return false;
    const w = _u32be(buf, ispe.inicio + ispe.cab + 4);
    const h = _u32be(buf, ispe.inicio + ispe.cab + 8);
    if (!_dimensaoOk(w, h)) return false;
    dimensaoIspe.set(ispe, [w, h]);
  }
  // Associações ipma: item declarado, índice dentro do
  // ipco, sem repetir propriedade no mesmo item.
  const associacoes = new Map(); // id -> Set de índices
  for (const ipma of ipmas) {
    let p = ipma.inicio + ipma.cab;
    const fimIpma = ipma.inicio + ipma.tam;
    if (p + 8 > fimIpma) return false;
    const versaoIpma = buf[p];
    const flagsIpma = _u32be(buf, p) & 0xffffff;
    if (versaoIpma > 1 || (flagsIpma & ~1)) return false;
    const indice15 = flagsIpma & 1;
    p += 4;
    const qtdEntradas = _u32be(buf, p); p += 4;
    if (!qtdEntradas || qtdEntradas > AVIF_ITENS_MAX) {
      return false;
    }
    for (let e = 0; e < qtdEntradas; e++) {
      let id;
      if (versaoIpma === 0) {
        if (p + 3 > fimIpma) return false;
        id = (buf[p] << 8) | buf[p + 1]; p += 2;
      } else {
        if (p + 5 > fimIpma) return false;
        id = _u32be(buf, p); p += 4;
      }
      if (!itens.has(id)) return false;
      const qtdAssoc = buf[p]; p += 1;
      if (!qtdAssoc || qtdAssoc > 16) return false;
      let conjunto = associacoes.get(id);
      if (!conjunto) {
        conjunto = new Set();
        associacoes.set(id, conjunto);
      }
      for (let a = 0; a < qtdAssoc; a++) {
        let indice;
        if (indice15) {
          if (p + 2 > fimIpma) return false;
          indice = ((buf[p] & 0x7f) << 8) | buf[p + 1];
          p += 2;
        } else {
          if (p + 1 > fimIpma) return false;
          indice = buf[p] & 0x7f;
          p += 1;
        }
        if (!indice || indice > filhosIpco.length ||
            conjunto.has(indice)) return false;
        conjunto.add(indice);
      }
    }
    if (p !== fimIpma) return false;
  }
  // Cada item: exatamente um ispe e um av1C associados;
  // nenhum ispe/av1C órfão no ipco.
  const ispeDoItem = new Map();
  const av1cDoItem = new Map();
  const propriedadesUsadas = new Set();
  for (const id of itens.keys()) {
    const conjunto = associacoes.get(id);
    if (!conjunto) return false;
    const doItem = [...conjunto].map((i) => filhosIpco[i - 1]);
    const ispesItem = doItem.filter((c) => c.nome === "ispe");
    const av1csItem = doItem.filter((c) => c.nome === "av1C");
    if (ispesItem.length !== 1 || av1csItem.length !== 1) {
      return false;
    }
    ispeDoItem.set(id, ispesItem[0]);
    av1cDoItem.set(id, av1csItem[0]);
    propriedadesUsadas.add(ispesItem[0]);
    propriedadesUsadas.add(av1csItem[0]);
  }
  if (ispes.some((c) => !propriedadesUsadas.has(c)) ||
      av1cs.some((c) => !propriedadesUsadas.has(c))) {
    return false;
  }
  // av1C: config record (4) + configOBUs opcionais: encoder
  // real (ffmpeg/libaom) grava av1C só com o record, sem
  // configOBUs — nesse caso quem prova é o extent do item
  // parseado inteiro abaixo. Com configOBUs, parse inteiro,
  // no máximo um sequence header, nenhum quadro, e a
  // dimensão casando com o ispe de cada item associado.
  const seqConfere = (seq, ispe) => {
    const [w, h] = dimensaoIspe.get(ispe);
    return seq.still && _dimensaoOk(seq.w, seq.h) &&
      seq.w >= w && seq.w <= w + 256 &&
      seq.h >= h && seq.h <= h + 256;
  };
  for (const av1c of av1cs) {
    const ini = av1c.inicio + av1c.cab;
    const fimCaixa = av1c.inicio + av1c.tam;
    if (fimCaixa - ini < 4) return false;
    if (fimCaixa - ini > 4) {
      const achados = _av1SeqsNosObus(buf, ini + 4, fimCaixa,
        { frames: 0, seqs: 1, obus: 64 });
      if (!achados || achados.seqs.length !== 1) return false;
      for (const [id, caixa] of av1cDoItem) {
        if (caixa === av1c &&
            !seqConfere(achados.seqs[0], ispeDoItem.get(id))) {
          return false;
        }
      }
    }
  }
  // Cada item: extents concatenados parseados OBU a OBU
  // inteiro, exatamente 1 frame (teto absoluto no total),
  // sequence header presente e casando com o ispe do item,
  // agregado de pixels dos itens dentro do teto.
  let framesTotal = 0, pixelsTotal = 0;
  for (const [id, dono] of itens) {
    let dados;
    if (dono.extents.length === 1) {
      const [off, len] = dono.extents[0];
      dados = buf.subarray(off, off + len);
    } else {
      const total = dono.extents.reduce((s, e) => s + e[1], 0);
      dados = new Uint8Array(total);
      let cursor = 0;
      for (const [off, len] of dono.extents) {
        dados.set(buf.subarray(off, off + len), cursor);
        cursor += len;
      }
    }
    const achados = _av1SeqsNosObus(dados, 0, dados.length,
      { frames: 1, seqs: 4, obus: 16384 });
    if (!achados || !achados.seqs.length ||
        achados.frames !== 1) return false;
    framesTotal += achados.frames;
    if (framesTotal > AVIF_FRAMES_MAX) return false;
    const ispe = ispeDoItem.get(id);
    const [w, h] = dimensaoIspe.get(ispe);
    pixelsTotal += w * h;
    if (pixelsTotal > IMG_PIXELS_FRAMES_MAX) return false;
    for (const seq of achados.seqs) {
      if (!seqConfere(seq, ispe)) return false;
    }
  }
  return framesTotal === itens.size;
}
function imagemCompletaValida(buf, rel) {
  if (!buf || buf.length < 12) return false;
  const ext = rel ? String(rel).toLowerCase().split(".").pop() : "";
  if (ext === "png") return !!_pngInfo(buf);
  if (ext === "jpg" || ext === "jpeg") return _jpegValido(buf);
  if (ext === "gif") return _gifValido(buf);
  if (ext === "webp") return _webpValido(buf);
  if (ext === "ico") return _icoValido(buf);
  if (ext === "avif") return _avifValido(buf);
  if (rel) return false;
  return !!_pngInfo(buf) || _jpegValido(buf) || _gifValido(buf) ||
    _webpValido(buf) || _icoValido(buf) || _avifValido(buf);
}
// Config de verdade, não só marcador: estrutura
// window.RADIO_CONFIG = { ... } balanceada (strings e
// comentários respeitados, nada depois do objeto além de ";")
// E sintaxe válida. A sintaxe é conferida COMPILANDO com o
// construtor Function — compilar só faz o parse, o corpo
// nunca é executado (a função criada é descartada sem
// chamada). Se o ambiente bloquear a compilação (CSP sem
// unsafe-eval no worker), vale a estrutura balanceada, para
// não quebrar o app por causa da conferência. Sem isto,
// config com sintaxe quebrada e o marcador RADIO_CONFIG
// entrava no cache por cima da cópia boa.
function configEstruturaOk(texto) {
  const abertura = texto.match(
    /^(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*(?:["']use strict["'];\s*)?(?:window\s*\.\s*)?RADIO_CONFIG\s*=\s*\{/);
  if (!abertura) return false;
  const pilha = [];
  let i = abertura[0].length - 1;
  let estado = "codigo"; // codigo | linha | bloco | aspas
  let aspa = "";
  for (; i < texto.length; i += 1) {
    const c = texto[i];
    const prox = texto[i + 1] || "";
    if (estado === "linha") {
      if (c === "\n") estado = "codigo";
      continue;
    }
    if (estado === "bloco") {
      if (c === "*" && prox === "/") { estado = "codigo"; i += 1; }
      continue;
    }
    if (estado === "aspas") {
      if (c === "\\") { i += 1; continue; }
      if (c === aspa) estado = "codigo";
      continue;
    }
    if (c === "/" && prox === "/") { estado = "linha"; i += 1; continue; }
    if (c === "/" && prox === "*") { estado = "bloco"; i += 1; continue; }
    if (c === '"' || c === "'" || c === "`") {
      estado = "aspas"; aspa = c; continue;
    }
    if (c === "{" || c === "[" || c === "(") { pilha.push(c); continue; }
    if (c === "}" || c === "]" || c === ")") {
      const esperado = c === "}" ? "{" : c === "]" ? "[" : "(";
      if (pilha.pop() !== esperado) return false;
      if (!pilha.length) {
        // Depois do objeto: só ";" e comentários/espaço.
        return /^(?:\s|;|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*$/
          .test(texto.slice(i + 1));
      }
    }
  }
  return false;
}
function configValido(texto) {
  if (!configEstruturaOk(texto)) return false;
  try {
    // Parse apenas: compila e descarta, NUNCA chama.
    new Function(texto);
    return true;
  } catch (erro) {
    // CSP bloqueando compilar não é config inválido.
    return Boolean(erro && (erro.name === "EvalError" ||
      /unsafe-eval|Content Security Policy/i.test(String(erro.message || ""))));
  }
}

// app.js/style.css: HASH EXATO (SHA-256) dos arquivos
// entregues pelo desenvolvedor — âncora em comentário/string
// não passa, e content:"@import"/<div> legítimo no style não
// reprova. Atualizar app/style exige SW novo com o hash novo
// (vão no mesmo pacote); SW velho diante de app novo serve a
// cópia boa dele ou 504, nunca mistura versões. Sem
// crypto.subtle, recusa (fail-closed): SW só roda em contexto
// seguro, onde subtle existe.
const HASH_APP_JS =
  "42a9bd22c413ba31b7fe109ae9019050c040ec2112dec6254a9d524fa8895b48";
const HASH_STYLE_CSS =
  "f089965303bd5c9a5cdc108c1aa2221bd2bcaa43ef8d2d7442ed2302bdbb7f7d";
async function resumoHex(buf, deadline) {
  const cripto = typeof crypto !== "undefined" ? crypto : null;
  if (cripto && cripto.subtle && cripto.subtle.digest) {
    const resumo = await comPrazo(
      cripto.subtle.digest("SHA-256", buf),
      deadline ? Math.max(1, deadline - Date.now()) : 3000, "SHA-256");
    return [...new Uint8Array(resumo)]
      .map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Sem subtle (não deveria acontecer em contexto seguro):
  // CRC32 + tamanho só p/ comparar cópias do cache entre si.
  return "crc32:" + _crc32(buf, 0, buf.length).toString(16);
}
async function hashConfere(buf, esperado) {
  try {
    const cripto = typeof crypto !== "undefined" ? crypto : null;
    if (!cripto || !cripto.subtle || !cripto.subtle.digest) return false;
    return await resumoHex(buf) === esperado;
  } catch (_) {
    return false;
  }
}

// Entidades HTML em valor de atributo: config&#46;js é
// config.js, refr&#101;sh é refresh — comparar sempre o valor
// DECODIFICADO, em qualquer grafia de aspas.
function decodificarEntidades(valor) {
  const nomeadas = { amp: "&", lt: "<", gt: ">", quot: '"',
    apos: "'", period: ".", sol: "/", colon: ":", semi: ";",
    equals: "=", quest: "?", commat: "@", lpar: "(", rpar: ")",
    hyphen: "-", lowbar: "_", num: "#", percnt: "%", plus: "+",
    comma: ",", excl: "!", dollar: "$", ast: "*", tilde: "~" };
  return String(valor).replace(
    /&(#x[0-9a-f]+|#[0-9]+|[a-z][a-z0-9]+);?/gi, (inteiro, corpo) => {
      if (corpo[0] === "#") {
        const codigo = corpo[1] === "x" || corpo[1] === "X"
          ? parseInt(corpo.slice(2), 16) : parseInt(corpo.slice(1), 10);
        return codigo > 0 && codigo <= 0x10ffff &&
            !(codigo >= 0xd800 && codigo <= 0xdfff)
          ? String.fromCodePoint(codigo) : "\uFFFD";
      }
      const letra = nomeadas[corpo.toLowerCase()];
      return letra === undefined ? inteiro : letra;
    });
}

const CSP_ESPERADA = "default-src 'self'; img-src 'self' data: https:; " +
  "media-src https:; connect-src 'self' https:; " +
  "style-src 'self' 'unsafe-inline'; script-src 'self'; " +
  "worker-src 'self'; base-uri 'self'";
// Index: tokenizer com o contexto do navegador, não marcador
// colado nem remoção global de comentário. Comentário só é
// comentário fora de atributo/texto cru; valor entre aspas,
// title (RCDATA), script (texto cru) e noscript (texto com
// scripting ligado) nunca fornecem estrutura (CSP/manifest/
// id/script falsos lá dentro não contam) nem escondem tag
// real depois do fechamento em qualquer grafia (</title/>,
// </script foo>, atributo com ">" dentro das aspas). Recusa:
// atributo fora da lista branca da tag (on*, style, srcset,
// srcdoc... em qualquer grafia), script inline/extra/async/
// module, defer em um script só, refresh/CSP extra, id
// duplicado, referência externa (link/script/img/srcset),
// tag fora da estrutura entregue (iframe/form/base/textarea/
// object...), atributo duplicado, texto não-branco no head.
// Variantes do editor passam: og:url/canonical absolutos,
// og:image/twitter:image absolutos, logoLink sem href.
function indexValido(texto) {
  // Tetos anti-DoS: index entregue tem ~6 KB e profundidade
  // < 10; gigante ou muito aninhado recusa na hora, e a
  // varredura abaixo é linear (sem slice do resto a cada tag,
  // sem includes na pilha, sem busca repetida de comentário).
  if (typeof texto !== "string" || texto.length > 262144) return false;
  const t = texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto;
  const doctype = t.slice(0, 256).match(/^\s*<!doctype\s+html\s*>/i);
  if (!doctype) return false;
  const TAGS_OK = new Set(["html", "head", "meta", "title", "link",
    "noscript", "body", "main", "div", "a", "img", "p",
    "span", "h1", "section", "button", "strong", "svg", "path",
    "input", "select", "option", "nav", "audio", "script"]);
  // style/textarea/template/iframe/form/base/object... fora:
  // o único <style> entregue vive DENTRO do noscript do head
  // (conteúdo conferido como texto, abaixo) e textarea é
  // RCDATA que não existe no index entregue.
  const VAZIAS = new Set(["meta", "link", "img", "input"]);
  // Atributos em lista branca POR TAG (as entregues + as
  // variantes do editor): srcset/imagesrcset, on*, style,
  // srcdoc, action, ping, poster, xlink:href etc. não estão
  // em lista nenhuma e barram em qualquer grafia.
  const ATRIBUTOS_OK = {
    html: ["lang", "class", "id"],
    head: ["class", "id"],
    meta: ["charset", "name", "content", "property", "http-equiv"],
    title: ["class", "id"],
    link: ["rel", "href", "sizes", "type"],
    noscript: ["class", "id"],
    body: ["class", "id"],
    main: ["class", "id", "hidden", "aria-label", "role"],
    div: ["class", "id", "hidden", "aria-label", "role"],
    section: ["class", "id", "hidden", "aria-label", "role"],
    nav: ["class", "id", "hidden", "aria-label", "role"],
    a: ["class", "id", "hidden", "href", "target", "rel",
      "aria-label"],
    img: ["class", "id", "hidden", "src", "alt", "aria-hidden",
      "width", "height"],
    p: ["class", "id", "hidden", "role", "aria-live", "aria-label"],
    span: ["class", "id", "hidden", "aria-hidden", "aria-label",
      "role"],
    h1: ["class", "id", "hidden", "aria-label"],
    button: ["class", "id", "hidden", "type", "aria-label",
      "aria-pressed", "disabled"],
    strong: ["class", "id", "hidden"],
    svg: ["class", "id", "hidden", "viewbox", "aria-hidden",
      "role", "focusable"],
    path: ["class", "id", "d"],
    input: ["class", "id", "hidden", "type", "min", "max", "step",
      "value", "aria-label", "disabled"],
    select: ["class", "id", "hidden", "aria-label", "disabled"],
    option: ["value", "selected", "disabled", "label"],
    audio: ["class", "id", "hidden", "preload", "playsinline"],
    script: ["src", "defer", "type"],
  };
  const META_NAME_OK = new Set(["viewport", "referrer",
    "description", "theme-color", "mobile-web-app-capable",
    "apple-mobile-web-app-capable",
    "apple-mobile-web-app-status-bar-style",
    "apple-mobile-web-app-title", "twitter:image", "twitter:card"]);
  const META_PROPERTY_OK = new Set(["og:title", "og:description",
    "og:type", "og:image", "og:image:type", "og:image:width",
    "og:image:height", "og:url"]);
  const ESSENCIAIS_ID = ["playBtn", "status", "audio", "radioLogo",
    "nowTitle", "logoLink", "installBtn", "social"];
  const pilha = [];
  const contagem = new Map();
  const ids = new Set();
  const scripts = [];
  const metasVistas = new Set();
  let ordem = 0, posHtml = -1, posHead = -1, posBody = -1;
  let headFechou = -1, titulos = 0, csps = 0, posCsp = -1;
  let folhas = 0, posFolha = -1, manifestos = 0, canonicos = 0;
  let noscriptHead = 0, noscriptMain = 0;
  const dentroDe = (tag) => (contagem.get(tag) || 0) > 0;
  const pai = () => pilha[pilha.length - 1] || "";
  const empilhar = (nome) => {
    if (pilha.length >= 64) return false; // profundidade máxima
    pilha.push(nome);
    contagem.set(nome, (contagem.get(nome) || 0) + 1);
    return true;
  };
  const desempilhar = (nome) => {
    if (pilha[pilha.length - 1] !== nome) return false;
    pilha.pop();
    contagem.set(nome, contagem.get(nome) - 1);
    return true;
  };
  const espacoHtml = (c) =>
    c === " " || c === "\t" || c === "\n" || c === "\f" || c === "\r";
  // Fim de uma tag de FECHAMENTO com o tokenizer do navegador:
  // aspas SÓ abrem valor depois de "="; aspa em nome de atributo
  // (</title ">) ou em valor sem aspas (</title a=b">) é texto
  // comum e o ">" seguinte FECHA a tag — a tag depois dela
  // (refresh, handler) é vista, nunca escondida. Valor entre
  // aspas de verdade (</title x="> <meta> ">) esconde o ">"
  // como no navegador. "/" solto antes de outro atributo é
  // reconsumido (</title /x> tem atributo x; </title //> fecha).
  // Devolve a posição depois do ">" ou -1 (EOF/aspa aberta).
  const analisarFimTag = (inicio) => {
    let k = inicio;
    let estado = "antesNome";
    let aspa = "";
    while (k < t.length) {
      const c = t[k];
      if (estado === "aspas") {
        if (c === aspa) estado = "depoisAspas";
        k += 1;
        continue;
      }
      if (estado === "antesNome") {
        if (espacoHtml(c)) { k += 1; continue; }
        if (c === ">") return k + 1;
        if (c === "/") { estado = "autoFecha"; k += 1; continue; }
        if (c === "=") { estado = "nome"; k += 1; continue; }
        estado = "nome"; // reconsume: " ' < são nome de atributo
        continue;
      }
      if (estado === "nome") {
        if (espacoHtml(c)) { estado = "depoisNome"; k += 1; continue; }
        if (c === "/") { estado = "autoFecha"; k += 1; continue; }
        if (c === ">") return k + 1;
        if (c === "=") { estado = "antesValor"; k += 1; continue; }
        k += 1;
        continue;
      }
      if (estado === "depoisNome") {
        if (espacoHtml(c)) { k += 1; continue; }
        if (c === "/") { estado = "autoFecha"; k += 1; continue; }
        if (c === ">") return k + 1;
        if (c === "=") { estado = "antesValor"; k += 1; continue; }
        estado = "nome";
        continue;
      }
      if (estado === "antesValor") {
        if (espacoHtml(c)) { k += 1; continue; }
        if (c === '"' || c === "'") {
          aspa = c; estado = "aspas"; k += 1; continue;
        }
        if (c === ">") return k + 1;
        estado = "semAspas";
        continue;
      }
      if (estado === "semAspas") {
        if (espacoHtml(c)) { estado = "antesNome"; k += 1; continue; }
        if (c === ">") return k + 1;
        k += 1; // " ' = < / são valor sem aspas
        continue;
      }
      if (estado === "depoisAspas") {
        if (espacoHtml(c)) { estado = "antesNome"; k += 1; continue; }
        if (c === "/") { estado = "autoFecha"; k += 1; continue; }
        if (c === ">") return k + 1;
        estado = "antesNome"; // reconsume
        continue;
      }
      // autoFecha: só ">" fecha; outro caractere reconsome.
      if (c === ">") return k + 1;
      estado = "antesNome";
    }
    return -1;
  };
  // Texto cru/RCDATA (script/title/noscript): só o fechamento
  // próprio com delimitador do navegador (espaço, / ou >)
  // encerra — </title/>, </script foo> encerram; </titlex> é
  // texto. Busca linear por "</" (sem regex sobre o resto).
  const textoCru = (nome, inicio) => {
    let busca = inicio;
    for (;;) {
      const abre = t.indexOf("</", busca);
      if (abre < 0) return null;
      const fimNome = abre + 2 + nome.length;
      if (t.slice(abre + 2, fimNome).toLowerCase() === nome) {
        const delim = t[fimNome] || "";
        if (espacoHtml(delim) || delim === "/" || delim === ">") {
          const depois = analisarFimTag(fimNome);
          if (depois < 0) return null;
          return { conteudo: t.slice(inicio, abre), depois };
        }
      }
      busca = abre + 2;
    }
  };
  const httpsOk = (valor) =>
    /^https:\/\/[^\s<>"'\\]+$/i.test(valor.trim());
  let i = doctype[0].length;
  while (i < t.length) {
    const abre = t.indexOf("<", i);
    if (abre < 0) {
      if (!dentroDe("body") && t.slice(i).trim()) return false;
      break;
    }
    // Texto fora do body (head/html) fecha o head no navegador
    // e a CSP seguinte não protegeria: só branco.
    if (!dentroDe("body") && t.slice(i, abre).trim()) return false;
    const prox = t[abre + 1] || "";
    if (!/[a-zA-Z\/!]/.test(prox)) {
      // "<" solto é texto no body; fora dele, barra. "<?" é
      // comentário bogus no navegador: barra em qualquer lugar
      // (dentro de atributo/title/noscript não chega aqui).
      if (prox === "?" || !dentroDe("body")) return false;
      i = abre + 1;
      continue;
    }
    if (prox === "!") {
      // Comentário SÓ aqui, fora de atributo/texto cru: dentro
      // de atributo, title ou noscript, <!-- é texto e não
      // esconde tag nenhuma. Fecha em --> ou --!> (e nas
      // formas abruptas <!--> e <!--->), como o navegador.
      // Busca única por "--": sem varrer o resto duas vezes.
      if (!t.startsWith("<!--", abre)) return false;
      if (t.startsWith("<!-->", abre)) { i = abre + 5; continue; }
      if (t.startsWith("<!--->", abre)) { i = abre + 6; continue; }
      let busca = abre + 4, fim = -1, tamFim = 0;
      for (;;) {
        const p = t.indexOf("--", busca);
        if (p < 0) break;
        if (t[p + 2] === ">") { fim = p; tamFim = 3; break; }
        if (t[p + 2] === "!" && t[p + 3] === ">") {
          fim = p; tamFim = 4; break;
        }
        busca = p + 1;
      }
      if (fim < 0) return false;
      i = fim + tamFim;
      continue;
    }
    if (prox === "/") {
      // Nome da tag de fechamento vai até espaço, / ou > (como
      // no navegador, = " ' fazem parte do nome e não casam com
      // a pilha); o resto é tokenizado por analisarFimTag.
      let fimNome = abre + 2;
      while (fimNome < t.length && !espacoHtml(t[fimNome]) &&
             t[fimNome] !== "/" && t[fimNome] !== ">") {
        fimNome += 1;
        if (fimNome - abre > 34) return false;
      }
      if (fimNome >= t.length || fimNome === abre + 2) return false;
      const nome = t.slice(abre + 2, fimNome).toLowerCase();
      const depois = analisarFimTag(fimNome);
      if (depois < 0) return false;
      if (VAZIAS.has(nome) || !desempilhar(nome)) return false;
      if (nome === "head") headFechou = ordem;
      ordem += 1;
      i = depois;
      continue;
    }
    // Tag de abertura: nome até espaço, / ou >; nome fora da
    // lista (inclusive com = " ' colados) recusa.
    let fimNome = abre + 1;
    while (fimNome < t.length && !espacoHtml(t[fimNome]) &&
           t[fimNome] !== "/" && t[fimNome] !== ">") {
      fimNome += 1;
      if (fimNome - abre > 34) return false;
    }
    if (fimNome >= t.length) return false;
    const nome = t.slice(abre + 1, fimNome).toLowerCase();
    if (!TAGS_OK.has(nome)) return false;
    let j = fimNome;
    const atributos = new Map();
    let autoFecha = false;
    for (;;) {
      while (j < t.length && espacoHtml(t[j])) j += 1;
      if (t.startsWith("/>", j)) { autoFecha = true; j += 2; break; }
      if (t[j] === ">") { j += 1; break; }
      if (j >= t.length || t[j] === "/") return false;
      const iniAttr = j;
      while (j < t.length && !espacoHtml(t[j]) && t[j] !== "/" &&
             t[j] !== ">" && t[j] !== "=") {
        j += 1;
        if (j - iniAttr > 64) return false;
      }
      if (j === iniAttr) return false;
      const chave = t.slice(iniAttr, j).toLowerCase();
      while (j < t.length && espacoHtml(t[j])) j += 1;
      let valor = "";
      if (t[j] === "=") {
        j += 1;
        while (j < t.length && espacoHtml(t[j])) j += 1;
        const aspa = t[j];
        if (aspa === '"' || aspa === "'") {
          // Valor entre aspas é texto: tag/CSP/id lá dentro
          // não é estrutura e não esconde a tag seguinte.
          const fim = t.indexOf(aspa, j + 1);
          if (fim < 0 || fim - j > 8192) return false;
          valor = t.slice(j + 1, fim);
          j = fim + 1;
        } else {
          const iniValor = j;
          while (j < t.length && !espacoHtml(t[j]) && t[j] !== ">") {
            j += 1;
            if (j - iniValor > 8192) return false;
          }
          if (j === iniValor) return false;
          valor = t.slice(iniValor, j);
        }
      }
      if (atributos.has(chave)) return false; // atributo duplicado
      atributos.set(chave, decodificarEntidades(valor));
      if (atributos.size > 16) return false;
    }
    // Regras gerais de atributo, em qualquer grafia.
    const permitidos = ATRIBUTOS_OK[nome] || [];
    for (const [chave, valor] of atributos) {
      if (!permitidos.includes(chave)) return false;
      if (/javascript\s*:/i.test(valor.replace(/[\u0000-\u0020]/g, ""))) {
        return false;
      }
    }
    if (atributos.has("id")) {
      const id = atributos.get("id");
      if (!id || ids.has(id)) return false;
      ids.add(id);
    }
    const minhaOrdem = ordem;
    ordem += 1;
    // Contexto: dentro de svg só path/svg; dentro de select só
    // option; tag de body dentro do head fecharia o head.
    if (dentroDe("svg") && nome !== "path" && nome !== "svg") {
      return false;
    }
    if (nome === "path" && pai() !== "svg") return false;
    if (dentroDe("select") && nome !== "option") return false;
    if (nome === "option" && pai() !== "select") return false;
    if (dentroDe("head") &&
        !["meta", "title", "link", "noscript"].includes(nome)) {
      return false;
    }
    if (nome === "a" && dentroDe("a")) return false;
    if (nome === "html") {
      if (posHtml >= 0 || pilha.length) return false;
      posHtml = minhaOrdem;
    }
    if (nome === "head") {
      if (posHead >= 0 || pai() !== "html") return false;
      posHead = minhaOrdem;
    }
    if (nome === "body") {
      if (posBody >= 0 || pai() !== "html") return false;
      posBody = minhaOrdem;
    }
    if (nome === "meta") {
      if (pai() !== "head") return false;
      const chaves = [...atributos.keys()].sort().join(",");
      if (chaves === "charset") {
        if (atributos.get("charset").trim().toLowerCase() !== "utf-8") {
          return false;
        }
        if (metasVistas.has("charset")) return false;
        metasVistas.add("charset");
      } else if (chaves === "content,name") {
        const nomeMeta = atributos.get("name").trim().toLowerCase();
        if (!META_NAME_OK.has(nomeMeta)) return false;
        if (metasVistas.has("name:" + nomeMeta)) return false;
        metasVistas.add("name:" + nomeMeta);
        const conteudo = atributos.get("content");
        if (nomeMeta === "referrer" &&
            conteudo !== "strict-origin-when-cross-origin") {
          return false;
        }
        if (nomeMeta === "twitter:card" &&
            conteudo !== "summary_large_image") return false;
        if (nomeMeta === "twitter:image" && conteudo !== "og.png" &&
            !/^https:\/\/[^\s<>"']+\/og\.png$/i.test(conteudo)) {
          return false;
        }
      } else if (chaves === "content,property") {
        const prop = atributos.get("property").trim().toLowerCase();
        if (!META_PROPERTY_OK.has(prop)) return false;
        if (metasVistas.has("property:" + prop)) return false;
        metasVistas.add("property:" + prop);
        const conteudo = atributos.get("content");
        if (prop === "og:type" && conteudo !== "website") return false;
        if (prop === "og:image:type" && conteudo !== "image/png") {
          return false;
        }
        if ((prop === "og:image:width" ||
             prop === "og:image:height") &&
            !/^[0-9]+$/.test(conteudo)) return false;
        if (prop === "og:image" && conteudo !== "og.png" &&
            !/^https:\/\/[^\s<>"']+\/og\.png$/i.test(conteudo)) {
          return false;
        }
        if (prop === "og:url" && !httpsOk(conteudo)) return false;
      } else if (chaves === "content,http-equiv") {
        // Só a CSP entregue, sem espaço na grafia (com espaço o
        // navegador pode não reconhecer): refresh e qualquer
        // outro http-equiv, em qualquer grafia, recusam.
        if (atributos.get("http-equiv").toLowerCase() !==
            "content-security-policy") return false;
        csps += 1;
        posCsp = minhaOrdem;
        if (atributos.get("content") !== CSP_ESPERADA) return false;
      } else {
        return false;
      }
    }
    if (nome === "link") {
      if (pai() !== "head") return false;
      const rel = (atributos.get("rel") || "").trim().toLowerCase();
      const href = atributos.get("href") || "";
      if (rel === "stylesheet") {
        folhas += 1; posFolha = minhaOrdem;
        if (href !== "style.css") return false;
        if (atributos.has("type") &&
            atributos.get("type").toLowerCase() !== "text/css") {
          return false;
        }
      } else if (rel === "manifest") {
        manifestos += 1;
        if (href !== "manifest.webmanifest") return false;
      } else if (rel === "icon" || rel === "apple-touch-icon") {
        if (!/^icons\/[a-z0-9._-]+\.png$/i.test(href)) return false;
        if (atributos.has("type") &&
            atributos.get("type").toLowerCase() !== "image/png") {
          return false;
        }
      } else if (rel === "canonical") {
        // Endereço público do editor: absoluto https, um só.
        canonicos += 1;
        if (canonicos > 1 || !httpsOk(href)) return false;
        if (atributos.has("sizes") || atributos.has("type")) {
          return false;
        }
      } else {
        return false; // preload/preconnect/externo: fora
      }
      if (rel !== "icon" && rel !== "apple-touch-icon" &&
          (atributos.has("sizes") ||
           (atributos.has("type") && rel !== "stylesheet"))) {
        return false;
      }
    }
    if (nome === "img") {
      const src = atributos.get("src") || "";
      if (!/^[a-z0-9._~\/-]+$/i.test(src) || src.startsWith("/") ||
          src.endsWith("/") || src.split("/").includes("..")) {
        return false;
      }
    }
    if (nome === "a" && atributos.has("href")) {
      const href = atributos.get("href").trim();
      if (!httpsOk(href) && !/^#[^\s<>"']*$/.test(href)) return false;
    }
    if (nome === "a") {
      if (atributos.has("target") &&
          atributos.get("target") !== "_blank") return false;
      if (atributos.has("rel") &&
          !/^(?:noopener|noreferrer)(?:\s+(?:noopener|noreferrer))*$/
            .test(atributos.get("rel").trim())) return false;
    }
    if (nome === "button" && atributos.has("type") &&
        atributos.get("type").toLowerCase() !== "button") {
      return false;
    }
    if (nome === "input" &&
        (atributos.get("type") || "").toLowerCase() !== "range") {
      return false;
    }
    if (autoFecha && !VAZIAS.has(nome) && nome !== "svg" &&
        nome !== "path") return false;
    // Texto cru/RCDATA: script e title até o fechamento
    // próprio; o conteúdo nunca é estrutura (CSP/id/script
    // falso dentro do title não conta).
    if (nome === "script" || nome === "title") {
      const cru = textoCru(nome, j);
      if (!cru || cru.conteudo.length > 2048) return false;
      if (nome === "title") {
        titulos += 1;
        if (pai() !== "head") return false;
      } else {
        if (cru.conteudo.trim()) return false; // inline: fora
        if (pai() !== "body") return false;
        const tipo = (atributos.get("type") || "").toLowerCase();
        if (tipo && tipo !== "text/javascript" &&
            tipo !== "application/javascript") return false;
        // async/module/nomodule nem entram na lista de
        // atributos/tipos acima. defer só nos DOIS ou em
        // nenhum (conferido no fim): um só inverteria a ordem
        // config->app.
        scripts.push({ src: atributos.get("src") || "",
          defer: atributos.has("defer") });
      }
      i = cru.depois;
      continue;
    }
    if (nome === "noscript") {
      // Com scripting ligado o navegador lê noscript como
      // TEXTO: nada lá dentro é estrutura (CSP, manifest, id,
      // script dentro de noscript não contam) e nenhuma tag
      // perigosa passa disfarçada para o scripting desligado.
      // Só os dois conteúdos entregues, como texto exato: o
      // <style> do head e o <p class="status error"> do main
      // (texto do p é editável, sem tag dentro).
      const cru = textoCru(nome, j);
      if (!cru || cru.conteudo.length > 2048) return false;
      if (pai() === "head") {
        noscriptHead += 1;
        if (noscriptHead > 1 ||
            !/^\s*<style>\s*\.play,\.actions,\.volume-row,\.sleep-row\{display:none!important\}\s*<\/style>\s*$/
              .test(cru.conteudo)) return false;
      } else if (pai() === "main") {
        noscriptMain += 1;
        if (noscriptMain > 1 ||
            !/^\s*<p\s+class=(["'])status error\1\s*>[^<]*<\/p>\s*$/
              .test(cru.conteudo)) return false;
      } else {
        return false;
      }
      i = cru.depois;
      continue;
    }
    if (!VAZIAS.has(nome) && !autoFecha && !empilhar(nome)) {
      return false;
    }
    i = j;
  }
  if (pilha.length) return false;
  if (posHtml !== 0 || posHead !== 1 || posBody < 0 ||
      headFechou < 0 || posBody < headFechou) return false;
  if (titulos !== 1 || csps !== 1 || folhas !== 1 || manifestos !== 1) {
    return false;
  }
  if (posCsp < 0 || posFolha < 0 || posCsp > posFolha) return false;
  if (scripts.length !== 2 || scripts[0].src !== "config.js" ||
      scripts[1].src !== "app.js") return false;
  if (scripts[0].defer !== scripts[1].defer) return false;
  return ESSENCIAIS_ID.every((id) => ids.has(id));
}

// Manifest: tipos estritos e chave duplicada recusada no
// TEXTO (JSON.parse aceitaria a última em silêncio, inclusive
// grafia \u006eame). name/short_name NÃO são fixos da estação:
// o editor pode renomear a rádio e regenera o manifest —
// exigir nome fixo quebraria renomear. Identidade trocada por
// servidor comprometido é resíduo declarado: nome do manifest
// é só exibição (não executa nada; identidade do app vem do
// config/index), e aqui ele é limitado a texto visível curto,
// sem controle/bidi/invisível. Ícones/campos são exatos.
function jsonSemChaveDuplicada(texto) {
  // Profundidade limitada: JSON muito aninhado recusa sem
  // estourar a pilha; número/literal com regex sticky (sem
  // copiar o resto do texto a cada valor).
  let i = 0;
  const n = texto.length;
  const espacos = () => {
    while (i < n && (texto[i] === " " || texto[i] === "\t" ||
           texto[i] === "\n" || texto[i] === "\r")) i += 1;
  };
  const cadeia = () => {
    let saida = "";
    i += 1; // aspas de abertura
    while (i < n) {
      const c = texto[i];
      i += 1;
      if (c === '"') return saida;
      if (c === "\\") {
        const e = texto[i];
        i += 1;
        if (e === "u") {
          saida += String.fromCharCode(parseInt(texto.substr(i, 4), 16));
          i += 4;
        } else {
          saida += { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f" }[e] || e;
        }
      } else {
        saida += c;
      }
    }
    return null;
  };
  const RE_LITERAL =
    /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/y;
  const valor = (profundidade) => {
    if (profundidade > 32) return false;
    espacos();
    const c = texto[i];
    if (c === "{") {
      i += 1;
      const chaves = new Set();
      espacos();
      if (texto[i] === "}") { i += 1; return true; }
      for (;;) {
        espacos();
        if (texto[i] !== '"') return false;
        const chave = cadeia();
        if (chave === null || chaves.has(chave)) return false;
        chaves.add(chave);
        espacos();
        if (texto[i] !== ":") return false;
        i += 1;
        if (!valor(profundidade + 1)) return false;
        espacos();
        if (texto[i] === ",") { i += 1; continue; }
        if (texto[i] === "}") { i += 1; return true; }
        return false;
      }
    }
    if (c === "[") {
      i += 1;
      espacos();
      if (texto[i] === "]") { i += 1; return true; }
      for (;;) {
        if (!valor(profundidade + 1)) return false;
        espacos();
        if (texto[i] === ",") { i += 1; continue; }
        if (texto[i] === "]") { i += 1; return true; }
        return false;
      }
    }
    if (c === '"') return cadeia() !== null;
    RE_LITERAL.lastIndex = i;
    const m = RE_LITERAL.exec(texto);
    if (!m) return false;
    i += m[0].length;
    return true;
  };
  const ok = valor(0);
  espacos();
  return ok && i === n;
}
// Texto visível de verdade: sem controle (C0/C1), sem
// invisível/formatador (ZWSP/ZWNJ/ZWJ, word joiner, soft
// hyphen, variation selector, tag, filler Hangul, braille em
// branco, anotação interlinear, uso privado, não-caractere),
// sem bidi (embedding/override/isolate/marca). E nomeOk ainda
// exige letra ou dígito: só espaço/invisível/combining mark/
// pontuação não é nome.
const TEXTO_VISIVEL =
  /^[^\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\ufffb\ue000-\uf8ff\ufdd0-\ufdef\u{1bca0}-\u{1bca3}\u{1d173}-\u{1d17a}\u{e0000}-\u{e00ff}\u{e0100}-\u{e01ef}\u{f0000}-\u{ffffd}\u{100000}-\u{10fffd}]+$/u;
function manifestValido(texto) {
  if (typeof texto !== "string" || texto.length > 65536) return false;
  if (!jsonSemChaveDuplicada(texto)) return false;
  let m;
  try { m = JSON.parse(texto); } catch (_) { return false; }
  if (!m || typeof m !== "object" || Array.isArray(m)) return false;
  const permitidas = new Set(["background_color", "description", "display",
    "icons", "lang", "name", "orientation", "scope", "short_name",
    "start_url", "theme_color"]);
  if (Object.keys(m).some((k) => !permitidas.has(k))) return false;
  const obrigatorias = ["background_color", "display", "icons", "lang",
    "name", "orientation", "scope", "short_name", "start_url",
    "theme_color"];
  if (obrigatorias.some((k) => !(k in m))) return false;
  const nomeOk = (v, teto) => {
    if (typeof v !== "string" || !v.trim() ||
        Array.from(v).length > teto || !TEXTO_VISIVEL.test(v)) {
      return false;
    }
    // Surrogate solto (JSON "\ud800") não é texto exibível.
    for (let k = 0; k < v.length; k += 1) {
      const codigo = v.charCodeAt(k);
      if (codigo >= 0xd800 && codigo <= 0xdbff) {
        const prox = v.charCodeAt(k + 1);
        if (!(prox >= 0xdc00 && prox <= 0xdfff)) return false;
        k += 1;
      } else if (codigo >= 0xdc00 && codigo <= 0xdfff) {
        return false;
      }
      // Não-caractere terminando em FFFE/FFFF em qualquer plano.
      const ponto = v.codePointAt(k);
      if ((ponto & 0xfffe) === 0xfffe) return false;
    }
    return /[\p{L}\p{N}]/u.test(v);
  };
  if (!nomeOk(m.name, 120) || !nomeOk(m.short_name, 120)) return false;
  if (m.description !== undefined && !nomeOk(m.description, 300)) {
    return false;
  }
  if (![".", "./", "index.html", "./index.html"].includes(m.start_url) ||
      ![".", "./"].includes(m.scope)) return false;
  if (m.display !== "standalone" || m.lang !== "pt-BR" ||
      m.orientation !== "portrait") return false;
  if (typeof m.theme_color !== "string" ||
      typeof m.background_color !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(m.theme_color) ||
      !/^#[0-9a-f]{6}$/i.test(m.background_color)) return false;
  // Ícones exatamente os locais entregues: 3, sem duplicado,
  // sem extra, cada um só com src/sizes/purpose/type exatos
  // (tipo errado, campo faltando ou a mais recusa).
  if (!Array.isArray(m.icons) || m.icons.length !== 3) return false;
  const esperado = {
    "icons/icon-192.png": ["192x192", "any"],
    "icons/icon-512.png": ["512x512", "any"],
    "icons/maskable-512.png": ["512x512", "maskable"]
  };
  const vistos = new Set();
  for (const icone of m.icons) {
    if (!icone || typeof icone !== "object" || Array.isArray(icone)) return false;
    const chaves = Object.keys(icone);
    if (chaves.length !== 4 || chaves.some((k) =>
        !["purpose", "sizes", "src", "type"].includes(k))) return false;
    // src tem que ser STRING exata: array ["icons/..."] coagia
    // p/ a chave certa e "__proto__"/"constructor" resolviam
    // herdadas do objeto — ícone sem maskable/sizes passava.
    const regra = typeof icone.src === "string" &&
      Object.prototype.hasOwnProperty.call(esperado, icone.src)
      ? esperado[icone.src] : null;
    if (!regra || vistos.has(icone.src) || icone.sizes !== regra[0] ||
        icone.purpose !== regra[1] || icone.type !== "image/png") return false;
    vistos.add(icone.src);
  }
  return vistos.size === 3;
}

async function corpoValido(rel, res) {
  // Devolve { bytes, grande } com o corpo INTEIRO validado, ou
  // false. Quem chama entrega/cacheia `bytes` (reconstruído),
  // nunca a resposta original: a cauda já foi lida e conferida
  // dentro do prazo, não sobra rede p/ pendurar depois.
  try {
    const ehImagem = /\.(?:png|jpe?g|webp|gif|avif|ico)$/.test(rel);
    // Runtime cacheia até o teto absoluto (16 MB): config/
    // imagem válidos de 8-16 MB não ficam "online novo,
    // offline velho" em silêncio. Precache segue 8/4 MB.
    // Acima de 16 MB o corpo é recusado inteiro (504 honesto,
    // config sem servir velho), nunca entregue sem cachear.
    const tetoAbsoluto = 16 * 1024 * 1024;
    const tetoCache = tetoAbsoluto;
    const tetoPrecache = (ehImagem ? 4 : 8) * 1024 * 1024;
    // Consome o corpo ORIGINAL uma vez (sem clone/tee): quem
    // chama entrega/cacheia os bytes validados reconstruídos.
    let buf;
    if (res.body && res.body.getReader) {
      const leitor = res.body.getReader();
      const partes = []; let total = 0;
      for (;;) {
        const { done, value } = await leitor.read();
        if (done) break;
        total += value.length;
        if (total > tetoAbsoluto) {
          await comPrazo(leitor.cancel(), 250, "cancelar corpo")
            .catch(() => {});
          return false; // gigante sem conferência: nunca entrega
        }
        partes.push(value);
      }
      buf = new Uint8Array(total);
      let off = 0;
      for (const parte of partes) { buf.set(parte, off); off += parte.length; }
    } else {
      buf = new Uint8Array(await res.arrayBuffer());
      if (buf.length > tetoAbsoluto) return false;
    }
    if (!buf.length) return false;
    const precacheOk = buf.length <= tetoPrecache;
    if (ehImagem) {
      return imagemCompletaValida(buf, rel)
        ? { bytes: buf, grande: buf.length > tetoCache, precacheOk }
        : false;
    }
    if (rel === "app.js" || rel === "style.css") {
      const ok = await hashConfere(buf,
        rel === "app.js" ? HASH_APP_JS : HASH_STYLE_CSS);
      return ok ? { bytes: buf, grande: false, precacheOk: true } : false;
    }
    const texto = new TextDecoder("utf-8", { fatal: true }).decode(buf);
    let ok = false;
    if (rel === "" || rel === "index.html") ok = indexValido(texto);
    else if (rel === "config.js") ok = configValido(texto);
    else if (rel === "manifest.webmanifest") ok = manifestValido(texto);
    else ok = texto.trim().length > 0;
    return ok
      ? { bytes: buf, grande: buf.length > tetoCache, precacheOk }
      : false;
  } catch (erro) {
    // Abort pelo prazo (cabeçalho OU cauda pendurados) NÃO é
    // corpo inválido: sobe p/ quem chamou tratar como timeout
    // (config/shell caem p/ a cópia boa; precache tenta de novo).
    if (erro && (erro.name === "AbortError" || erro.code === 20)) {
      throw erro;
    }
    return false;
  }
}

// TODA operação da Cache API (open/match/put/keys/delete,
// caches.keys/delete) roda com prazo: operação pendurada
// (disco/quota) nunca trava fetch, install nem activate.
// A Cache API não tem cancelamento: quem estoura o prazo
// pode aterrissar depois. Por isso toda mutação entra na
// fila por chave abaixo (a operação real serializa, mesmo
// depois do prazo de quem chamou) e put/delete que mexem no
// cache vivo usam operacaoComGraca — estourou, espera até
// ~1,5 s antes de rollback/restauração, para a instalação
// não desistir no meio de uma aterrissagem iminente.
function comPrazo(promessa, ms, rotulo) {
  let timer = null;
  const prazo = new Promise((_, rejeita) => {
    timer = setTimeout(
      () => rejeita(new Error(rotulo + ": prazo esgotado")), ms);
  });
  return Promise.race([promessa, prazo])
    .finally(() => { if (timer) clearTimeout(timer); });
}
// Executa fn() (que dispara a operação) só se ainda há prazo
// até o deadline absoluto; devolve/rejeita dentro dele.
function executarComPrazo(fn, deadline, rotulo) {
  const restante = deadline - Date.now();
  if (restante <= 0) {
    return Promise.reject(new Error(rotulo + ": prazo esgotado"));
  }
  let promessa;
  try {
    promessa = fn();
  } catch (erro) {
    return Promise.reject(erro);
  }
  return comPrazo(Promise.resolve(promessa), restante, rotulo);
}
async function operacaoComGraca(fn, deadline, rotulo) {
  const restante = deadline - Date.now();
  if (restante <= 0) throw new Error(rotulo + ": prazo esgotado");
  const operacao = Promise.resolve(fn());
  try {
    return await comPrazo(operacao, restante, rotulo);
  } catch (erro) {
    // Graça p/ a operação assentar antes de quem chamou mexer
    // no mesmo cache (rollback/restauração/limpeza).
    await comPrazo(operacao.then(() => null, () => null),
      1500, rotulo).catch(() => {});
    throw erro;
  }
}
// Fila de mutação por chave (cache + URL), serializando a
// operação REAL da Cache API — não só a corrida com prazo de
// quem chama (reauditoria v2.42/v1.33). Put/delete seguinte
// da mesma chave espera o anterior assentar de verdade, então
// put lento antigo não aterrissa depois do novo, delete de
// cópia inválida não apaga cópia gravada depois do match
// (ele reconfere na execução) e promoção/rollback não são
// sobrescritos por put runtime de fetch anterior à barreira.
// O prazo de quem chama continua valendo por fora
// (executarComPrazo/operacaoComGraca): waitUntil/install não
// penduram, mas a fila interna segue a operação real.
// caches.delete de um cache inteiro entra na mesma ordem:
// espera as mutações já enfileiradas daquele cache e as
// mutações seguintes esperam ele.
// Sequência por conteúdo: put runtime carrega a sequência do
// início do fetch; fetch mais antigo enfileirado depois de um
// mais novo da mesma chave é ignorado, nunca sobrescreve.
// Barreira de promoção/rollback: put runtime de arquivo do
// precache (shell/ícones/og/logo padrão) cujo fetch começou
// antes/durante a barreira é ignorado — o temporário é a
// cópia autoritativa e segurar o put travaria a promoção na
// mesma fila de chave. Put de config/slide/logo próprio
// (não promovido) é SEGURADO durante a barreira e reaplicado
// depois dela: config novo buscado ao abrir o app enquanto
// o SW novo instala não derruba a instalação, não é perdido
// nem revertido pelo rollback (que só mexe nas chaves
// promovidas). Put já em execução quando a barreira abre
// pode aterrissar no meio: a verificação da promoção só
// confere as chaves promovidas (e re-promove a divergente),
// então config/slide mais novo no vivo é tolerado.
// Resíduos declarados da plataforma: a fila é DESTA instância
// do SW — outra instância (versão anterior ainda ativa) tem
// fila própria, mas grava no cache do nome dela (nome novo a
// cada versão) e, depois que esta ativa, o put runtime dela
// é barrado por souAtivoOuDesconhecido; com o MESMO nome de
// cache nas duas, a janela durante a promoção continua sem
// trava entre instâncias (a Cache API não tem lock) —
// mitigada: backup/verificação/rollback só tratam das
// chaves substituídas, config/slide da outra instância não
// reprova nem é revertido, e chave do shell divergente é
// re-promovida uma vez antes de reprovar. E
// operação que nunca assenta segura a fila daquela chave:
// sem cancelamento na Cache API, liberar a fila reabriria a
// corrida — quem chama vence pelo prazo, a fila espera. E o
// navegador pode encerrar o SW com a fila ainda drenando
// depois do prazo: a próxima instalação apaga tmp/backup
// velhos e refaz a promoção, e cópia do vivo é sempre
// reconferida no match — fila interrompida não vira mistura
// servida em silêncio no nome novo de cache da versão.
const _filasMutacao = new Map(); // chave -> { cauda, maiorSeq }
const _apagamentosCache = new Map(); // nome -> cauda do delete
let _seqConteudo = 0;
let _epocaBarreira = 0;
let _barreiraAtiva = false;
function urlChaveFila(pedido) {
  try {
    const bruto = pedido && pedido.url ? pedido.url : String(pedido);
    const base = self.registration && self.registration.scope
      ? self.registration.scope : self.location.href;
    const url = new URL(bruto, base);
    return url.origin + url.pathname;
  } catch (_) {
    return String(pedido && pedido.url ? pedido.url : pedido);
  }
}
function enfileirarMutacao(nomeCache, url, operacao, opcoes) {
  const chave = nomeCache + "\n" + urlChaveFila(url);
  let fila = _filasMutacao.get(chave);
  if (!fila) {
    fila = { cauda: Promise.resolve(), maiorSeq: -1 };
    _filasMutacao.set(chave, fila);
  }
  const seq = opcoes ? opcoes.seq : undefined;
  if (seq !== undefined) {
    if (seq < fila.maiorSeq) return Promise.resolve(false);
    fila.maiorSeq = seq;
  }
  const anterior = fila.cauda;
  const apagarAnterior = _apagamentosCache.get(nomeCache) ||
    Promise.resolve();
  const execucao = Promise.allSettled([anterior, apagarAnterior])
    .then(async () => {
      // verificar pode ser assíncrono (esperar a barreira de
      // promoção fechar): a fila segura a operação real.
      if (opcoes && opcoes.verificar &&
          !(await opcoes.verificar())) {
        return false;
      }
      return operacao();
    });
  // A cauda nunca rejeita: falha de uma operação não trava a
  // fila nem vira rejeição não tratada de quem já desistiu
  // pelo prazo.
  fila.cauda = execucao.then(() => null, () => null);
  return execucao;
}
function enfileirarApagarCache(nomeCache, operacao) {
  const anteriores = [];
  for (const [chave, fila] of _filasMutacao) {
    if (chave.startsWith(nomeCache + "\n")) anteriores.push(fila.cauda);
  }
  const apagarAnterior = _apagamentosCache.get(nomeCache);
  if (apagarAnterior) anteriores.push(apagarAnterior);
  const execucao = Promise.allSettled(anteriores).then(operacao);
  _apagamentosCache.set(nomeCache,
    execucao.then(() => null, () => null));
  return execucao;
}
function proximaSeqConteudo() { _seqConteudo += 1; return _seqConteudo; }
function capturarEpocaBarreira() { return _epocaBarreira; }
const _esperasBarreira = [];
function abrirBarreiraPromocao() {
  _epocaBarreira += 1;
  _barreiraAtiva = true;
}
function fecharBarreiraPromocao() {
  _barreiraAtiva = false;
  _epocaBarreira += 1;
  for (const resolver of _esperasBarreira.splice(0)) resolver();
}
function barreiraPermitePutRuntime(epocaCapturada) {
  return !_barreiraAtiva && epocaCapturada === _epocaBarreira;
}
// Segura o put até a barreira fechar (promoção+rollback são
// limitados pelos prazos da instalação); estourou a espera,
// desiste do put em vez de segurar a fila p/ sempre — o
// próximo fetch regrava.
function esperarBarreiraFechar(ms) {
  if (!_barreiraAtiva) return Promise.resolve(true);
  return new Promise((resolver) => {
    const timer = setTimeout(() => resolver(false), ms);
    _esperasBarreira.push(() => {
      clearTimeout(timer);
      resolver(true);
    });
  });
}
// Arquivos que a promoção substitui (precache): put runtime
// anterior à barreira deles é descartado, nunca segurado
// (segurar travaria a promoção na fila da mesma chave).
const RELS_PRECACHE = new Set(ESSENCIAIS.concat(OPCIONAIS)
  .map((path) => path === "." ? "" : path));
// Put runtime não recria cache depois que outro SW assumiu:
// "ativo" = esta instância é a ativa (pode até recriar o
// cache se o usuário limpou o armazenamento); "outro" =
// outra instância assumiu ou esta está esperando/redundante
// (não grava mais; cache apagado na ativação não renasce
// por put tardio); "desconhecido" = sem ativo detectável
// (primeira instalação), grava só se o cache já existe ou
// nunca existiu nesta instância (ver put runtime).
function estadoAtivo() {
  try {
    const registro = self.registration;
    const eu = self.serviceWorker;
    if (eu && eu.state === "redundant") return "outro";
    if (registro && registro.active &&
        (registro.active === eu || registro.active === self)) {
      return "ativo";
    }
    // Outro SW é o ativo: esta instância é velha, mesmo que
    // o state dela ainda diga "activated" (instância antiga
    // que não foi encerrada) — put dela recriava o cache
    // apagado na ativação do novo.
    if (registro && registro.active) return "outro";
    if (eu && eu.state) {
      if (eu.state === "activated" || eu.state === "activating") {
        return "ativo";
      }
      // installing/installed (esperando): quem serve fetch é
      // o ativo; esta instância não grava runtime.
      return registro && registro.active ? "outro" : "desconhecido";
    }
    if (registro && registro.active) return "outro";
    return "desconhecido";
  } catch (_) {
    return "desconhecido";
  }
}
function souAtivoOuDesconhecido() {
  return estadoAtivo() !== "outro";
}
// Teto total do runtime NÃO essencial (slides/logo/ícones
// fora do precache essencial e og): sem teto, slide acumula
// até a quota estourar e a instalação nunca mais promove.
// Teto de 40 MB e de 256 entradas, evicção dos mais antigos
// (ordem de gravação/uso nesta instância; a Cache API não
// tem timestamp — LRU aproximado) só de não essencial,
// nunca de shell/config/manifest/ícone essencial, e nunca
// da entrada recém-gravada. Contabilidade em memória,
// semeada uma vez por instância lendo o tamanho real das
// entradas não essenciais (header pode mentir em cópia
// plantada); put/match/delete atualizam, instalação
// invalida. Entrada plantada por outra instância depois da
// semente só entra na conta na próxima instância — resíduo
// declarado, o teto volta a valer na semente seguinte.
// Evicção é melhor-esforço em segundo plano (waitUntil):
// falha de evicção não derruba a exibição nem a gravação.
const RUNTIME_TETO_BYTES = 40 * 1024 * 1024;
const RUNTIME_TETO_ENTRADAS = 256;
const ESSENCIAIS_CACHE = new Set(["", "index.html", "style.css",
  "app.js", "config.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png",
  "icons/maskable-512.png", "icons/favicon-64.png"]);
const _runtimeTamanhos = new Map(); // url -> bytes, antigo->novo
let _runtimeSemeado = false;
let _sementeRestante = null; // urls ainda não medidas (retomável)
let _filaTetoRuntime = Promise.resolve();
// Cache vivo já existiu nesta instância? Distingue "nunca
// criado" (primeira gravação pode criar) de "apagado por
// outro SW/ativação" (put tardio não recria órfão).
let _cacheVivoExistiu = false;
function relDaUrlCache(url) {
  try {
    const rel = relDoEscopo(new URL(url));
    return rel === null ? null : rel.toLowerCase();
  } catch (_) {
    return null;
  }
}
function ehEvictavelRuntime(rel) {
  return rel !== null && ehArquivoDoApp(rel) &&
    !ESSENCIAIS_CACHE.has(rel);
}
function invalidarContabilidadeRuntime() {
  _runtimeSemeado = false;
  _sementeRestante = null;
  _runtimeTamanhos.clear();
}
function registrarTamanhoRuntime(url, bytes) {
  _runtimeTamanhos.delete(url);
  _runtimeTamanhos.set(url, bytes);
}
async function semearContabilidadeRuntime(cache, limite) {
  if (_runtimeSemeado) return;
  // Retomável: aparelho lento com muitos slides não zera o
  // progresso a cada passada (antes, estourar o limite no
  // meio descartava tudo e a evicção nunca acontecia). O
  // parcial medido já entra em _runtimeTamanhos e a passada
  // evicta pelo conhecido; a próxima continua de onde parou.
  if (!_sementeRestante) {
    const chaves = await comPrazo(cache.keys(), 5000,
      "listar runtime");
    _sementeRestante = chaves
      .filter((pedido) =>
        ehEvictavelRuntime(relDaUrlCache(pedido.url)) &&
        !_runtimeTamanhos.has(pedido.url))
      .map((pedido) => pedido.url);
  }
  while (_sementeRestante.length) {
    const restanteMs = limite - Date.now();
    if (restanteMs <= 0) return; // continua na próxima
    const url = _sementeRestante[0];
    const prazoEntrada = Math.min(2000, restanteMs);
    const resposta = await comPrazo(
      cache.match(url, { ignoreVary: true }), prazoEntrada,
      "ler runtime").catch(() => null);
    // Medição em FLUXO com teto: entrada plantada gigante
    // (60 MB com content-length mentindo) não é lida inteira
    // p/ a memória do SW — acima do teto de runtime (16 MB,
    // maior entrada válida) ela é inválida e sai do cache,
    // sem contar como tamanho conhecido.
    let tamanho = null, gigante = false;
    if (resposta) {
      const declarado = resposta.headers
        ? Number(resposta.headers.get("content-length")) : NaN;
      if (Number.isFinite(declarado) &&
          declarado > 16 * 1024 * 1024) {
        gigante = true;
        await cancelarComPrazo(resposta);
      } else if (resposta.body && resposta.body.getReader) {
        try {
          const leitor = resposta.body.getReader();
          let total = 0;
          const prazoLeitura = Date.now() +
            Math.max(1, Math.min(2000, limite - Date.now()));
          for (;;) {
            const { done, value } = await executarComPrazo(
              () => leitor.read(), prazoLeitura,
              "medir runtime");
            if (done) break;
            total += value.length;
            if (total > 16 * 1024 * 1024) {
              gigante = true;
              await comPrazo(leitor.cancel(), 250,
                "cancelar corpo").catch(() => {});
              break;
            }
          }
          if (!gigante) tamanho = total;
        } catch (_) {
          tamanho = null;
        }
      } else {
        // Sem fluxo legível: content-length honesto dentro do
        // teto vale; sem ele, estima pelo teto de imagem em
        // vez de arrayBuffer() sem teto.
        tamanho = Number.isFinite(declarado) && declarado >= 0
          ? declarado : null;
      }
    }
    _sementeRestante.shift();
    if (_runtimeTamanhos.has(url)) continue; // put mais novo
    if (gigante) {
      await comPrazo(cache.delete(url, { ignoreVary: true }),
        2000, "descartar runtime gigante").catch(() => false);
      continue;
    }
    _runtimeTamanhos.set(url,
      tamanho !== null ? tamanho : 4 * 1024 * 1024);
  }
  _sementeRestante = null;
  _runtimeSemeado = true;
}
async function passadaTetoRuntime(cache, preservarUrl, liberarBytes) {
  const limite = Date.now() + 10000;
  // Semente com orçamento menor que o da passada: sobra
  // tempo p/ evictar pelo parcial conhecido na mesma
  // passada (semear até o limite e não evictar nada era o
  // teto letra-morta em aparelho lento).
  await semearContabilidadeRuntime(cache, Date.now() + 7000);
  // Mesmo com semente incompleta, evicta pelo parcial
  // conhecido (e conta o restante não medido na quantidade):
  // semente lenta não vira teto letra-morta.
  let total = 0;
  for (const bytes of _runtimeTamanhos.values()) total += bytes;
  const restanteQtd = _sementeRestante
    ? _sementeRestante.length : 0;
  if (restanteQtd) {
    // Restante não medido entra estimado pela média do
    // conhecido (ou teto de imagem): sem isto o parcial
    // conhecido fica abaixo do teto e nada evicta.
    const media = _runtimeTamanhos.size
      ? total / _runtimeTamanhos.size : 4 * 1024 * 1024;
    total += media * restanteQtd;
  }
  let qtd = _runtimeTamanhos.size + restanteQtd;
  // liberarBytes (put bateu na quota): evicta pelo menos o
  // tamanho da entrada nova, mesmo se o total conhecido já
  // estava abaixo do teto (quota pode estar cheia de outra
  // coisa); sem ele, vale o teto total.
  const teto = liberarBytes
    ? Math.min(RUNTIME_TETO_BYTES,
        Math.max(0, total - liberarBytes))
    : RUNTIME_TETO_BYTES;
  if (total <= teto && qtd <= RUNTIME_TETO_ENTRADAS) return;
  for (const [url, bytes] of [..._runtimeTamanhos]) {
    if (total <= teto && qtd <= RUNTIME_TETO_ENTRADAS) break;
    if (url === preservarUrl) continue;
    if (Date.now() > limite) break;
    // Delete direto (sem fila da chave): enfileirar e esperar
    // aqui poderia travar em ciclo com o put daquela chave,
    // que também espera a passada dele. Put em voo da chave
    // evictada pode aterrissar depois e recriar a entrada —
    // a passada desse put reavalia o teto no fim.
    await comPrazo(cache.delete(url, { ignoreVary: true }),
      5000, "evictar runtime").catch(() => false);
    _runtimeTamanhos.delete(url);
    total -= bytes;
    qtd -= 1;
  }
}
function aplicarTetoRuntime(cache, preservarUrl, liberarBytes) {
  const passada = _filaTetoRuntime
    .then(() => passadaTetoRuntime(cache, preservarUrl,
      liberarBytes))
    .catch((erro) => {
      console.warn("SW: evicção do runtime falhou", erro);
    });
  _filaTetoRuntime = passada.then(() => null, () => null);
  return passada;
}
// Evicção barata antes da promoção (quota cheia de slide
// não pode impedir o shell novo de gravar): só contagem e
// content-length das entradas não essenciais fora do que
// será substituído, com orçamento curto p/ não comer o
// prazo da promoção; melhor-esforço, nunca reprova a
// instalação. content-length plantado mentindo subconta
// aqui — a semente do runtime mede os bytes de verdade na
// próxima gravação de slide/logo/ícone.
async function evictarExcessoInstalacao(cache, protegidas,
    deadline) {
  try {
    const limite = Math.min(deadline - 1500, Date.now() + 1000);
    if (limite - Date.now() <= 0) return;
    const chaves = await comPrazo(cache.keys(),
      Math.max(1, limite - Date.now()), "listar vivo");
    const candidatos = chaves.filter((pedido) =>
      ehEvictavelRuntime(relDaUrlCache(pedido.url)) &&
      !protegidas.has(pedido.url));
    if (!candidatos.length) return;
    const tamanhos = new Map();
    let total = 0;
    for (const pedido of candidatos) {
      if (Date.now() > limite) break;
      const resposta = await comPrazo(
        cache.match(pedido, { ignoreVary: true }),
        Math.max(1, limite - Date.now()), "medir vivo")
        .catch(() => null);
      const bruto = resposta && resposta.headers
        ? Number(resposta.headers.get("content-length")) : NaN;
      const tam = Number.isFinite(bruto) && bruto > 0 &&
          bruto <= 16 * 1024 * 1024 ? bruto : 0;
      tamanhos.set(pedido.url, tam);
      total += tam;
    }
    let qtd = candidatos.length;
    for (const pedido of candidatos) {
      if (total <= RUNTIME_TETO_BYTES &&
          qtd <= RUNTIME_TETO_ENTRADAS) break;
      await comPrazo(cache.delete(pedido, { ignoreVary: true }),
        1000, "evictar na instalação").catch(() => false);
      total -= tamanhos.get(pedido.url) || 0;
      qtd -= 1;
      invalidarContabilidadeRuntime();
    }
  } catch (_) {}
}
// Cancelar corpo de rede também com prazo: cancel pendurado
// não segura a resposta de erro/fallback.
async function cancelarComPrazo(res, ms) {
  try {
    if (res && res.body && res.body.cancel) {
      await comPrazo(res.body.cancel(), ms || 250, "cancelar corpo");
    }
  } catch (_) {}
}
// Assinatura (status + content-type + tamanho + SHA-256) de
// uma resposta do cache, lida com prazo: é a prova de
// integridade de backup/promoção/rollback. Status e
// content-type entram na assinatura: cópia com status 500
// ou tipo trocado não confere contra a cópia boa, mesmo com
// os mesmos bytes. Os demais headers não entram porque a
// reconstrução (respostaDosBytes) os descarta sempre.
async function bytesDaResposta(resposta, deadline, rotulo,
    teto) {
  // Leitura com teto: entrada plantada gigante (og de 20 MB
  // no vivo) não é lida/hasheada/copiada inteira no backup —
  // estourar o teto lança e quem chama trata como inválida.
  const limiteBytes = teto || 16 * 1024 * 1024;
  const declarado = resposta && resposta.headers
    ? Number(resposta.headers.get("content-length")) : NaN;
  if (Number.isFinite(declarado) && declarado > limiteBytes) {
    await cancelarComPrazo(resposta);
    throw new Error(rotulo + ": entrada acima do teto (" +
      declarado + " bytes)");
  }
  if (resposta.body && resposta.body.getReader) {
    const leitor = resposta.body.getReader();
    const partes = []; let total = 0;
    for (;;) {
      const { done, value } = await executarComPrazo(
        () => leitor.read(), deadline, rotulo);
      if (done) break;
      total += value.length;
      if (total > limiteBytes) {
        await comPrazo(leitor.cancel(), 250, "cancelar corpo")
          .catch(() => {});
        throw new Error(rotulo + ": entrada acima do teto");
      }
      partes.push(value);
    }
    const buf = new Uint8Array(total);
    let off = 0;
    for (const parte of partes) {
      buf.set(parte, off); off += parte.length;
    }
    return buf;
  }
  const buf = new Uint8Array(await executarComPrazo(
    () => resposta.arrayBuffer(), deadline, rotulo));
  if (buf.length > limiteBytes) {
    throw new Error(rotulo + ": entrada acima do teto");
  }
  return buf;
}
function tetoPrecacheRel(rel) {
  return (/\.(?:png|jpe?g|webp|gif|avif|ico)$/.test(rel || "")
    ? 4 : 8) * 1024 * 1024;
}
async function hashDosBytes(buf, deadline) {
  return buf.length + ":" + await resumoHex(buf, deadline);
}
async function assinaturaBytes(status, tipo, buf, deadline) {
  return status + "|" + tipo + "|" +
    await hashDosBytes(buf, deadline);
}
async function hashResposta(resposta, deadline, rotulo, rel) {
  return assinaturaBytes(resposta.status, tipoConteudo(resposta),
    await bytesDaResposta(resposta, deadline, rotulo,
      tetoPrecacheRel(rel)), deadline);
}
async function mapaHashes(cache, chaves, deadline, rotulo) {
  const mapa = new Map();
  for (const pedido of chaves) {
    const resposta = await executarComPrazo(
      () => cache.match(pedido, { ignoreVary: true }),
      deadline, rotulo);
    if (!resposta) throw new Error(rotulo + ": entrada sumiu " + pedido.url);
    mapa.set(pedido.url, await hashResposta(resposta, deadline,
      rotulo, relDaUrlCache(pedido.url)));
  }
  return mapa;
}
// Status fora de 200-599 (600/999 de servidor quebrado ou
// plantado) faz o construtor Response LANÇAR — e o catch do
// fetch servia cópia velha do config / shell na rota
// desconhecida, mascarando erro HTTP explícito. Status
// inválido vira 502 honesto, sem cópia velha; statusText só
// com caracteres que o construtor aceita.
function statusSeguro(status) {
  return Number.isInteger(status) && status >= 200 &&
    status <= 599 ? status : 502;
}
function statusTextSeguro(texto) {
  const limpo = String(texto || "")
    .replace(/[^\x09\x20-\x7e\x80-\xff]/g, "");
  return limpo.slice(0, 200);
}
function respostaDosBytes(res, bytes) {
  // Lista branca de headers: só content-type atravessa a
  // reconstrução, mais o content-length EXATO dos bytes
  // validados. Refresh/Location/Set-Cookie/Clear-Site-Data/
  // Vary/content-encoding e qualquer outro header da rede ou
  // de cópia antiga plantada nunca é entregue nem gravado —
  // cópia offline não redireciona, não limpa dado e não
  // varia. O status é preservado de propósito (não lavado
  // p/ 200): quem copia exige status 200 antes, e cópia com
  // status != 200 continua inválida e é descartada no match,
  // nunca promovida nem servida.
  const headers = new Headers();
  const tipo = res && res.headers && res.headers.get
    ? res.headers.get("content-type") : null;
  if (tipo) headers.set("content-type", tipo);
  headers.set("content-length", String(bytes.length));
  const status = statusSeguro(res.status);
  return new Response(bytes, { status,
    statusText: status === 200 ? "OK" :
      statusTextSeguro(res.statusText),
    headers });
}

// URL final da resposta (depois de redirect) de arquivo do
// shell: só a própria origem, sem credencial. Outra origem
// cobre http (esquema muda a origem) e host local/privado
// estranho; http/localhost só passam quando são a PRÓPRIA
// origem do SW (piloto local), senão o shell nem abriria lá.
function destinoFinalOk(res) {
  if (!res) return true;
  // opaqueredirect/opaque (status 0, URL vazia) é redirect
  // que não dá para conferir: nunca "sem URL = ok".
  if (res.type === "opaqueredirect" || res.type === "opaque" ||
      res.status === 0) return false;
  if (!res.url) return !res.redirected;
  try {
    const final = new URL(res.url);
    if (final.username || final.password) return false;
    return final.origin === self.location.origin;
  } catch (_) {
    return false;
  }
}

// Caminho final (depois de redirect) igual ao pedido?
// "./" (rel "") e "index.html" são equivalentes. Sem URL
// final legível e sem redirect, não reprova; redirected sem
// URL legível (opaqueredirect) NÃO confere.
function caminhoFinalConfere(rel, res) {
  if (!res) return true;
  if (res.type === "opaqueredirect" || res.type === "opaque" ||
      res.status === 0) return false;
  if (!res.url) return !res.redirected;
  try {
    const relFinal = relDoEscopo(new URL(res.url));
    if (relFinal === null) return false;
    const norm = (r) => {
      const baixo = String(r).toLowerCase();
      return baixo === "index.html" ? "" : baixo;
    };
    return norm(relFinal) === norm(rel);
  } catch (_) {
    return false;
  }
}

function assentar(promessa) {
  return promessa.then(() => null, (erro) => erro);
}

// Precache de um arquivo com validação e 1 nova tentativa,
// dentro do PRAZO TOTAL único da instalação (deadline global,
// ~12 s p/ os 12 arquivos em paralelo + promoção): essencial
// pendurado não segura a instalação por 24 s. A 1ª tentativa
// usa até 7 s do prazo; a 2ª, o que restar.
// cache:"reload" para não precachear cópia velha do cache HTTP.
async function precacheUm(cache, nomeCache, path, deadline) {
  const rel = path === "." ? "" : path;
  let ultimoErro = new Error(path + ": prazo total do precache");
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    const restante = deadline - Date.now();
    if (restante <= 250) break;
    let prazo = null;
    try {
      const ctrl = "AbortController" in self ? new AbortController() : null;
      const limite = tentativa === 0 ? Math.min(restante, 7000) : restante;
      prazo = ctrl ? setTimeout(() => ctrl.abort(), limite) : null;
      const res = await fetch(path, { cache: "reload",
        redirect: "follow",
        signal: ctrl ? ctrl.signal : undefined });
      // Prazo continua vivo até corpo validado e gravado:
      // headers rápidos + corpo pendurado não trava a instalação
      // (o abort sobe de corpoValido e vira nova tentativa/falha).
      if (res.status !== 200 || res.type === "opaque" ||
          res.type === "opaqueredirect") {
        throw new Error(path + ": HTTP " + res.status);
      }
      if (!destinoFinalOk(res)) {
        // Redirect p/ outra origem/http/credencial/local: nunca
        // precacheia corpo de fora sob a chave da própria origem.
        await cancelarComPrazo(res);
        throw new Error(path + ": redirect para fora da própria origem");
      }
      if (!caminhoFinalConfere(rel, res)) {
        await cancelarComPrazo(res);
        throw new Error(path + ": redirect para outro caminho da mesma origem");
      }
      if (!tipoEsperadoOk(rel, res)) {
        throw new Error(path + ": content-type inesperado " +
          (tipoConteudo(res) || "(nenhum)"));
      }
      const corpo = await corpoValido(rel, res);
      if (!corpo || !corpo.precacheOk) {
        // Essencial válido dentro do teto de precache declarado
        // (8 MB texto/4 MB imagem; app/style pelo hash) entra;
        // inválido/disfarçado reprova o essencial e pula o
        // opcional c/ aviso (buscado online no runtime).
        throw new Error(path + ": corpo vazio/inválido/disfarçado");
      }
      const chave = new URL(path, self.registration.scope).href;
      // Hash do corpo VALIDADO (antes do put): a conferência
      // do temporário compara contra ESTE hash, não contra o
      // que o tmp disser que gravou — put que aterrissa com
      // bytes trocados/corrompidos reprova a instalação.
      const hashValidado = await assinaturaBytes(res.status,
        tipoConteudo(res), corpo.bytes, deadline);
      const copiaTmp = respostaDosBytes(res, corpo.bytes);
      await operacaoComGraca(() => enfileirarMutacao(nomeCache,
        chave, () => cache.put(new Request(chave), copiaTmp)),
        deadline, path);
      return hashValidado;
    } catch (erro) {
      ultimoErro = erro;
    } finally {
      if (prazo) clearTimeout(prazo);
    }
  }
  throw ultimoErro;
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    // Prazo TOTAL único do precache (~12 s): os 12 arquivos em
    // paralelo, backup e promoção incluídos. Estourou antes de
    // tocar no vivo, instalação falha e a versão anterior
    // continua servindo. Rollback/restauração têm prazo próprio
    // (~8 s): integridade do vivo não fica refém do prazo do
    // precache, mas também nunca pendura a instalação.
    const deadline = Date.now() + 12000;
    // Precache completo em cache TEMPORÁRIO; só promove com
    // todos os essenciais. A Cache API NÃO tem transação nem
    // renomear cache: a promoção é arquivo a arquivo. Por isso
    // (a) o cache vivo tem nome novo a cada versão e a versão
    // anterior, em outro nome, segue servindo até a ativação;
    // (b) se o vivo já tinha entradas (reinstalação do mesmo
    // nome), só as que a promoção vai SUBSTITUIR são copiadas
    // p/ um backup VERIFICADO por assinatura antes de tocar
    // no vivo — config/slides/logo próprio não são copiados,
    // hasheados nem revertidos (muitos slides não estouram o
    // prazo nem a quota da instalação; excesso de runtime não
    // essencial é evictado antes, melhor-esforço). Backup
    // falhando/incompleto/corrompido aborta com o vivo
    // intacto, fora a evicção declarada; entrada substituída
    // com status != 200 é inválida, não entra no backup e o
    // rollback a apaga em vez de restaurá-la;
    // (c) promoção falhando no meio faz rollback dirigido das
    // chaves tentadas (restaura as sobrescritas do backup,
    // apaga as acrescentadas) e verifica as restauradas por
    // assinatura — config/slide mais novo que aterrissou
    // durante a promoção fica, não reprova nem é revertido;
    // (d) rollback falhando, último recurso é repetir o
    // dirigido e, na chave que continuar divergente, apagá-la
    // (shell incompleto degrada offline, não mistura) — o
    // vivo inteiro NUNCA é apagado, config/runtime ficam.
    // Limites
    // declarados: queda de energia no meio da promoção pode
    // deixar o cache novo parcial no disco, mas ele não ativa
    // (a instalação não concluiu) e a próxima instalação o
    // refaz. Operação que estoura o prazo aterrissa na ordem
    // da fila por chave (ver enfileirarMutacao): rollback/
    // restauração enfileirados depois dela vencem no fim,
    // mesmo que a instalação já tenha desistido pelo prazo.
    const tmpNome = CACHE + "-tmp";
    const backupNome = CACHE + "-backup";
    let fase = "preparar"; // preparar|backup|promocao
    let cache = null;
    let backup = null;
    let hashesVivo = new Map(); // url substituída -> assinatura
    const tentadas = []; // pedidos cuja promoção foi tentada
    const limparAuxiliares = async () => {
      // Promoção/rollback mudou entradas do vivo: a conta do
      // teto runtime ressemeia na próxima gravação.
      invalidarContabilidadeRuntime();
      const fimLimpeza = Date.now() + 3000;
      await executarComPrazo(() => enfileirarApagarCache(backupNome,
        () => caches.delete(backupNome)),
        fimLimpeza, "apagar backup").catch(() => {});
      await executarComPrazo(() => enfileirarApagarCache(tmpNome,
        () => caches.delete(tmpNome)),
        fimLimpeza, "apagar temporário").catch(() => {});
    };
    let barreiraAberta = false;
    const fecharBarreira = () => {
      if (barreiraAberta) {
        barreiraAberta = false;
        fecharBarreiraPromocao();
      }
    };
    // Duas tentativas p/ operação de rollback/restauração
    // (falha transitória não pode custar o vivo íntegro).
    const tentarDuas = async (fn, limite, rotulo) => {
      try {
        return await operacaoComGraca(fn, limite, rotulo);
      } catch (_) {
        return operacaoComGraca(fn, limite, rotulo);
      }
    };
    try {
      // Temporário/backup velhos fora, com prazo: se não der
      // p/ apagar, aborta sem tocar no vivo (nada de promover
      // entrada velha escondida no temporário).
      await operacaoComGraca(() => enfileirarApagarCache(tmpNome,
        () => caches.delete(tmpNome)),
        deadline, "apagar temporário velho");
      await operacaoComGraca(() => enfileirarApagarCache(backupNome,
        () => caches.delete(backupNome)),
        deadline, "apagar backup velho");
      const tmp = await executarComPrazo(() => caches.open(tmpNome),
        deadline, "abrir temporário");
      const todos = ESSENCIAIS.concat(OPCIONAIS);
      // Evicção do excesso de runtime ANTES do precache: quota
      // cheia de slide impediria até o temporário de gravar e
      // a instalação nunca atualizaria. Melhor-esforço com
      // orçamento curto; essenciais e arquivos do precache
      // protegidos. Repete antes da promoção (slide que
      // entrou durante o precache).
      cache = await executarComPrazo(() => caches.open(CACHE),
        deadline, "abrir cache vivo");
      _cacheVivoExistiu = true;
      await evictarExcessoInstalacao(cache, new Set(todos.map(
        (path) => new URL(path, self.registration.scope).href)),
        deadline);
      // Opcional pendurado NÃO mata a instalação: opcional tem
      // prazo próprio bem antes do total (reserva p/ backup/
      // promoção) e essencial também reserva a promoção.
      // Antes, og/logo pendurados consumiam os 12 s inteiros
      // e a promoção nascia sem prazo — instalação falhava
      // por arquivo que é só enfeite.
      const deadlineEssencial = deadline - 3000;
      const deadlineOpcional = deadline - 6000;
      const resultados = await Promise.all(todos.map(async (path, i) => {
        try {
          const hash = await precacheUm(tmp, tmpNome, path,
            i < ESSENCIAIS.length ? deadlineEssencial
              : deadlineOpcional);
          return { hash };
        } catch (erro) {
          return erro;
        }
      }));
      // Sucesso é ter hash, não ser instanceof Error: abort
      // de opcional pendurado rejeita com DOMException, que
      // não é Error — classificar por instanceof trataria o
      // opcional abortado como precacheado e a conferência
      // do temporário reprovaria a instalação inteira.
      const erros = resultados.map((r) => r && r.hash ? null
        : (r instanceof Error ? r
          : new Error(String((r && r.message) || r ||
              "precache falhou"))));
      const hashesValidados = new Map();
      resultados.forEach((r, i) => {
        if (!erros[i] && r && r.hash) {
          hashesValidados.set(
            new URL(todos[i], self.registration.scope).href, r.hash);
        }
      });
      const falhas = ESSENCIAIS.filter((_, i) => erros[i]);
      if (falhas.length) {
        console.error("SW: precache essencial falhou (" + falhas.join(", ") +
          "); instalação cancelada, versão anterior continua.");
        throw erros[ESSENCIAIS.indexOf(falhas[0])];
      }
      const falhasOpcionais = OPCIONAIS.filter(
        (_, i) => erros[ESSENCIAIS.length + i]);
      if (falhasOpcionais.length) {
        console.warn("SW: precache opcional falhou (" +
          falhasOpcionais.join(", ") +
          "); será buscado e cacheado ao ser usado online.");
      }
      // Temporário exato: só os arquivos que precachearam, sem
      // entrada extra escondida; hash de cada um p/ conferir a
      // promoção depois.
      const esperadasTmp = new Set(todos
        .filter((_, i) => !erros[i])
        .map((path) => new URL(path, self.registration.scope).href));
      const chavesTmp = await executarComPrazo(() => tmp.keys(),
        deadline, "listar temporário");
      if (chavesTmp.length !== esperadasTmp.size ||
          chavesTmp.some((pedido) => !esperadasTmp.has(pedido.url))) {
        throw new Error("precache: temporário com entrada inesperada");
      }
      const hashesTmp = await mapaHashes(tmp, chavesTmp,
        deadline, "conferir temporário");
      // Temporário íntegro = bytes EXATOS que foram validados
      // na rede, não só auto-consistente: entrada trocada
      // entre a validação e a promoção reprova aqui.
      for (const [url, hash] of hashesValidados) {
        if (hashesTmp.get(url) !== hash) {
          throw new Error("precache: temporário diverge do " +
            "corpo validado em " + url);
        }
      }
      if (hashesTmp.size !== hashesValidados.size) {
        throw new Error("precache: temporário sem hash validado");
      }
      // Backup SÓ do que será substituído, verificado por
      // assinatura, ANTES de tocar no vivo. Config/slides/
      // runtime fora do temporário não são lidos nem
      // hasheados: muitos slides não estouram o prazo da
      // instalação, config mudando em runtime não reprova a
      // promoção e o rollback nunca reverte config novo.
      // Qualquer falha aqui aborta com o vivo intacto (fora
      // a evicção de excesso declarada abaixo).
      fase = "backup";
      cache = await executarComPrazo(() => caches.open(CACHE),
        deadline, "abrir cache vivo");
      _cacheVivoExistiu = true;
      // Quota cheia de slide não impede o shell novo: evicção
      // barata do excesso não essencial antes de promover.
      await evictarExcessoInstalacao(cache, esperadasTmp, deadline);
      const chavesVivas = await executarComPrazo(() => cache.keys(),
        deadline, "listar cache vivo");
      const substituidas = chavesVivas.filter((pedido) =>
        esperadasTmp.has(pedido.url));
      if (substituidas.length) {
        backup = await executarComPrazo(() => caches.open(backupNome),
          deadline, "abrir backup");
        for (const pedido of substituidas) {
          const resposta = await executarComPrazo(
            () => cache.match(pedido, { ignoreVary: true }),
            deadline, "ler cache vivo");
          if (!resposta) {
            throw new Error("backup: entrada do vivo sumiu " + pedido.url);
          }
          if (resposta.status !== 200) {
            // Cópia inválida não é backup nem volta no
            // rollback: tratada como ausente (a promoção a
            // sobrescreve; rollback apaga a chave).
            console.warn("SW: cópia substituída com status " +
              resposta.status + " descartada do backup: " +
              pedido.url);
            await cancelarComPrazo(resposta);
            continue;
          }
          // Bytes lidos uma vez: assinatura da fotografia e
          // cópia reconstruída na lista branca (Refresh/Vary/
          // Set-Cookie de versão antiga não atravessa o
          // backup nem volta no rollback).
          let bytesVivo;
          try {
            bytesVivo = await bytesDaResposta(resposta,
              deadline, "conferir cache vivo",
              tetoPrecacheRel(relDaUrlCache(pedido.url)));
          } catch (erroTeto) {
            console.warn("SW: cópia substituída acima do " +
              "teto descartada do backup: " + pedido.url,
              erroTeto);
            continue;
          }
          hashesVivo.set(pedido.url, await assinaturaBytes(
            resposta.status, tipoConteudo(resposta), bytesVivo,
            deadline));
          const pBackup = respostaDosBytes(resposta, bytesVivo);
          await operacaoComGraca(() => enfileirarMutacao(backupNome,
            pedido.url, () => backup.put(pedido, pBackup)),
            deadline, "gravar backup");
        }
        const chavesBackup = await executarComPrazo(() => backup.keys(),
          deadline, "listar backup");
        if (chavesBackup.length !== hashesVivo.size ||
            chavesBackup.some((pedido) => !hashesVivo.has(pedido.url))) {
          throw new Error("backup: conjunto de entradas diverge do vivo");
        }
        const hashesBackup = await mapaHashes(backup, chavesBackup,
          deadline, "conferir backup");
        for (const [url, hash] of hashesVivo) {
          if (hashesBackup.get(url) !== hash) {
            throw new Error("backup: cópia corrompida de " + url);
          }
        }
      }
      // Promoção arquivo a arquivo, registrando cada tentativa
      // p/ o rollback dirigido saber o que restaurar/apagar.
      fase = "promocao";
      abrirBarreiraPromocao();
      barreiraAberta = true;
      const promoverUm = async (pedido) => {
        const resposta = await executarComPrazo(
          () => tmp.match(pedido, { ignoreVary: true }),
          deadline, "ler temporário");
        if (!resposta) {
          throw new Error("promoção: entrada do temporário sumiu " +
            pedido.url);
        }
        if (resposta.status !== 200) {
          await cancelarComPrazo(resposta);
          throw new Error("promoção: temporário com status " +
            resposta.status + " em " + pedido.url);
        }
        const bytesTmp = await bytesDaResposta(resposta,
          deadline, "ler temporário",
          tetoPrecacheRel(relDaUrlCache(pedido.url)));
        const copiaPromovida = respostaDosBytes(resposta, bytesTmp);
        await operacaoComGraca(() => enfileirarMutacao(CACHE,
          pedido.url, () => cache.put(pedido, copiaPromovida)),
          deadline, "promoção do precache");
      };
      for (const pedido of chavesTmp) {
        tentadas.push(pedido);
        await promoverUm(pedido);
      }
      // Verificação da promoção: só as chaves promovidas,
      // presentes e íntegras por assinatura. O resto do vivo
      // (config, slides, runtime) não é hasheado nem exigido:
      // config/slide mais novo aterrissado durante a promoção
      // (put em voo da outra instância ou desta) é tolerado e
      // preservado, nunca reprova a instalação. Chave do
      // shell divergente (put tardio por cima do promovido) é
      // re-promovida uma vez e reconferida antes de reprovar.
      for (let rodada = 0; rodada < 2; rodada++) {
        const chavesDepois = await executarComPrazo(
          () => cache.keys(), deadline, "listar cache promovido");
        const urlsDepois = new Set(
          chavesDepois.map((pedido) => pedido.url));
        const divergentes = [];
        for (const pedido of chavesTmp) {
          if (!urlsDepois.has(pedido.url)) divergentes.push(pedido);
        }
        const presentes = chavesTmp.filter((pedido) =>
          urlsDepois.has(pedido.url));
        const hashesDepois = await mapaHashes(cache, presentes,
          deadline, "conferir cache promovido");
        for (const pedido of presentes) {
          if (hashesDepois.get(pedido.url) !==
              hashesTmp.get(pedido.url)) {
            divergentes.push(pedido);
          }
        }
        if (!divergentes.length) break;
        if (rodada === 1) {
          throw new Error("promoção: cópia divergente de " +
            divergentes[0].url);
        }
        console.warn("SW: promoção divergiu em " +
          divergentes.length + " chave(s); re-promovendo.");
        for (const pedido of divergentes) await promoverUm(pedido);
      }
    } catch (erro) {
      if (fase !== "promocao") {
        // Vivo não foi tocado: só limpa auxiliares e falha.
        console.error("SW: instalação falhou antes da promoção; " +
          "cache vivo intacto, versão anterior continua.", erro);
        await limparAuxiliares();
        fecharBarreira();
        throw erro;
      }
      console.error("SW: promoção do precache falhou; " +
        "restaurando o cache vivo anterior.", erro);
      const limiteRollback = Date.now() + 8000;
      // Rollback dirigido, só nas chaves tentadas: sobrescrita
      // volta do backup verificado, acrescentada/inválida é
      // apagada; config/slides/runtime nem são tocados, então
      // config novo aterrissado durante a promoção sobrevive
      // ao rollback. Devolve as chaves que continuam
      // divergentes depois da verificação por assinatura.
      const rollbackDirigido = async () => {
        for (const pedido of [...tentadas].reverse()) {
          // Falha persistente numa chave não aborta o resto:
          // restaura o que der e a verificação aponta a
          // divergente p/ o último recurso apagar só ela.
          try {
          if (hashesVivo.has(pedido.url)) {
            await tentarDuas(async () => {
              const resposta = await executarComPrazo(
                () => backup.match(pedido, { ignoreVary: true }),
                limiteRollback, "ler backup p/ rollback");
              if (!resposta || resposta.status !== 200) {
                throw new Error("rollback: backup inválido " +
                  pedido.url);
              }
              const bytesBackup = await bytesDaResposta(resposta,
                limiteRollback, "ler backup p/ rollback",
                tetoPrecacheRel(relDaUrlCache(pedido.url)));
              const assinatura = await assinaturaBytes(
                resposta.status, tipoConteudo(resposta),
                bytesBackup, limiteRollback);
              if (assinatura !== hashesVivo.get(pedido.url)) {
                throw new Error("rollback: backup corrompido " +
                  pedido.url);
              }
              const copiaRollback =
                respostaDosBytes(resposta, bytesBackup);
              return enfileirarMutacao(CACHE, pedido.url,
                () => cache.put(pedido, copiaRollback));
            }, limiteRollback, "rollback do precache");
          } else {
            await tentarDuas(() => enfileirarMutacao(CACHE,
              pedido.url, () => cache.delete(pedido,
                { ignoreVary: true })),
              limiteRollback, "rollback do precache");
          }
          } catch (erroChave) {
            console.error("SW: rollback falhou em " + pedido.url,
              erroChave);
          }
        }
        const chavesRollback = await executarComPrazo(
          () => cache.keys(), limiteRollback,
          "listar cache restaurado");
        const urlsRollback = new Set(
          chavesRollback.map((pedido) => pedido.url));
        const divergentes = [];
        for (const pedido of tentadas) {
          const presente = urlsRollback.has(pedido.url);
          if (hashesVivo.has(pedido.url) !== presente) {
            divergentes.push(pedido);
          }
        }
        const restauradas = tentadas.filter((pedido) =>
          hashesVivo.has(pedido.url) &&
          urlsRollback.has(pedido.url));
        const hashesRollback = await mapaHashes(cache,
          restauradas, limiteRollback, "conferir cache restaurado");
        for (const pedido of restauradas) {
          if (hashesRollback.get(pedido.url) !==
              hashesVivo.get(pedido.url)) {
            divergentes.push(pedido);
          }
        }
        return divergentes;
      };
      let divergentes = null;
      try {
        divergentes = await rollbackDirigido();
      } catch (erroRollback) {
        console.error("SW: rollback dirigido falhou; repetindo.",
          erroRollback);
      }
      if (!divergentes || divergentes.length) {
        // Último recurso SEM apagar o vivo inteiro (config/
        // runtime ficam): repete o dirigido e, na chave que
        // continuar divergente, apaga só ela — shell
        // incompleto degrada offline em vez de misturar
        // versão. Se nem apagar der, declara no console: a
        // próxima instalação refaz a promoção e o match
        // reconfere cada cópia antes de servir.
        try {
          divergentes = await rollbackDirigido();
          for (const pedido of divergentes) {
            await tentarDuas(() => enfileirarMutacao(CACHE,
              pedido.url, () => cache.delete(pedido,
                { ignoreVary: true })),
              limiteRollback, "apagar chave divergente")
              .catch((erroApagar) => {
                console.error("SW: chave divergente ficou no " +
                  "cache (próxima instalação refaz): " +
                  pedido.url, erroApagar);
              });
          }
        } catch (erroRestauracao) {
          console.error("SW: restauração falhou; config/runtime " +
            "preservados, próxima instalação refaz o shell.",
            erroRestauracao);
        }
      }
      await limparAuxiliares();
      fecharBarreira();
      throw erro;
    }
    await limparAuxiliares();
    fecharBarreira();
    await comPrazo(Promise.resolve().then(() => self.skipWaiting()),
      2000, "skipWaiting")
      .catch(() => {});
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // Limpeza com prazo total (~8 s), sequencial: operação
    // pendurada não segura a ativação; o que não limpar agora
    // é tentado na próxima ativação.
    const deadline = Date.now() + 8000;
    try {
      const keys = await executarComPrazo(() => caches.keys(),
        deadline, "listar caches");
      if (keys.includes(CACHE)) _cacheVivoExistiu = true;
      for (const k of keys) {
        if (k === CACHE ||
            !PREFIXOS_CONHECIDOS.some((p) => k.startsWith(p))) {
          continue;
        }
        if (deadline - Date.now() <= 0) break;
        try {
          // has() antes do open: open CRIARIA de volta cache
          // antigo que outra instância acabou de apagar.
          const existe = await executarComPrazo(
            () => caches.has(k), deadline, "conferir cache antigo");
          if (!existe) continue;
          const cache = await executarComPrazo(() => caches.open(k),
            deadline, "abrir cache antigo");
          const entradas = await executarComPrazo(() => cache.keys(),
            deadline, "listar cache antigo");
          // Só apaga se as entradas são deste escopo (versão
          // velha ou estação anterior no mesmo caminho). Outra
          // estação em outro caminho fica intacta.
          if (!entradas.length) {
            await executarComPrazo(() => enfileirarApagarCache(k,
              () => caches.delete(k)),
              deadline, "apagar cache vazio");
            continue;
          }
          const desteEscopo = entradas.some((req) => {
            try {
              const rel = relDoEscopo(new URL(req.url));
              return rel !== null && ehArquivoDoApp(rel.toLowerCase());
            } catch (_) {
              return false;
            }
          });
          if (desteEscopo) {
            await executarComPrazo(() => enfileirarApagarCache(k,
              () => caches.delete(k)),
              deadline, "apagar cache antigo");
          }
        } catch (erro) {
          console.warn("SW: não consegui limpar o cache " + k, erro);
        }
      }
    } catch (erro) {
      console.warn("SW: limpeza de caches antigos falhou", erro);
    }
    await comPrazo(
      Promise.resolve().then(() => self.clients.claim()),
      2000, "clients.claim").catch(() => {});
  })());
});

// Cópia em cache só serve com status 200, content-type
// esperado e corpo válido; cópia envenenada (status 500 com
// Refresh, tipo/corpo disfarçado, redirect de fora) é
// apagada e tratada como ausência — nunca servida offline
// nem promovida. A resposta servida é reconstruída na lista
// branca de headers, então header plantado na cópia antiga
// também não atravessa.
// Fotografia (assinatura) da entrada atual de uma chave,
// com teto de leitura: comparada na execução do put
// segurado p/ não sobrescrever gravação mais nova que
// aterrissou durante a barreira. null = ausente/sem cache;
// "invalida:..." = entrada existe mas não serve (status
// != 200 ou acima do teto: sobrescrever é seguro, e gravação
// válida mais nova muda a fotografia e barra o put velho);
// FOTO_DESCONHECIDA = não deu p/ fotografar — put NÃO
// grava (fotografia lenta/descartada fazia o put velho
// sobrescrever config mais novo de outra instância; o
// próximo fetch regrava).
const FOTO_DESCONHECIDA = "\u0000desconhecida";
async function fotografiaEntrada(chave) {
  try {
    const prazo = Date.now() + 5000;
    const existe = await executarComPrazo(
      () => caches.has(CACHE), prazo, "fotografar cache");
    if (!existe) return null;
    const cacheFoto = await executarComPrazo(
      () => caches.open(CACHE), prazo, "fotografar cache");
    const atual = await executarComPrazo(
      () => cacheFoto.match(chave, { ignoreVary: true }),
      prazo, "fotografar entrada");
    if (!atual) return null;
    if (atual.status !== 200) {
      await cancelarComPrazo(atual);
      return "invalida:status-" + atual.status;
    }
    let bytesAtual;
    try {
      bytesAtual = await bytesDaResposta(atual,
        prazo, "fotografar entrada", 16 * 1024 * 1024);
    } catch (erroFoto) {
      if (erroFoto && /acima do teto/.test(
          String(erroFoto.message || erroFoto))) {
        return "invalida:grande";
      }
      throw erroFoto;
    }
    return assinaturaBytes(atual.status,
      tipoConteudo(atual), bytesAtual);
  } catch (_) {
    return FOTO_DESCONHECIDA;
  }
}
function copiaBasicaOk(rel, res) {
  return !!res && res.status === 200 && destinoFinalOk(res) &&
    caminhoFinalConfere(rel, res) && tipoEsperadoOk(rel, res);
}
async function matchValidoInterno(rel, pedido, deadline) {
  // has() antes do open: leitura não recria cache apagado
  // por outro SW (open criaria um vazio com o nome velho).
  const existe = await executarComPrazo(() => caches.has(CACHE),
    deadline, "conferir cache");
  if (!existe) return null;
  _cacheVivoExistiu = true;
  const cache = await executarComPrazo(() => caches.open(CACHE),
    deadline, "abrir cache");
  const hit = await executarComPrazo(
    () => cache.match(pedido,
      { ignoreSearch: true, ignoreVary: true }),
    deadline, "cache.match " + rel);
  if (!hit) {
    // has()->open() pode ter recriado cache apagado no meio
    // (órfão vazio com nome velho): limpa se continua vazio
    // e esta instância não é a ativa.
    try {
      const chaves = await executarComPrazo(() => cache.keys(),
        deadline, "listar cache");
      if (!chaves.length && estadoAtivo() !== "ativo") {
        await executarComPrazo(() => enfileirarApagarCache(
          CACHE, () => caches.delete(CACHE)),
          deadline, "apagar cache órfão").catch(() => {});
      }
    } catch (_) {}
    return null;
  }
  const corpoHit = copiaBasicaOk(rel, hit)
    ? await corpoValido(rel, hit) : false;
  if (corpoHit && !corpoHit.grande) {
    // Uso conta p/ a ordem de evicção do runtime (LRU
    // aproximado): slide exibido não é o próximo a sair.
    if (_runtimeSemeado && ehEvictavelRuntime(rel)) {
      const chave = urlChaveFila(pedido);
      if (_runtimeTamanhos.has(chave)) {
        registrarTamanhoRuntime(chave,
          _runtimeTamanhos.get(chave));
      }
    }
    return respostaDosBytes(hit, corpoHit.bytes);
  }
  console.warn("SW: cópia em cache inválida (status/tipo/corpo) descartada: " + rel);
  // Delete condicional na fila da chave: na execução, relê e
  // reconfere — cópia boa gravada depois deste match (put que
  // estava na fila à frente, ou que aterrissou no meio) nunca
  // é apagada por este delete tardio. Só apaga se o que está
  // lá continua inválido.
  await executarComPrazo(() => enfileirarMutacao(CACHE,
    urlChaveFila(pedido), async () => {
      const atual = await cache.match(pedido,
        { ignoreSearch: true, ignoreVary: true });
      if (!atual) return false;
      const corpoAtual = copiaBasicaOk(rel, atual)
        ? await corpoValido(rel, atual) : false;
      if (corpoAtual && !corpoAtual.grande) return false;
      const apagou = await cache.delete(pedido,
        { ignoreSearch: true, ignoreVary: true });
      _runtimeTamanhos.delete(urlChaveFila(pedido));
      return apagou;
    }), deadline, "cache.delete " + rel).catch(() => {});
  return null;
}
async function matchValido(rel, pedido) {
  // Prazo próprio total: open/match/delete/corpo pendurados
  // não travam o fallback além do prazo (timeout = sem cópia
  // boa). O delete condicional segue na fila da chave depois
  // do prazo e só apaga se a cópia continuar inválida.
  try {
    return await comPrazo(
      matchValidoInterno(rel, pedido, Date.now() + 2000),
      2000, "cache " + rel);
  } catch (_) {
    return null;
  }
}

// Rota desconhecida interceptada (navegação): corpo passa
// em fluxo, mas headers só na lista branca — Refresh/
// Location/Set-Cookie/Clear-Site-Data/Vary do servidor não
// atravessam (redirect p/ fora e limpar dado derrubariam o
// offline protegido). Content-length NÃO atravessa: o corpo
// já vem decodificado pelo fetch e o comprimento herdado
// (do comprimido) divergia do corpo entregue, truncando a
// navegação. Status preservado, inclusive 404/500; status
// fora de 200-599 vira 502 (construtor lançava e o catch
// servia o shell, mascarando o erro); status sem corpo
// (204/205/304) vai sem corpo.
function respostaRotaDesconhecida(res) {
  const headers = new Headers();
  const tipo = res.headers && res.headers.get
    ? res.headers.get("content-type") : null;
  if (tipo) headers.set("content-type", tipo);
  const status = statusSeguro(res.status);
  const semCorpo = [101, 204, 205, 304].includes(status);
  return new Response(semCorpo ? null : res.body, {
    status, statusText: statusTextSeguro(res.statusText),
    headers });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.destination === "audio" || req.destination === "video") return;
  // Título da música nunca vai para o cache (velho disfarçado).
  if (url.pathname.endsWith("/status-json.xsl") || url.pathname.endsWith("/7.html")) return;
  const relBruto = relDoEscopo(url);
  if (relBruto === null) return;
  const rel = relBruto.toLowerCase();
  const doApp = ehArquivoDoApp(rel);
  const navegacao = req.mode === "navigate";
  if (!doApp) {
    // Rota desconhecida: só navegação sem cara de arquivo recebe
    // tratamento (shell offline). O resto passa direto para a rede.
    if (!navegacao) return;
    const ultimoTrecho = rel.split("/").pop() || "";
    if (/\.[a-z0-9]{1,10}$/.test(ultimoTrecho) &&
        !/\.html?$/.test(ultimoTrecho)) return;
  }

  event.respondWith((async () => {
    const seqConteudo = proximaSeqConteudo();
    const epocaBarreira = capturarEpocaBarreira();
    const ehConfig = rel === "config.js";
    // config.js: prazo de 15 s SEMPRE, mesmo com cópia em cache
    // (cópia velha só entra offline ou após o timeout de 15 s,
    // nunca por lentidão dentro do prazo). Shell: 4 s.
    const prazoMs = ehConfig ? 15000 : (!doApp ? 10000 : 4000);
    const controller = "AbortController" in self
      ? new AbortController() : null;
    const timer = controller
      ? setTimeout(() => controller.abort(), prazoMs) : null;
    // Fotografia da entrada ANTES da rede (config/slide/logo
    // fora do precache): put segurado pela barreira compara
    // contra o que havia no início do fetch — fotografia
    // tirada depois, já com config mais novo aterrissado,
    // fazia o put velho sobrescrever o novo. AGUARDA a
    // fotografia (config, slide e logo) antes de buscar:
    // só disparar a leitura deixava o match capturar a
    // gravação nova como "antes". Fotografia que não fecha
    // no prazo vira FOTO_DESCONHECIDA e o put não grava —
    // nunca descarta a fotografia e sobrescreve no escuro.
    const chaveFotoInicio = url.origin + url.pathname;
    let promessaFotoInicio = null;
    let assinaturaFotoInicio;
    if (doApp && !RELS_PRECACHE.has(rel) && !url.search) {
      const inicioFoto = Date.now();
      assinaturaFotoInicio = await comPrazo(
        fotografiaEntrada(chaveFotoInicio), 6000,
        "fotografar entrada")
        .catch(() => FOTO_DESCONHECIDA);
      // Fotografia lenta pode ter capturado gravação mais
      // nova de outra instância como se fosse o "antes"
      // (match executado depois da escrita): acima de 2 s
      // ela não prova a ordem — put não grava desta vez.
      if (Date.now() - inicioFoto > 2000) {
        assinaturaFotoInicio = FOTO_DESCONHECIDA;
      }
    }
    try {
      // redirect:"follow" sempre: o pedido herdado pode vir
      // com redirect manual (navegação) e devolver
      // opaqueredirect (status 0, URL vazia), que não dá para
      // conferir nem entregar. Se copiar o pedido com follow
      // for recusado, busca pela URL com os mesmos headers.
      const opcoesRede = { redirect: "follow" };
      if (controller) opcoesRede.signal = controller.signal;
      // config.js: sempre da rede, nunca do cache HTTP velho
      // (offline, o fallback abaixo serve o cache desta estação).
      if (ehConfig) opcoesRede.cache = "no-store";
      let pedidoRede;
      try {
        pedidoRede = new Request(req, opcoesRede);
      } catch (_) {
        pedidoRede = new Request(req.url, { method: "GET",
          headers: req.headers, ...opcoesRede });
      }
      const res = await fetch(pedidoRede);
      if ((doApp || navegacao) &&
          (res.type === "opaqueredirect" || res.type === "opaque" ||
           res.status === 0 || !destinoFinalOk(res))) {
        // Redirect p/ outra origem/http/credencial/host local,
        // ou opaco sem URL conferível: corpo de fora não é
        // entregue nem cacheado sob a chave da própria origem
        // (config e navegação inclusive): cópia boa do cache
        // (shell, na navegação) ou 504 honesto.
        console.warn("SW: redirect para fora da própria origem recusado: " + rel);
        await cancelarComPrazo(res);
        const copiaBoa = doApp
          ? await matchValido(rel, req)
          : await matchValido("index.html", "index.html");
        if (copiaBoa) return copiaBoa;
        return new Response("", { status: 504,
          statusText: "Redirect para fora da própria origem" });
      }
      let corpo = false;
      if (doApp && res.status === 200 && res.type !== "opaque" &&
          res.type !== "opaqueredirect") {
        corpo = tipoEsperadoOk(rel, res)
          ? await corpoValido(rel, res) : false;
        if (corpo && corpo.grande) {
          // Grande só acima do teto absoluto de runtime
          // (16 MB) — na prática corpoValido já recusa acima
          // disso; config/imagem válidos até 16 MB cacheiam
          // em runtime abaixo, offline não fica velho.
          return respostaDosBytes(res, corpo.bytes);
        }
        if (corpo && !caminhoFinalConfere(rel, res)) {
          // Redirect mesma origem, outro caminho: entrega o
          // que o servidor mandou, sem gravar sob a chave do
          // caminho pedido.
          console.warn("SW: redirect para outro caminho da mesma origem, sem cachear: " + rel);
          return respostaDosBytes(res, corpo.bytes);
        }
        if (corpo) {
          // Grava sem atrasar a exibição: responde já, put segue
          // em waitUntil (inclusive o config, só após sucesso).
          try {
            // URL com query nunca grava na chave limpa (variante
            // ?preview=1 não envenena o config/app do cache).
            if (url.search) throw new Error("query");
            // Cópia nova a cada tentativa: put que falha na
            // quota pode ter consumido o corpo da anterior.
            const novaCopia = () => respostaDosBytes(res, corpo.bytes);
            const chaveGravacao = url.origin + url.pathname;
            const tamGravacao = corpo.bytes.length;
            // Fotografia da entrada ao começar a esperar a
            // barreira: se outra instância gravar config/slide
            // mais novo durante a espera, o put segurado (mais
            // velho) não sobrescreve — preserva o mais novo.
            let assinaturaAntesBarreira = assinaturaFotoInicio;
            let promessaFotografia = promessaFotoInicio;
            // Na fila da chave, com sequência do início do
            // fetch: put antigo enfileirado depois de um novo
            // não sobrescreve. Arquivo do precache anterior à
            // barreira de promoção é descartado (o temporário
            // manda); config/slide/logo próprio é SEGURADO
            // durante a barreira e reaplicado depois, sem
            // derrubar a instalação nem perder o config novo.
            // A operação reconfere na execução: outra
            // instância assumiu ou o cache foi apagado depois
            // que ele já existiu => não grava e NÃO recria
            // (caches.has antes do open, que criaria). Depois
            // do put, se outra instância assumiu no meio e o
            // cache renasceu só com esta entrada, apaga o
            // órfão. Resíduo da plataforma: sem sinal de outra
            // instância (estado desconhecido) e com o cache
            // apagado exatamente durante o put, o órfão de uma
            // entrada é indistinguível de cache legítimo só
            // com config — a próxima ativação limpa o nome
            // velho. Prazo de 12 s p/ o waitUntil; a fila segue
            // a operação real depois dele.
            if (!RELS_PRECACHE.has(rel) && _barreiraAtiva &&
                !promessaFotografia &&
                assinaturaAntesBarreira === undefined &&
                !ehConfig) {
              // Sem fotografia do início (ex.: query): tira
              // agora, antes de esperar a barreira.
              promessaFotografia =
                fotografiaEntrada(chaveGravacao);
            }
            const gravacao = executarComPrazo(
              () => enfileirarMutacao(CACHE, chaveGravacao,
                async () => {
                  const estado = estadoAtivo();
                  if (estado === "outro") return false;
                  const existia = await caches.has(CACHE);
                  if (!existia && estado !== "ativo") {
                    // Apagado (ou nunca criado nesta instância)
                    // e esta instância não é a ativa: não cria
                    // órfão — instalação/ativação criam o vivo;
                    // put tardio de instância velha/desconhecida
                    // não renasce nome apagado.
                    return false;
                  }
                  if (existia) _cacheVivoExistiu = true;
                  const cache = await caches.open(CACHE);
                  if (assinaturaAntesBarreira ===
                      FOTO_DESCONHECIDA) {
                    return false; // sem fotografia, não grava
                  }
                  if (assinaturaAntesBarreira !== undefined) {
                    const agora =
                      await fotografiaEntrada(chaveGravacao);
                    if (agora === FOTO_DESCONHECIDA ||
                        agora !== assinaturaAntesBarreira) {
                      return false; // mais novo aterrissou
                    }
                  }
                  // Estado reconferido logo antes do put: outra
                  // instância assumiu durante as esperas acima
                  // (has/open/fotografia) não é atropelada nem
                  // tem o cache apagado recriado por este put.
                  if (estadoAtivo() === "outro") return false;
                  try {
                    await cache.put(new Request(chaveGravacao),
                      novaCopia());
                  } catch (erroPut) {
                    // Quota cheia de slide: evicta o excesso e
                    // tenta uma vez — inclusive put ESSENCIAL
                    // (config/shell): slide acumulado não pode
                    // impedir o config de atualizar no cache.
                    if (!erroPut ||
                        (erroPut.name !== "QuotaExceededError" &&
                         erroPut.code !== 22)) {
                      throw erroPut;
                    }
                    await aplicarTetoRuntime(cache,
                      chaveGravacao, tamGravacao);
                    await cache.put(new Request(chaveGravacao),
                      novaCopia());
                  }
                  _cacheVivoExistiu = true;
                  if (estadoAtivo() === "outro") {
                    // Outra instância assumiu durante o put:
                    // remove SÓ esta chave se ela continua
                    // sendo os bytes que acabamos de gravar
                    // (config+slide tardios não viram órfão de
                    // 2 entradas; gravação mais nova da mesma
                    // chave, de outra instância, fica).
                    const gravada = await assinaturaBytes(200,
                      tipoConteudo(res), corpo.bytes);
                    // Conferência colada no delete (match direto
                    // neste cache, sem has/open no meio): só
                    // apaga se os bytes continuam os nossos.
                    // Resíduo da plataforma: a Cache API não
                    // tem delete condicional atômico — gravação
                    // de outra instância exatamente entre esta
                    // conferência e o delete ainda pode sair
                    // junto; o próximo fetch da chave regrava.
                    let agora = FOTO_DESCONHECIDA;
                    try {
                      const atual = await cache.match(
                        chaveGravacao, { ignoreVary: true });
                      if (atual && atual.status === 200) {
                        agora = await assinaturaBytes(200,
                          tipoConteudo(atual),
                          await bytesDaResposta(atual,
                            Date.now() + 5000,
                            "conferir órfão", 16 * 1024 * 1024));
                      } else if (atual) {
                        agora = "invalida:status-" + atual.status;
                        await cancelarComPrazo(atual);
                      } else {
                        agora = null;
                      }
                    } catch (_) {}
                    if (agora === gravada) {
                      await cache.delete(chaveGravacao,
                        { ignoreVary: true }).catch(() => {});
                      _runtimeTamanhos.delete(chaveGravacao);
                      const chaves = await cache.keys()
                        .catch(() => null);
                      if (chaves && !chaves.length) {
                        await caches.delete(CACHE)
                          .catch(() => {});
                      }
                    }
                    return false;
                  }
                  if (ehEvictavelRuntime(rel)) {
                    registrarTamanhoRuntime(chaveGravacao,
                      tamGravacao);
                    await aplicarTetoRuntime(cache, chaveGravacao);
                  }
                  return true;
                }, { seq: seqConteudo,
                  verificar: async () => {
                    if (RELS_PRECACHE.has(rel)) {
                      return barreiraPermitePutRuntime(
                        epocaBarreira) &&
                        souAtivoOuDesconhecido();
                    }
                    if (promessaFotografia) {
                      assinaturaAntesBarreira =
                        await promessaFotografia;
                      if (assinaturaAntesBarreira ===
                          undefined) {
                        assinaturaAntesBarreira =
                          FOTO_DESCONHECIDA;
                      }
                    } else if (_barreiraAtiva &&
                        assinaturaAntesBarreira === undefined &&
                        !ehConfig) {
                      assinaturaAntesBarreira =
                        await fotografiaEntrada(chaveGravacao);
                    }
                    if (!(await esperarBarreiraFechar(30000))) {
                      return false;
                    }
                    return souAtivoOuDesconhecido();
                  } }),
              Date.now() + 12000, rel)
              .then((gravou) => {
                if (gravou === false) {
                  console.warn("SW: gravação antiga/barrada " +
                    "ignorada: " + rel);
                }
              })
              .catch((erro) => {
                console.warn("SW: não consegui gravar no cache: " + rel, erro);
              });
            event.waitUntil(gravacao);
          } catch (erro) {
            console.warn("SW: não consegui gravar no cache: " + rel, erro);
          }
        } else {
          console.warn("SW: 200 inválido (content-type/corpo) não cacheado: " +
            rel + " (" + (tipoConteudo(res) || "sem content-type") + ")");
          // Corpo não validado nunca é entregue à página (pode
          // estar pendurado/disfarçado): cópia boa ou 504 honesto.
          // Config nunca serve velho com a rede respondendo.
          if (!ehConfig) {
            const copiaBoa = await matchValido(rel, req);
            if (copiaBoa) return copiaBoa;
          }
          await cancelarComPrazo(res);
          return new Response("", { status: 504,
            statusText: "Resposta inválida do servidor" });
        }
      }
      if (doApp && res.status === 200 && res.type !== "opaque" &&
          res.type !== "opaqueredirect" &&
          typeof corpo !== "undefined" && corpo) {
        return respostaDosBytes(res, corpo.bytes);
      }
      if (doApp && res.status !== 200) {
        await cancelarComPrazo(res);
        // 5xx transitório do shell com cópia boa: serve a cópia
        // (o app não quebra por erro momentâneo do servidor).
        // config.js é a exceção: erro HTTP explícito NÃO serve
        // cópia velha, devolve o erro. 404 continua honesto.
        // Status fora de 200-599 (600/999) também NÃO serve
        // cópia velha nem no shell: é erro explícito quebrado,
        // devolve 502 — o construtor com 600 lançava e o
        // catch servia o velho mascarando o erro.
        if (!ehConfig && res.status >= 500 &&
            res.status <= 599) {
          const copiaBoa = await matchValido(rel, req);
          if (copiaBoa) return copiaBoa;
        }
        // Corpo null sempre: status sem corpo (204/205/304)
        // com corpo "" lançava no construtor e caía no catch,
        // servindo cópia velha do config — erro HTTP explícito
        // devolve o status (saneado), nunca o velho.
        return new Response(null, {
          status: statusSeguro(res.status),
          statusText: statusTextSeguro(res.statusText) });
      }
      // Rota desconhecida (navegação): headers na lista
      // branca, nunca a resposta original com Refresh/
      // Clear-Site-Data/Set-Cookie/Location/Vary.
      return respostaRotaDesconhecida(res);
    } catch (_) {
      // Falha real de rede ou timeout em qualquer fase (headers
      // ou corpo pendurado, config inclusive): só o cache DESTA
      // estação, ignorando ?v= para não prender variante velha.
      if (doApp) {
        const hit = await matchValido(rel, req);
        if (hit) return hit;
      }
      if (navegacao) {
        const shell = await matchValido("index.html", "index.html");
        if (shell) return shell;
      }
      return new Response("", { status: 504, statusText: "Sem internet e sem cache" });
    } finally {
      if (timer) clearTimeout(timer);
    }
  })());
});
