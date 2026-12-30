"use strict";
// v1.02 (cache tec-v3): correção REAL do clima
// de cidade homônima. A resposta real de Limoeiro-PE
// traz 3 resultados TODOS feature_code PPL (sede
// população 56510 + 2 povoados sem população) — a
// fixture anterior assumiu PPLA2 e a regra estrita
// recusava, sumindo o nome da cidade. Agora, mesmo
// nível: exatamente uma com população conhecida
// vence; várias, a maior única; nenhuma ou empate
// recusa. Nível administrativo continua mandando
// antes. Cache de coordenadas renovado.
// Tec Web Rádio v1.01 (2026-12-29): correção da v1.00 —
// feature_code da geocodificação agora é código EXATO
// como o comentário sempre declarou (sem trim/upper:
// " ppla2 " ou "ppla2" não promovem ninguém; só
// PPLC/PPLA/PPLA2/PPL maiúsculos sem espaço) e o SW
// limpa o cache órfão da estação anterior no mesmo
// endereço (ver sw.js). Identidade/geo Limoeiro iguais.
// v1.00: primeira versão desta
// rádio, com as funções completas do modelo vigente
// (player oficial Caster.fm com volume 540px/escala,
// Participe editável, Programação/faixa No ar agora,
// Desligar sozinho desmontando o widget, clima pelo nome
// da cidade, slide tel: sem legenda inventada).
// CLIMA HOMÔNIMA CORRIGIDO nesta versão: a escolha do
// resultado da geocodificação usa o feature_code do
// Open-Meteo/GeoNames — sede administrativa
// (PPLA2/PPLA/PPLC) > povoado (PPL) > outros — antes da
// população. Limoeiro-PE tem 3 resultados no mesmo
// estado (a sede, população 56.510, e 2 povoados sem
// população conhecida): a regra antiga recusava por
// população ausente e caía na reserva; agora a sede
// única vence e o rótulo é "em Limoeiro-PE". Empate
// real entre sedes principais continua recusando.
// Cache das coordenadas subiu p/ clima-cidade-v3: (o
// registro v1, da regra antiga, nunca é relido).
// slide tel: com Texto vazio NÃO ganha mais a
// legenda automática "Ligue: (DD) NNNNN-NNNN" que o dono
// não escreveu (captura dele). A legenda é só título/texto
// dele; o texto novo slideLigue (aba Tela/Textos, padrão
// VAZIO) só entra, se ele preencher (ex.: "Ligue:
// {numero}"), em slide tel: com Texto vazio — {numero} é
// o número formatado BR. Texto próprio do slide vence;
// slide https/sem link não ganha nada. O aria-label do
// slide tel: mantém o número p/ leitor de tela.
// Correção pós-reauditoria: teto
// DURO de exame de slides — o app examina no máximo os
// 1.000 primeiros slides BRUTOS da lista (válidos,
// vazios ou inválidos, tanto faz) e ignora o resto com
// aviso no console, mesmo que haja válido depois do
// teto. Sem isso, 200 mil slides inválidos DISTINTOS
// (porta inválida, título invisível, punycode,
// credencial na imagem) congelavam a abertura por
// segundos validando um por um; com o teto, a pior
// variante medida fica em dezenas de ms (tempos no
// MANUAL). Dentro do teto, válido depois de vazios/
// inválidos continua entrando, na ordem, até 30 válidos;
// checagem barata de conteúdo e memoização continuam.
// O slideLigue é validado uma vez só, fora do laço. A
// substituição de variáveis é em passada única: {numero}
// escrito dentro do nome/slogan não vira número.
// Correção: o CLIMA segue o NOME
// da Cidade preenchida (ex.: "Limoeiro-PE" busca
// o clima de Limoeiro, não das coordenadas fixas
// antigas de outra cidade). O app geocodifica o nome no
// Open-Meteo (UF desempata homônimas de outro estado;
// no mesmo estado, sede administrativa pelo
// feature_code vence povoado mesmo sem população do
// povoado; empate real entre sedes principais é
// ambíguo e NÃO rotula: cai na reserva sem nome ou a
// temperatura some),
// guarda as coordenadas achadas por 24 h e só então
// consulta a temperatura nelas.
// latitude/longitude do config viram RESERVA opcional:
// entram se a cidade não for achada/sem internet na
// geocodificação OU se a consulta de temperatura nas
// coordenadas achadas falhar — e NUNCA levam o rótulo
// da cidade (a
// reserva pode ser de outra cidade, velha: temperatura
// da reserva aparece só "NN°C", sem nome). Sem cidade
// achada e sem reserva, a temperatura some — nunca
// número de outra cidade com o rótulo desta. Cidade
// vazia/inválida: sem busca e sem rótulo.
// (correção pós-reauditoria):
// validação de texto igual à do editor (code points e
// visível de verdade — emoji no teto não some, invisível
// sozinho não passa) e religar o player monta embed novo
// com vigia/prazo rearmados (religar offline/falha mostra
// a reserva, nunca player morto sem aviso).
// Participe SEMPRE visível (sem WhatsApp, diálogo
// com aviso honesto, sem ação morta) e Desligar sozinho
// (15/30/60 min ou agora) ao lado dos menus: ao vencer, o
// widget oficial é DESMONTADO (remover o iframe para o
// som; o Caster é cross-origin e não pausa por dentro) e
// "Ligar o player" remonta o widget completo p/ PLAY de
// novo. Funções completas do modelo vigente,
// mantendo o player oficial Caster.fm com volume.
// player oficial embutido do Caster.fm substitui o
// player próprio (plano free só permite ouvir pelo player
// deles). Sem stream direto, sem autoplay: PLAY é toque no
// widget. Fallback honesto p/ o pop-up oficial se o widget
// não carregar.
// Correção pós-reauditoria: underscore em
// rótulo IDN literal editor = app — o navegador codifica
// "münchen_test" como xn--mnchen_test-thb (underscore no
// segmento básico do punycode) e o editor aceita, mas o
// decodificador do app recusava "_" na entrada, tratava o
// rótulo como invisível e derrubava o host. Agora "_" vale
// no segmento básico (antes do último hífen); no trecho
// codificado continua inválido, e xn-- literal com "_"
// continua recusado nos dois (gate do resto em
// hostNormalizadoEditor / _host_normalizado).
// Correção pós-reauditoria: host punycode
// round-trip ß/ς igual no app e no editor — são desvios
// NÃO-transicionais do UTS46: o navegador preserva ß/ς
// (xn--zca/xn--3xa) em vez de dobrar p/ ss/σ, então o app
// não dobra mais na renormalização (recusava o punycode
// legítimo que o editor aceitava) e o editor confere o
// round-trip do xn-- igual ao app (fullwidth/maiúscula
// acentuada dentro do punycode recusa nos dois).
// Correção pós-reauditoria: host com regra
// bidi IDNA (RFC 5893) igual no app e no editor — no app
// quem impõe é o parser de URL do navegador (rótulo com
// R/AL/AN, hebraico/árabe/dígito arábico-índico, só vale
// como rótulo RTL inteiro); o editor espelha a regra
// (_rotulo_bidi_ok), pois aceitava 261 caracteres BMP
// desses blocos em rótulo latino que o navegador recusa,
// e recusava marcas/caracteres novos que ele aceita.
// Correção pós-reauditoria: host não-global
// IANA recusado igual no app e no editor (registros
// special-purpose IPv4+IPv6 inteiros, incl. benchmarking
// 198.18.0.0/15 e 2001:2::/48, discard 100::/64, bloco
// 2001::/23 fora das exceções globais anycast/AMT/AS112,
// ORCHIDv2/DET, documentação v4/v6 incl. 3fff::/20 e
// SRv6 5f00::/16; embutido não-global em mapeado/NAT64/
// 6to4/Teredo também recusa), conjunto de cores inviável
// fecha por busca binária nos fundos (sem travar a
// abertura; simulação do editor espelha e dá o mesmo
// hex) e parser do editor nomeia fechamento incompatível.

const cfg = window.RADIO_CONFIG || {};
const $ = (id) => document.getElementById(id);

// Só https sem credencial embutida (user:senha@) vira link válido:
// num repositório público, credencial no config é senha publicada.
// Ignorados UTS46/IDNA (lista completa): o parser de URL de
// alguns navegadores REMOVE estes caracteres do host, outros
// recusam — "local<U+034F>host" vira localhost num e erro no
// outro, e o editor pode divergir do app. Regra única e
// fail-closed: host com qualquer um deles (literal ou
// percent-codificado) é recusado, em redes/
// slide/endereço/site. Host público normal não usa nenhum.
const IGNORADOS_UTS46 =
  /[\p{Cf}\u0080-\u009f\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\ufff8\u{1bca0}-\u{1bca3}\u{1d173}-\u{1d17a}\u{e0000}-\u{e00ff}\u{e0100}-\u{e01ef}]/u;
// Punycode (xn--): o parser de URL mantém o rótulo codificado,
// então invisível plantado dentro dele (U+E0000, U+2065,
// U+1BCA0, U+1D173...) não aparece na autoridade crua nem no
// hostname — mas o nome decodificado é o que o ouvinte lê (e
// o que outro parser pode normalizar). Decodifica cada rótulo
// xn-- (RFC 3492) e recusa invisível/ignorado/Cf/controle no
// host decodificado, igual ao editor. Rótulo xn-- que não
// decodifica também recusa (fail-closed).
const INVISIVEL_DECODIFICADO =
  /[.\u3002\uff0e\uff61\ufe52\u2024\ufe12\u2025\ufe30\u2026/@:?#[\]\\%\p{Cf}\p{Cc}\p{Zs}\p{Zl}\p{Zp}\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\ufff8\u{1bca0}-\u{1bca3}\u{1d173}-\u{1d17a}\u{e0000}-\u{e00ff}\u{e0100}-\u{e01ef}]/u;
// Separador de rótulo escondido no cru decodificado do
// punycode: ponto, separadores IDNA (。．｡) e variantes que
// só o NFKC vira ponto/separador (﹒․︒‥︰… e afins, ex.:
// xn--ab-d82n = "a︒b"). Qualquer caractere cujo NFKC
// contenha "." ou separador IDNA recusa, igual ao editor —
// lista fechada sozinha deixava variante nova passar.
const SEPARADOR_DECODIFICADO =
  /[.\u3002\uff0e\uff61\ufe52\u2024\ufe12\u2025\ufe30\u2026/@:?#[\]\\%]/;
function temSeparadorDecodificado(texto) {
  if (SEPARADOR_DECODIFICADO.test(texto)) return true;
  for (const c of texto) {
    const nfkc = c.normalize("NFKC");
    if (nfkc.includes(".") ||
        /[\u3002\uff0e\uff61\ufe52\u2024\ufe12\u2025\ufe30\u2026]/
          .test(nfkc)) return true;
  }
  return false;
}
function decodificarPunycode(rotulo) {
 // Devolve o texto decodificado ou null se inválido.
  const entrada = rotulo.slice(4); // sem "xn--"
 // "_" só no segmento básico (antes do último hífen, onde
 // os ASCII do rótulo são copiados): é assim que o
 // navegador codifica IDN com underscore literal
 // (münchen_test -> xn--mnchen_test-thb). No trecho
 // codificado, digito("_") cai fora do alfabeto e recusa.
  if (!entrada || entrada.length > 59 ||
      !/^[a-z0-9_-]+$/i.test(entrada)) return null;
  const base = 36, tmin = 1, tmax = 26, skew = 38, damp = 700;
  const inicial = 128, viesInicial = 72;
  const adaptar = (delta, pontos, primeiro) => {
    delta = primeiro ? Math.floor(delta / damp) : delta >> 1;
    delta += Math.floor(delta / pontos);
    let k = 0;
    while (delta > ((base - tmin) * tmax) >> 1) {
      delta = Math.floor(delta / (base - tmin));
      k += base;
    }
    return k + Math.floor(((base - tmin + 1) * delta) / (delta + skew));
  };
  const digito = (c) => {
    const codigo = c.charCodeAt(0);
    if (codigo >= 48 && codigo <= 57) return codigo - 22; // 0-9 -> 26-35
    if (codigo >= 65 && codigo <= 90) return codigo - 65;
    if (codigo >= 97 && codigo <= 122) return codigo - 97;
    return base;
  };
  const ultimoHifen = entrada.lastIndexOf("-");
  const saida = [];
  if (ultimoHifen > 0) {
    for (const c of entrada.slice(0, ultimoHifen)) {
      if (c.charCodeAt(0) >= 128) return null;
      saida.push(c.codePointAt(0));
    }
  }
  let indice = ultimoHifen > 0 ? ultimoHifen + 1 : 0;
  let n = inicial, i = 0, vies = viesInicial;
  while (indice < entrada.length) {
    const iAntigo = i;
    let peso = 1;
    for (let k = base; ; k += base) {
      if (indice >= entrada.length) return null;
      const d = digito(entrada[indice]);
      indice += 1;
      if (d >= base) return null;
      i += d * peso;
      if (i > 0x7fffffff) return null;
      const t = k <= vies ? tmin : (k >= vies + tmax ? tmax : k - vies);
      if (d < t) break;
      peso *= base - t;
      if (peso > 0x7fffffff) return null;
    }
    const pontos = saida.length + 1;
    vies = adaptar(i - iAntigo, pontos, iAntigo === 0);
    if (Math.floor(i / pontos) > 0x10ffff - n) return null;
    n += Math.floor(i / pontos);
    i %= pontos;
    if (n < 128 || (n >= 0xd800 && n <= 0xdfff)) return null;
    saida.splice(i, 0, n);
    i += 1;
    if (saida.length > 63) return null;
  }
 // Sem nenhum não-ASCII não é IDN válido (xn--abc-): recusa.
  if (!saida.some((cp) => cp >= 128)) return null;
  return String.fromCodePoint.apply(null, saida);
}
// Versão global pré-compilada (criar RegExp a cada chamada
// custava microssegundos por slide plantado).
const IGNORADOS_UTS46_GLOBAL =
  new RegExp(IGNORADOS_UTS46.source, "gu");
function hostPunycodeTemInvisivel(host) {
 // Sem "xn--" nenhum rótulo é punycode: sai já.
  if (!/xn--/i.test(String(host || ""))) return false;
  const limpo = String(host || "").toLowerCase()
    .replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (limpo.includes(":")) return false; // IPv6 não é punycode
  for (const rotulo of limpo.split(".")) {
    if (!rotulo.startsWith("xn--")) continue;
    const decodificado = decodificarPunycode(rotulo);
    if (decodificado === null ||
        INVISIVEL_DECODIFICADO.test(decodificado) ||
        temSeparadorDecodificado(decodificado)) return true;
  }
  return false;
}
// Validação de host ALINHADA ao editor (Editar_App.pyw,
// _host_normalizado + host_https_valido), sobre o host CRU da
// autoridade, antes de o parser do navegador normalizar/apagar:
// invisível/ignorado (UTS46, Cf/Cc/Zs/Zl/Zp), private-use (Co),
// espaço/controle, separador que só o NFKC vira ponto (․ ﹒ …),
// percent (decodifica uma vez; % que sobra, %2e virando ponto
// ou símbolo percent-codificado recusa) e punycode cujo
// decodificado traz invisível/private-use/separador/fullwidth
// (não faz round-trip IDNA) — tudo que o editor recusa, o app
// recusa. IDN legítimo (acentos, fullwidth e separadores
// 。．｡ literais) continua aceito, como no editor.
const INVISIVEL_HOST = /[\p{Cf}\p{Cc}\p{Zs}\p{Zl}\p{Zp}\p{Co}]/u;
function temInvisivelHost(texto) {
  return IGNORADOS_UTS46.test(texto) || INVISIVEL_HOST.test(texto);
}
function dobrarHost(texto) {
 // Dobra de caixa do UTS46 não-transicional: ß e ς ficam
 // como estão (desvios preservados pelo navegador), Σ vira
 // σ sempre (toLowerCase sozinho faria ς no fim da palavra,
 // que o navegador não faz: ΟΔΟΣ -> οδοσ, não οδος).
  return texto.replace(/Σ/g, "σ").toLowerCase();
}
function rotuloIdna(rotulo) {
 // Rótulo como o navegador o codifica (UTS46
 // não-transicional, igual ao editor): ASCII fica como
 // está; não-ASCII vira xn-- pelo parser de URL. Símbolo ASCII
 // no meio de rótulo unicode não some na codificação.
  if (/^[\x00-\x7f]*$/.test(rotulo)) return rotulo;
  if (/[^a-z0-9_-]/i.test(rotulo.replace(/[^\x00-\x7f]/g, ""))) {
    return null;
  }
  try {
    return new URL("https://" + rotulo + ".invalid")
      .hostname.split(".")[0] || null;
  } catch (_) {
    return null;
  }
}
function hostNormalizadoEditor(hostCru) {
 // Espelho de _host_normalizado do editor; null = recusa.
  let host = hostCru;
  if (temInvisivelHost(host)) return null;
  if (host.includes("%")) {
    try {
      host = decodeURIComponent(host);
    } catch (_) {
      return null;
    }
    if (host.includes("%") || temInvisivelHost(host)) return null;
  }
  for (let volta = 0; volta < 3; volta += 1) {
    if (temInvisivelHost(host)) return null;
    for (const c of host) {
      if (c !== "." && c !== "\uff0e" &&
          c.normalize("NFKC").includes(".")) return null;
    }
    host = dobrarHost(host.replace(/[\u3002\uff0e\uff61]/g, ".")
      .normalize("NFKC"));
    if (temInvisivelHost(host)) return null;
    if (host.endsWith("..")) return null;
    host = host.replace(/\.+$/, "");
    const rotulos = host.split(".");
    if (!rotulos.some((r) => r.startsWith("xn--"))) return host;
    const partes = [];
    for (const rotulo of rotulos) {
      if (!rotulo.startsWith("xn--")) {
        partes.push(rotulo);
        continue;
      }
      if (rotulo.length > 63 ||
          !/^[a-z0-9-]+$/.test(rotulo.slice(4))) return null;
      const cru = decodificarPunycode(rotulo);
      if (cru === null || temInvisivelHost(cru) ||
          temSeparadorDecodificado(cru)) {
        return null;
      }
 // Round-trip IDNA igual ao editor: decodificado que, ao
 // renormalizar/recodificar, não volta ao mesmo xn--
 // (fullwidth ａｂｃ, …, maiúscula acentuada, ẞ, Σ)
 // recusa; ß/ς voltam ao mesmo xn-- (não-transicional)
 // e aceitam, igual ao navegador e ao editor.
      const renormalizado = dobrarHost(cru.normalize("NFKC"));
      if (rotuloIdna(renormalizado) !== rotulo) return null;
      partes.push(cru);
    }
    host = partes.join(".");
  }
  return null;
}
const _memoHostEditor = new Map();
function hostEditorValido(hostCru) {
 // Rótulo único ASCII (sem ponto): normalizado continua
 // um rótulo só (ou recusa) e o editor recusa sempre —
 // sem pagar a normalização inteira por slide plantado.
  if (typeof hostCru === "string" &&
      /^[A-Za-z0-9_-]+$/.test(hostCru)) return false;
  if (typeof hostCru === "string" &&
      _memoHostEditor.has(hostCru)) {
    return _memoHostEditor.get(hostCru);
  }
  const resultado = _hostEditorValidoSemCache(hostCru);
  if (typeof hostCru === "string" &&
      _memoHostEditor.size < 4096) {
    _memoHostEditor.set(hostCru, resultado);
  }
  return resultado;
}
function _hostEditorValidoSemCache(hostCru) {
 // Host ASCII puro minúsculo sem rótulo xn--: a
 // normalização é identidade (sem invisível/%/NFKC que
 // mude, caixa já dobrada), fora ".." final que recusa e
 // um ponto final que some — mesmo host de
 // hostNormalizadoEditor, sem pagar a varredura inteira
 // por slide plantado com host distinto.
  const host = (typeof hostCru === "string" &&
      /^[a-z0-9.-]+$/.test(hostCru) &&
      !hostCru.startsWith("xn--") &&
      !hostCru.includes(".xn--"))
    ? (hostCru.endsWith("..") ? null
       : hostCru.replace(/\.$/, ""))
    : hostNormalizadoEditor(hostCru);
  if (!host || host.length > 253) return false;
 // Local/privado sobre o host NORMALIZADO (fullwidth/percent/
 // punycode decodificado de localhost cai aqui), rótulo vazio,
 // TLD numérico e rótulo único também.
  if (isPrivateHost(host)) return false;
  const rotulos = host.split(".");
  if (rotulos.length < 2) return false;
  for (const rotulo of rotulos) {
    if (!rotulo || rotulo.length > 63) return false;
    const ascii = rotuloIdna(rotulo);
    if (!ascii || ascii.length > 63 ||
        !/^[a-z0-9_]([a-z0-9_-]*[a-z0-9_])?$/.test(ascii)) {
      return false;
    }
  }
  return true;
}
const _memoHostPrivado = new Map();
function isPrivateHost(hostname) {
  if (typeof hostname === "string" &&
      _memoHostPrivado.has(hostname)) {
    return _memoHostPrivado.get(hostname);
  }
  const resultado = _isPrivateHostSemCache(hostname);
  if (typeof hostname === "string" &&
      _memoHostPrivado.size < 4096) {
    _memoHostPrivado.set(hostname, resultado);
  }
  return resultado;
}
function _isPrivateHostSemCache(hostname) {
 // URL.hostname mantém os colchetes do IPv6 ("[::1]"): tirar.
 // Ignorados que tenham sobrevivido ao parser somem ANTES da
 // conferência, para o disfarce cair na regra do host real.
  const cru = String(hostname || "").toLowerCase()
    .replace(/^\[|\]$/g, "");
 // IPv4 puro: cai direto na fórmula de não-global abaixo
 // (sem ignorados/punycode/localhost no caminho, que não
 // casam com dígitos e pontos) — mesmo resultado.
  const ipv4Puro = cru.match(
    /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Puro) {
    const a = Number(ipv4Puro[1]), b = Number(ipv4Puro[2]);
    const c = Number(ipv4Puro[3]), d = Number(ipv4Puro[4]);
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 169 && b === 254) ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 198 && (b === 18 || b === 19)) ||
      (a === 192 && b === 0 && c === 0 && d !== 9 && d !== 10) ||
      (a === 192 && b === 0 && c === 2) ||
      (a === 192 && b === 88 && c === 99) ||
      (a === 198 && b === 51 && c === 100) ||
      (a === 203 && b === 0 && c === 113);
  }
 // Rótulo vazio (ponto inicial ou "..", venha de separador
 // Unicode ou %2E já normalizados pelo parser) recusa igual
 // ao editor; ponto final único continua legítimo.
  if (!cru.includes(":") && (cru.startsWith(".") ||
      cru.includes(".."))) return true;
  const host = cru
    .replace(IGNORADOS_UTS46_GLOBAL, "")
    .replace(/\.$/, "");
  if (hostPunycodeTemInvisivel(host)) return true;
  if (!host || host === "localhost" || host === "home.arpa" ||
      host === "localdomain" ||
      /\.(?:localhost|local|internal|home|lan|intranet|corp|localdomain|home\.arpa)$/
        .test(host)) return true;
 // IPv4 NÃO-GLOBAL pelos registros IANA special-purpose,
 // igual ao editor (_ipv4_nao_global): "this network" 0/8,
 // privado 10/8, 172.16/12, 192.168/16, compartilhado
 // 100.64/10, loopback 127/8, link-local 169.254/16,
 // IETF 192.0.0.0/24 (só .9/.10 anycast são globais),
 // documentação 192.0.2/24, 198.51.100/24, 203.0.113/24,
 // 6to4 relay deprecado 192.88.99/24 (incl. 6a44 .2),
 // benchmarking 198.18.0.0/15 INTEIRO (198.18 e 198.19),
 // multicast 224/4 e reservado/broadcast 240/4. Público
 // legítimo vizinho (192.0.1.x, 198.51.0.x, 203.0.0.x,
 // anycast AS112/AMT 192.31.196/24, 192.52.193/24,
 // 192.175.48/24) continua aceito, como no editor.
  const ipv4NaoGlobal = (a, b, c, d) =>
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 169 && b === 254) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 192 && b === 0 && c === 0 && d !== 9 && d !== 10) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113);
  const embutidoNaoGlobal = (hi, lo) =>
    ipv4NaoGlobal(hi >> 8, hi & 255, lo >> 8, lo & 255);
  if (host.includes(":")) { // IPv6: expande p/ 8 grupos e confere
    const semZona = host.split("%")[0];
    let grupos = null;
    const pontilhado = semZona.match(/^(.*:)(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    let base = semZona;
    let cauda = [];
    if (pontilhado) {
      base = pontilhado[1].replace(/:$/, "");
      const o = pontilhado.slice(2).map(Number);
      if (o.some((n) => n > 255)) return true;
      cauda = [(o[0] << 8) | o[1], (o[2] << 8) | o[3]];
      if (base === "" || base === ":") base = "::";
    }
    const lados = base.split("::");
    if (lados.length > 2) return true;
    const parte = (txt) => txt === "" ? [] :
      txt.split(":").filter((g) => g !== "")
        .map((g) => /^[0-9a-f]{1,4}$/.test(g) ? parseInt(g, 16) : NaN);
    const esq = parte(lados[0]);
    const dir = lados.length === 2 ? parte(lados[1]) : [];
    if (esq.concat(dir, cauda).some((g) => Number.isNaN(g))) return true;
    if (lados.length === 2) {
      const faltam = 8 - esq.length - dir.length - cauda.length;
      if (faltam < 1) return true;
      grupos = esq.concat(new Array(faltam).fill(0), dir, cauda);
    } else {
      grupos = esq.concat(cauda);
      if (grupos.length !== 8) return true;
    }
    const [g0, g1, g2, g3, g4, g5, g6, g7] = grupos;
    const zeros = (n) => grupos.slice(0, n).every((g) => g === 0);
 // Zone-id ([fe80::1%25eth0], [2606:...%25eth0]) é nome
 // de interface local, nunca endereço público: recusa
 // qualquer % no IPv6, igual ao editor.
    if (host.includes("%")) return true;
 // NAT64 local-use 64:ff9b:1::/48 (RFC 6052): prefixo
 // local, nunca endereço público da rádio — recusa o /48
 // INTEIRO, mesmo com IPv4 público embutido (aqui o IPv4
 // mora nos grupos 3-4, não nos últimos 32 bits; conferir
 // só o subconjunto com grupos 3-5 zerados deixava
 // 64:ff9b:1:7f00:1:: = 127.0.0.1 embutido passar).
    if (g0 === 0x0064 && g1 === 0xff9b && g2 === 1) return true;
 // IPv4 embutido NÃO-GLOBAL, em qualquer roupagem:
 // mapeado ::ffff:a.b.c.d, traduzido ::ffff:0:a.b.c.d,
 // compatível ::a.b.c.d (ex.: [::127.0.0.1] -> ::7f00:1;
// : e ::1 caem aqui pelo 0.0.0.x embutido), NAT64
 // bem-conhecido 64:ff9b::/96 (vale pelo IPv4 embutido:
 // global aceita, não-global recusa), 6to4 2002::/16.
    if (zeros(5) && g5 === 0xffff) return embutidoNaoGlobal(g6, g7);
    if (zeros(4) && g4 === 0xffff && g5 === 0) {
      return embutidoNaoGlobal(g6, g7);
    }
    if (zeros(6)) return embutidoNaoGlobal(g6, g7);
    if (g0 === 0x0064 && g1 === 0xff9b && g2 === 0 &&
        grupos.slice(3, 6).every((g) => g === 0)) {
      return embutidoNaoGlobal(g6, g7);
    }
    if (g0 === 0x2002) return embutidoNaoGlobal(g1, g2);
 // Teredo 2001:0000::/32: IPv4 do servidor em claro (grupos
 // 2-3) e do cliente ofuscado por XOR (grupos 6-7). Qualquer
 // leitura não-global (servidor, cliente XOR ou cliente em
 // claro) recusa — alinhado ao editor, sem brecha de leitura.
    if (g0 === 0x2001 && g1 === 0) {
      return embutidoNaoGlobal(g2, g3) ||
        embutidoNaoGlobal(g6 ^ 0xffff, g7 ^ 0xffff) ||
        embutidoNaoGlobal(g6, g7);
    }
 // Fora do unicast global 2000::/3 não é endereço público
 // de stream/site: discard 100::/64, dummy 100:0:0:1::/64,
 // SRv6 5f00::/16, ULA fc00::/7, link-local fe80::/10,
 // site-local antigo fec0::/10, multicast ff00::/8 e os
 // blocos reservados pela IETF (4000::/3 etc.) recusam
 // todos de uma vez, igual ao editor.
    if (g0 < 0x2000 || g0 > 0x3fff) return true;
 // Dentro do 2000::/3, os special-purpose não-globais:
 // documentação 2001:db8::/32 e 3fff::/20 (RFC 9637) e o
 // bloco IETF 2001::/23 INTEIRO (benchmarking 2001:2::/48,
 // ORCHID antigo 2001:10::/28, ORCHIDv2 2001:20::/28 e
 // DET 2001:30::/28 são identificadores/teste, não host
 // de stream), fora só as exceções globais do registro:
 // anycast 2001:1::1, 2001:1::2, 2001:1::3, AMT
 // 2001:3::/32 e AS112 2001:4:112::/48.
    if (g0 === 0x2001 && g1 === 0x0db8) return true;
    if (g0 === 0x3fff && g1 < 0x1000) return true;
    if (g0 === 0x2001 && g1 < 0x0200) {
      const excecaoGlobal =
        (g1 === 1 && grupos.slice(2, 7).every((g) => g === 0) &&
          (g7 === 1 || g7 === 2 || g7 === 3)) ||
        g1 === 3 || (g1 === 4 && g2 === 0x0112);
      if (!excecaoGlobal) return true;
    }
    return false;
  }
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    return ipv4NaoGlobal(Number(m[1]), Number(m[2]),
      Number(m[3]), Number(m[4]));
  }
 // TLD numérico (exemplo.123, exemplo.0x7f): navegador
 // trata como tentativa de IP e recusa; aqui também.
  const tld = host.split(".").pop() || "";
  if (/^(?:\d+|0x[0-9a-f]+)$/.test(tld)) return true;
 // Rótulo único (sem ponto) é nome da rede local (intranet,
 // servidor, roteador), nunca endereço público da rádio.
  if (!host.includes(".")) return true;
  return false;
}
function hostCruDaUrl(bruto) {
  const m = String(bruto || "")
    .match(/^[a-z][a-z0-9+.-]*:\/\/([^/?#]*)/i);
  if (!m) return "";
  let autoridade = m[1];
  const arroba = autoridade.lastIndexOf("@");
  if (arroba >= 0) autoridade = autoridade.slice(arroba + 1);
  return autoridade.startsWith("[")
    ? autoridade.slice(0, autoridade.indexOf("]") + 1)
    : autoridade.split(":")[0];
}
function hostDaUrlValidoEditor(bruto) {
 // Host cru da autoridade pela validação do editor; IPv6
 // entre colchetes quem confere é isPrivateHost no parseado.
  const hostCru = hostCruDaUrl(bruto);
  if (!hostCru) return false;
  return hostCru.startsWith("[") || hostEditorValido(hostCru);
}
function validHttpsUrl(value) {
  if (typeof value !== "string") return "";
  const bruto = value.trim();
 // Espaço/controle/aspas/<>`\\ em qualquer parte: o editor
 // recusa e o parser apagaria/reescreveria em silêncio
 // ("local<TAB>host" -> localhost). Sem "//" também recusa,
 // igual ao editor (https:exemplo.com não é endereço salvo).
  if (/[\u0000-\u0020\u007f"'<>`\\]/.test(bruto)) return "";
  if (!hostDaUrlValidoEditor(bruto)) return "";
  try {
    const parsed = new URL(bruto);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return "";
    if (parsed.port === "0") return ""; // editor: porta 1..65535
 // Rede local/privada recusada em qualquer https (stream, música,
 // redes, slide): o navegador do ouvinte não pode ser usado para
 // sondar a rede local dele, e endereço local não toca p/ fora.
    if (isPrivateHost(parsed.hostname)) return "";
    return parsed.href;
  } catch (_) {
    return "";
  }
}
// Link de slide: https:// ou tel: brasileiro de verdade.
// Aceita tel:+55DDDnumero ou tel:DDDnumero: DDD válido,
// celular com 9 dígitos começando em 9, fixo com 8 dígitos
// começando em 2-5. Igual ao editor (telefone_br_valido).
const DDDS_BR = new Set(("11 12 13 14 15 16 17 18 19 21 22 24 27 28 " +
  "31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 " +
  "61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 " +
  "86 87 88 89 91 92 93 94 95 96 97 98 99").split(" "));
function telefoneBrValido(value) {
  const m = /^tel:(\+55)?(\d{2})(\d{8,9})$/.exec(
    typeof value === "string" ? value.trim() : "");
  if (!m || !DDDS_BR.has(m[2])) return "";
  const numero = m[3];
  const ok = numero.length === 9 ? numero[0] === "9"
    : numero[0] >= "2" && numero[0] <= "5";
  return ok ? "tel:+55" + m[2] + numero : "";
}
function formatarTelefoneBr(link) {
  const m = /^tel:\+55(\d{2})(\d{4,5})(\d{4})$/.exec(link || "");
  return m ? "(" + m[1] + ") " + m[2] + "-" + m[3] : "";
}
function validSlideLink(value) {
  const v = typeof value === "string" ? value.trim() : "";
  if (v.startsWith("tel:")) return telefoneBrValido(v);
  return validHttpsUrl(v);
}
// Definição ÚNICA de texto visível, igual à do editor
// (Editar_App.pyw validar: tem_bidi_controle/tem_texto_visivel):
// - proibido em qualquer posição: controle C0/C1
// (U+0000-001F, U+007F-009F), marcas bidi U+200E/U+200F/
// U+FEFF, embedding/override U+202A-202E e isolate
// U+2066-2069;
// - visível de verdade: pelo menos um caractere de categoria
// Unicode L/N/S/P (letra/número/símbolo/pontuação), fora os
// preenchimentos invisíveis U+115F/U+1160/U+2800/U+3164/
// U+FFA0/U+FFFC. Marca combinante solta (U+0301), soft
// hyphen (U+00AD), U+061C e uso privado (U+E000) sozinhos
// NÃO são texto: editor barra e o app descarta igual.
// Comprimento conta CODE POINTS ([...s].length), como o len
// do editor: emoji fora do BMP vale 1, não 2 unidades UTF-16.
const TEXTO_PROIBIDO =
  /[\u0000-\u001f\u007f-\u009f\u200e\u200f\ufeff\u202a-\u202e\u2066-\u2069]/;
const TEXTO_VISIVEL_CHAR = /[\p{L}\p{N}\p{S}\p{P}]/u;
const TEXTO_PREENCHIMENTO = new Set(
  ["\u115f", "\u1160", "\u2800", "\u3164", "\uffa0", "\ufffc"]);
function temTextoVisivel(valor) {
  for (const c of valor) {
    if (!TEXTO_PREENCHIMENTO.has(c) && TEXTO_VISIVEL_CHAR.test(c)) {
      return true;
    }
  }
  return false;
}
// Teto por campo: nome/slogan 120, título de slide 120, texto de
// slide 240 de verdade, URL do stream 2048 (link longo não corta).
function cfgText(value, max) {
  const teto = (typeof max === "number" && max > 0) ? max : 120;
  if (typeof value !== "string" || value === "") return "";
 // Controle e bidi plantados somem: nome ou slide não pode
 // inverter/esconder texto na tela do ouvinte.
  const limpo = value.replace(
    /[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
    .trim();
 // Corte por code points: emoji no limite não vira surrogate partido.
  const cortado = Array.from(limpo).slice(0, teto).join("");
 // Só invisível (ZWSP, marca solta, uso privado...) vale vazio:
 // quem chama cai no padrão/reserva em vez de mostrar branco.
  return temTextoVisivel(cortado) ? cortado : "";
}

// ---------- Cores: só pelo editor/config ----------
// Só aceita #RRGGBB; cor inválida/plantada é ignorada e vale o
// padrão do CSS. Não há painel de cores dentro do app.
const COLOR_MAP = {
  fundo: "--bg1",
  fundo2: "--bg2",
  destaque: "--gold",
  destaque2: "--gold2",
  texto: "--text",
  textoSuave: "--muted"
};
function validColor(value) {
  const v = typeof value === "string" ? value.trim().toLowerCase() : "";
  return /^#[0-9a-f]{6}$/.test(v) ? v : "";
}
const _luminanciaCache = new Map();
function corLuminancia(hex) {
 // Cache: a correção de cores testa muitas misturas e os
 // fundos compostos se repetem entre tentativas.
  const guardada = _luminanciaCache.get(hex);
  if (guardada !== undefined) return guardada;
  const n = parseInt(hex.slice(1), 16);
  const canal = (v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92
      : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * canal(n >> 16) +
    0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
  if (_luminanciaCache.size < 4096) _luminanciaCache.set(hex, lum);
  return lum;
}
function contraste(a, b) {
  const la = corLuminancia(a), lb = corLuminancia(b);
  return la >= lb ? (la + 0.05) / (lb + 0.05)
    : (lb + 0.05) / (la + 0.05);
}
(function applyRadioColors() {
  const candidatos = {};
  Object.keys(COLOR_MAP).forEach((key) => {
    candidatos[key] = validColor(cfg.cores && cfg.cores[key]);
  });
 // Padrões reais do CSS desta rádio (fundo/texto diferem por rádio).
  let padrao = {};
  try {
    const cs = getComputedStyle(document.documentElement);
    Object.keys(COLOR_MAP).forEach((key) => {
      padrao[key] = validColor(cs.getPropertyValue(COLOR_MAP[key]));
    });
  } catch (_) { padrao = {}; }
  const efetiva = (key) => candidatos[key] || padrao[key] || "";
 // Cache de misturas: a correção testa centenas de
 // percentuais e os compostos (radial/cartão/superfície)
 // se repetem entre tentativas — sem cache, conjunto
 // inviável travava a abertura por 0,4-0,8s.
  const _misturaCache = new Map();
  const misturar = (cor, alvo, fracao) => {
    const chave = cor + "|" + alvo + "|" + fracao;
    const guardada = _misturaCache.get(chave);
    if (guardada !== undefined) return guardada;
    const a = parseInt(cor.slice(1), 16);
    const b = parseInt(alvo.slice(1), 16);
    const canal = (desloc) => {
      const x = (a >> desloc) & 255, y = (b >> desloc) & 255;
      return Math.round(x + (y - x) * fracao);
    };
    const resultado = "#" +
      ((canal(16) << 16) | (canal(8) << 8) | canal(0))
        .toString(16).padStart(6, "0");
    if (_misturaCache.size < 8192) _misturaCache.set(chave, resultado);
    return resultado;
  };
 // PIOR PONTO da tela, não só o fundo chapado: o texto mora no
 // card (texto a 7% sobre o fundo) e o topo tem o radial do
 // destaque a 28% sobre o degradê. Fundo branco + texto preto
 // com suave/destaque aprovados no fundo chapado caíam para
 // ~3,05:1 e ~1,98:1 no card+radial. Toda validação/correção
 // abaixo confere os 4 fundos compostos dos dois extremos do
 // degradê: chapado, radial, card e card sobre radial.
  const _fundosCache = new Map();
  const fundosPior = (ctx) => {
    const chave = ctx.fundo + "|" + ctx.fundo2 + "|" +
      ctx.texto + "|" + ctx.destaque;
    const guardados = _fundosCache.get(chave);
    if (guardados) return guardados;
    const fundos = [];
    [ctx.fundo, ctx.fundo2].filter(Boolean).forEach((fundo) => {
      const radial = ctx.destaque ? misturar(fundo, ctx.destaque, 0.28) : fundo;
      const compostos = [fundo, radial];
      if (ctx.texto) {
        compostos.push(misturar(fundo, ctx.texto, 0.07));
        compostos.push(misturar(radial, ctx.texto, 0.07));
      }
 // Superfícies derivadas do texto (now-playing 8%,
 // botões/ícone/select 9% de var(--text)) moram SOBRE
 // card/radial: aproximam o fundo do texto nos dois
 // temas. Entram compostas sobre cada fundo acima.
      const tintaSuperficie = ctx.texto || "#ffffff";
      compostos.forEach((composto) => {
        fundos.push(composto);
        fundos.push(misturar(composto, tintaSuperficie, 0.08));
        fundos.push(misturar(composto, tintaSuperficie, 0.09));
      });
    });
    const unicos = Array.from(new Set(fundos));
    if (_fundosCache.size < 2048) _fundosCache.set(chave, unicos);
    return unicos;
  };
  const contexto = (extra) => Object.assign({
    fundo: efetiva("fundo"), fundo2: efetiva("fundo2"),
    texto: efetiva("texto"), destaque: efetiva("destaque")
  }, extra || {});
 // Mesmo conjunto de fundos do fundosPior, conferido do
 // composto mais provável de reprovar (superfície 9% sobre
 // cartão sobre radial) para trás, gerando cada fundo só
 // quando precisa e parando no primeiro que reprova —
 // mesmo booleano de conferir a lista inteira (é a ordem
 // que a simulação do editor já usava), sem montar 24
 // misturas por tentativa. Hex final não muda: só a ordem
 // e o custo da conferência.
  const _legivelCache = new Map();
  const legivelPior = (cor, minimo, ctx) => {
    if (!cor) return false;
    const c = ctx || contexto();
 // Memoização do booleano puro (cor, mínimo, contexto):
 // as voltas de correção e o conjuntoOk repetem a mesma
 // conferência muitas vezes no conjunto inviável.
    const chave = cor + "|" + minimo + "|" + c.fundo + "|" +
      c.fundo2 + "|" + c.texto + "|" + c.destaque;
    const guardado = _legivelCache.get(chave);
    if (guardado !== undefined) return guardado;
    const tinta = c.texto || "#ffffff";
    const lumCor = corLuminancia(cor);
    let resultado = true;
    externo:
    for (const fundo of [c.fundo, c.fundo2]) {
      if (!fundo) continue;
      const radial = c.destaque
        ? misturar(fundo, c.destaque, 0.28) : fundo;
      const compostos = [];
      if (c.texto) compostos.push(misturar(radial, c.texto, 0.07));
      compostos.push(radial);
      if (c.texto) compostos.push(misturar(fundo, c.texto, 0.07));
      compostos.push(fundo);
      for (const composto of compostos) {
        for (const alfa of [0.09, 0.08, 0]) {
          const candidato = alfa
            ? misturar(composto, tinta, alfa) : composto;
          const lumFundo = corLuminancia(candidato);
          const razao = lumCor >= lumFundo
            ? (lumCor + 0.05) / (lumFundo + 0.05)
            : (lumFundo + 0.05) / (lumCor + 0.05);
          if (razao < minimo) { resultado = false; break externo; }
        }
      }
    }
    if (_legivelCache.size < 8192) _legivelCache.set(chave, resultado);
    return resultado;
  };
  const legivelPlano = (cor, minimo, ctx) => {
    const c = ctx || contexto();
    return Boolean(cor) && [c.fundo, c.fundo2].filter(Boolean)
      .every((fundo) => contraste(cor, fundo) >= minimo);
  };
 // Mistura em direção ao alvo até ler no pior ponto. O ctx da
 // tentativa reflete a cor nova onde ela mesma compõe o fundo
 // (texto no card, destaque no radial), senão a conta mente.
  const ajustar = (cor, alvo, minimo, ctxDe) => {
    if (!cor || !alvo) return "";
    if (legivelPior(cor, minimo, ctxDe(cor))) return cor;
 // Busca binária do menor percentual: misturar em direção
 // ao alvo afasta a luminância monotonicamente e o trecho
 // legível é o final do caminho (conferido em grade); sem
 // o alvo legível, nenhum percentual intermediário salva.
    const fim = misturar(cor, alvo, 1);
    if (!legivelPior(fim, minimo, ctxDe(fim))) return "";
    let lo = 1, hi = 100;
    while (lo < hi) {
      const meio = (lo + hi) >> 1;
      const tentativa = misturar(cor, alvo, meio / 100);
      if (legivelPior(tentativa, minimo, ctxDe(tentativa))) {
        hi = meio;
      } else {
        lo = meio + 1;
      }
    }
    return misturar(cor, alvo, lo / 100);
  };
  const aplicarTintaEErro = (erroPior) => {
 // Ícone/texto/spinner sobre o botão de destaque: tinta clara
 // se o destaque efetivo for escuro, escura se for claro. O
 // spinner usa a mesma tinta (--gold-ink), nunca cor fixa.
    const destaque = efetiva("destaque");
    if (destaque) {
 // Destaque como TEXTO PEQUENO (rótulo "Tocando agora",
 // separador, hora/título se o dono encolher a fonte):
 // 4,5:1 no pior ponto via --gold-text derivado do
 // destaque (mistura em direção ao texto até ler; o
 // radial continua o destaque original, por isso o
 // contexto não troca o destaque). Destaque do botão/
 // foco/radial segue 3:1 — forçar 4,5 nele inteiro
 // branqueava a paleta entregue (radial dele mesmo).
      const alvoTexto = efetiva("texto") ||
        (legivelPior("#ffffff", 4.5) ? "#ffffff" : "#000000");
      const goldTexto = ajustar(destaque, alvoTexto, 4.5,
        () => contexto()) || alvoTexto;
      document.documentElement.style.setProperty(
        "--gold-text", goldTexto);
      const d2 = efetiva("destaque2") || destaque;
      const pior = (tinta) => Math.min(contraste(destaque, tinta),
        contraste(d2, tinta));
      document.documentElement.style.setProperty("--gold-ink",
        ["#ffffff", "#231a02", "#000000"].reduce((a, b) =>
          pior(b) > pior(a) ? b : a));
    }
 // Cor de erro acompanha o conjunto: o #fecaca fixo lia
 // 1,45:1 sobre fundo branco. Escolhe o vermelho mais claro
 // que lê 4,5:1 (no tema escuro padrão continua o #fecaca);
 // sem vermelho bastante, mistura em direção ao texto.
    const textoEfetivo = efetiva("texto");
    if (efetiva("fundo") && textoEfetivo) {
      const vermelhos = ["#fecaca", "#fca5a5", "#f87171", "#ef4444",
        "#dc2626", "#b91c1c", "#991b1b", "#7f1d1d", "#450a0a"];
      const legivelErro = erroPior
        ? (cor) => legivelPior(cor, 4.5)
        : (cor) => legivelPlano(cor, 4.5);
      let erro = vermelhos.find(legivelErro);
      if (!erro) {
        const fundos = erroPior ? fundosPior(contexto())
          : [efetiva("fundo"), efetiva("fundo2")].filter(Boolean);
        const melhor = vermelhos.reduce((a, b) =>
          (Math.min(...fundos.map((f) => contraste(b, f))) >
           Math.min(...fundos.map((f) => contraste(a, f))) ? b : a));
        erro = ajustar(melhor, textoEfetivo, 4.5,
          () => contexto()) || textoEfetivo;
        if (!erroPior && !legivelPlano(erro, 4.5)) {
 // Tema padrão: erro continua o de sempre se a mistura
 // pelo pior ponto não for o critério (ver abaixo).
          erro = vermelhos.find((cor) => legivelPlano(cor, 4.5)) || erro;
        }
      }
      document.documentElement.style.setProperty("--erro", erro);
    }
  };
 // Sem cor nenhuma no config, o tema padrão do CSS fica
 // INTACTO (nem suave/erro padrão são "corrigidos"): a conta
 // do pior ponto vale para conjunto que o dono mexeu.
  if (!Object.values(candidatos).some(Boolean)) {
    aplicarTintaEErro(true);
    return;
  }
 // Só um fundo escolhido e o outro é o padrão oposto (ex.: só
 // fundo branco, fundo2 azul-escuro): nenhum texto lê 4,5:1
 // nos dois e o tema era descartado em silêncio. Corrige o
 // conjunto: o fundo não escolhido acompanha o escolhido
 // (degradê chapado) e texto/suave/destaque derivam dele.
  const parInviavel = (f1, f2) => {
    if (!f1 || !f2) return false;
    const lo = Math.min(corLuminancia(f1), corLuminancia(f2));
    const hi = Math.max(corLuminancia(f1), corLuminancia(f2));
    const escuro = (lo + 0.05) / 4.5 - 0.05 >= 0;
    const claro = 4.5 * (hi + 0.05) - 0.05 <= 1;
    const meio = 4.5 * (lo + 0.05) - 0.05 <= (hi + 0.05) / 4.5 - 0.05;
    return !escuro && !claro && !meio;
  };
  if (Boolean(candidatos.fundo) !== Boolean(candidatos.fundo2) &&
      parInviavel(efetiva("fundo"), efetiva("fundo2"))) {
    if (candidatos.fundo) candidatos.fundo2 = candidatos.fundo;
    else candidatos.fundo = candidatos.fundo2;
  }
 // Os dois fundos escolhidos se contradizem (nenhum texto lê
 // nos dois, ex.: preto + branco): NÃO caem para o padrão.
 // A garantia do conjunto no fim move os fundos o mínimo
 // necessário a partir deste conjunto original do dono.
  const conjuntoOriginal = Object.assign({}, candidatos);
 // Texto é a âncora (4,5:1 no pior ponto). Quem não lê é
 // corrigido em direção ao extremo que mais lê nos fundos
 // (preto em fundo claro, branco em fundo escuro), não
 // descartado: fundo claro com texto padrão branco vira texto
 // escuro e o tema claro do dono permanece.
  const garantirTexto = () => {
    const texto = efetiva("texto");
    if (!texto) return true;
    if (legivelPior(texto, 4.5, contexto({ texto }))) return true;
    const fundos = [efetiva("fundo"), efetiva("fundo2")].filter(Boolean);
    const piorPlano = (cor) => Math.min(...fundos.map((f) => contraste(cor, f)));
    const extremo = piorPlano("#000000") >= piorPlano("#ffffff")
      ? "#000000" : "#ffffff";
    const corrigido = ajustar(texto, extremo, 4.5,
      (tentativa) => contexto({ texto: tentativa }));
    if (corrigido) {
      if (corrigido !== candidatos.texto) candidatos.texto = corrigido;
      return true;
    }
 // Radial do destaque derrubando o texto (ex.: só
 // destaque:#ffffff sem fundos no config clareia o pior
 // ponto e texto/suave/erro caíam p/ ~4,28/4,09:1; destaque
 // escuro com texto escuro faz o simétrico): afasta o
 // destaque do texto o mínimo necessário (tom preservado,
 // nos dois sentidos, mesmo se o destaque for o padrão)
 // até o texto ler 4,5:1 no pior ponto — fundo e texto do
 // dono não mudam nesta etapa.
    const destaqueAtual = efetiva("destaque");
    if (destaqueAtual) {
      const longeDoTexto = extremo === "#000000"
        ? "#ffffff" : "#000000";
      const fim = misturar(destaqueAtual, longeDoTexto, 1);
      if (legivelPior(texto, 4.5,
          contexto({ texto, destaque: fim }))) {
        let lo = 1, hi = 100;
        while (lo < hi) {
          const meio = (lo + hi) >> 1;
          const tentativa = misturar(destaqueAtual, longeDoTexto,
            meio / 100);
          if (legivelPior(texto, 4.5,
              contexto({ texto, destaque: tentativa }))) {
            hi = meio;
          } else {
            lo = meio + 1;
          }
        }
        candidatos.destaque = misturar(destaqueAtual, longeDoTexto,
          lo / 100);
        return true;
      }
    }
 // Nenhum ajuste de texto/destaque salva: quem move o
 // fundo é a garantia do conjunto no fim, a partir do
 // conjunto original (mínimo necessário, config parcial
 // ou cheia) — aqui nada é descartado nem resetado.
    return false;
  };
  garantirTexto();
 // Suave (4,5:1) e destaque (3:1, botão/foco/radial) no
 // pior ponto: o destaque como texto pequeno (rótulo
 // "Tocando agora", separador, título de slide) lê 4,5:1
 // pelo --gold-text derivado em aplicarTintaEErro, sem
 // branquear a paleta; tinta do botão continua 3:1.
 // Cor do dono que já lê fica intacta; a que não lê (ou o
 // padrão que ficou ilegível no fundo novo) mistura em
 // direção ao texto âncora até ler. Destaque mexe no radial
 // e texto mexe no card, então repete a volta
 // até o conjunto inteiro fechar no pior ponto.
  const corrigirSuaveDestaque = () => {
    for (let volta = 0; volta < 4; volta += 1) {
      let mudou = false;
      const textoEfetivo = efetiva("texto");
      if (textoEfetivo && efetiva("destaque") &&
          !legivelPior(efetiva("destaque"), 3,
            contexto({ destaque: efetiva("destaque") }))) {
        const novo = ajustar(efetiva("destaque"), textoEfetivo, 3,
          (tentativa) => contexto({ destaque: tentativa }));
 // Conjunto, não descarte: em fundo claro, escurecer o
 // destaque p/ 3:1 escurece o radial e derruba o texto
 // corrigido "na risca" — descartar o novo deixava o
 // destaque a ~1:1. Aplica e regarante o texto (ele
 // escurece mais um pouco, ou o fundo cede no limite).
        if (novo) {
          candidatos.destaque = novo;
          mudou = true;
          if (!legivelPior(textoEfetivo, 4.5,
              contexto({ texto: textoEfetivo, destaque: novo }))) {
            garantirTexto();
          }
        } else if (!novo) {
          candidatos.destaque = textoEfetivo;
          mudou = true;
        }
      }
      if (textoEfetivo && efetiva("textoSuave") &&
          !legivelPior(efetiva("textoSuave"), 4.5)) {
        const novo = ajustar(efetiva("textoSuave"), textoEfetivo, 4.5,
          () => contexto());
        candidatos.textoSuave = novo || textoEfetivo;
        mudou = true;
      }
      if (textoEfetivo &&
          !legivelPior(textoEfetivo, 4.5, contexto({ texto: textoEfetivo }))) {
        garantirTexto();
        mudou = true;
      }
      if (!mudou) break;
    }
 // Última palavra é do texto (4,5:1 no pior ponto): se a
 // volta acima mexeu no destaque, limita de novo se preciso.
    garantirTexto();
  };
  corrigirSuaveDestaque();
 // Garantia do CONJUNTO: se texto/suave/destaque ainda não
 // fecham juntos no pior ponto (nenhum ajuste de texto/
 // destaque/suave salvou — ex.: fundos em lados opostos com
 // radial/superfícies compostos, em config parcial ou cheia),
 // move fundo/fundo2 o mínimo necessário (menor percentual,
 // direção que fechar primeiro) e recorrigue o resto sobre o
 // fundo novo, até texto/suave >=4,5:1 e destaque >=3:1
 // (texto pequeno do destaque: --gold-text 4,5:1 derivado).
 // O erro deriva do texto depois, então
 // fecha junto. Conjunto
 // que já fecha (paleta entregue, exemplos do manual) não é
 // tocado: nenhum ajuste.
  const conjuntoOk = () => {
    const t = efetiva("texto"), sv = efetiva("textoSuave");
    const d = efetiva("destaque");
    return (!t || legivelPior(t, 4.5, contexto({ texto: t }))) &&
      (!sv || legivelPior(sv, 4.5)) &&
      (!d || legivelPior(d, 3, contexto({ destaque: d })));
  };
  if (!conjuntoOk()) {
    const base = conjuntoOriginal;
    const f1 = base.fundo || padrao.fundo || "";
    const f2 = base.fundo2 || padrao.fundo2 || "";
    const textoBase = base.texto || padrao.texto || "#ffffff";
    const direcoes = corLuminancia(textoBase) >= 0.18
      ? ["#000000", "#ffffff"] : ["#ffffff", "#000000"];
 // Busca BINÁRIA do menor percentual por direção, em vez
 // de varrer 1..100 nas duas (até 200 conjuntos inteiros
 // recalculados travando a abertura): cada direção é
 // testada em 100% e, fechando lá, a busca mantém o
 // invariante "hi fecha" até o menor percentual que
 // fecha — no máximo 8 conjuntos por direção, com os
 // mesmos mínimos garantidos pelo conjuntoOk final.
 // Vence o menor percentual; empate fica com a primeira
 // direção, como na varredura antiga. A simulação do
 // editor faz exatamente esta busca, na mesma ordem,
 // para o hex final ser o mesmo.
    const tentar = (pct, direcao) => {
      Object.assign(candidatos, base);
      if (f1) candidatos.fundo = misturar(f1, direcao, pct / 100);
      if (f2) candidatos.fundo2 = misturar(f2, direcao, pct / 100);
      garantirTexto();
      corrigirSuaveDestaque();
      return conjuntoOk();
    };
    const buscar = (direcao, teto) => {
 // teto: percentual que a outra direção já fechou; só
 // interessa fechar com MENOS (empate fica com a
 // primeira), então a busca para em teto - 1.
      const hiMax = teto ? teto - 1 : 100;
      if (hiMax < 1 || !tentar(hiMax, direcao)) return 0;
      let lo = 1, hi = hiMax;
      while (lo < hi) {
        const meio = (lo + hi) >> 1;
        if (tentar(meio, direcao)) hi = meio;
        else lo = meio + 1;
      }
      return lo;
    };
    let fechou = false;
    let melhorPct = 0, melhorDirecao = "";
    for (const direcao of direcoes) {
      const pct = buscar(direcao, melhorPct);
      if (pct && (!melhorPct || pct < melhorPct)) {
        melhorPct = pct;
        melhorDirecao = direcao;
        if (pct === 1) break; // ninguém fecha com menos
      }
    }
    if (melhorPct) {
 // Reexecuta o vencedor para deixar candidatos no
 // estado dele (a busca da outra direção mexeu depois).
      fechou = tentar(melhorPct, melhorDirecao);
    }
    if (!fechou) {
 // Último recurso (sem fundo/padrão utilizável): conjunto
 // padrão do CSS, nunca tela ilegível.
      Object.assign(candidatos, base);
      candidatos.fundo = "";
      candidatos.fundo2 = "";
      candidatos.texto = "";
      candidatos.textoSuave = "";
      candidatos.destaque = "";
      garantirTexto();
      corrigirSuaveDestaque();
    }
  }
 // destaque2 é a outra ponta do degradê do play: a tinta
 // (ícone do botão, não texto pequeno) precisa de 3:1 nas
 // DUAS pontas, senão metade do botão fica
 // ilegível. Sem tinta que sirva, destaque2 volta ao padrão
 // (se ele resolve) ou iguala o destaque já corrigido.
  const d1Final = efetiva("destaque");
  const d2Final = efetiva("destaque2");
  if (d1Final && d2Final) {
    const tintaOkCom = (d2) => ["#ffffff", "#231a02", "#000000"].some((tinta) =>
      contraste(d1Final, tinta) >= 3 && contraste(d2, tinta) >= 3);
    if (!tintaOkCom(d2Final)) {
      candidatos.destaque2 = (candidatos.destaque2 && padrao.destaque2 &&
        tintaOkCom(padrao.destaque2)) ? "" : d1Final;
    }
  }
  Object.keys(COLOR_MAP).forEach((key) => {
    const value = candidatos[key];
    if (!value) return;
    document.documentElement.style.setProperty(COLOR_MAP[key], value);
    if (key === "fundo") {
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", value);
    }
  });
  aplicarTintaEErro(true);
})();

// ---------- Textos e tamanhos da tela (editor/config) ----------
// Texto plantado/inválido (não-texto, vazio, gigante, controle)
// volta ao padrão; tudo entra por textContent, nunca como HTML.
// {nome}, {slogan}, {link}, {imagem}, {minutos} e
// {tempo} são trocados na hora de mostrar; {numero} só
// vale no slideLigue (número formatado do slide tel:).
const TEXTOS_PADRAO = {
  playerOficialBotao: "Ouvir no player oficial",
  playerOficialAviso: "O player oficial precisa de internet e não carregou aqui. Toque no botão abaixo para ouvir no player oficial da rádio.",
  botaoProgramacao: "Programação",
  aSeguir: "A seguir",
  aSeguirAmanha: "A seguir (amanhã)",
  programacaoSemGrade: "A grade deste dia ainda não foi cadastrada. A rádio segue no ar.",
  programacaoVazia: "Sem programas cadastrados para este dia.",
  programacaoErro: "Não foi possível carregar. Abra o app pelo endereço publicado na internet e confira a internet.",
  noArAgora: "No ar agora",
  participeBotao: "Participe",
  participeTitulo: "Participe",
  participeFechar: "Fechar",
  participeAviso: "Cada opção abre o WhatsApp com a mensagem pronta.",
  participeSemWhatsApp: "WhatsApp da rádio ainda não configurado neste app.",
  participeSemOpcoes: "Nenhuma opção do Participe cadastrada neste app.",
  statusDesligado: "Rádio desligada pelo temporizador.",
  statusVaiDesligar: "A rádio vai desligar sozinha em {minutos} minutos.",
  botaoLigarPlayer: "Ligar o player",
  statusInstalado: "Aplicativo instalado. Bom som!",
  botaoInstalar: "📲 Instalar o app",
  botaoInstalado: "✅ Aplicativo instalado",
  botaoCompartilhar: "💬 Compartilhar no WhatsApp",
  botaoCopiar: "Copiar link",
  botaoPedirMusica: "Pedir música no WhatsApp",
  pausarSlides: "Pausar slides",
  retomarSlides: "Retomar slides",
  desligarRotulo: "Desligar sozinho",
  desligarNao: "Desligar: não",
  desligar15: "Desligar: 15 min",
  desligar30: "Desligar: 30 min",
  desligar60: "Desligar: 1 hora",
  desligarAgora: "Desligar agora",
  desligarContagem: "Desliga em {tempo}",
  desligarCancelado: "Desligar sozinho cancelado.",
  instalarArquivo: "Para instalar, primeiro publique a página no GitHub Pages e abra o endereço https:// no celular. Abrindo o arquivo solto, o navegador não instala.",
  instalarIos: "No iPhone/iPad: toque em Compartilhar no navegador e depois em “Adicionar à Tela de Início”.",
  instalarAndroid: "No Android: abra o menu ⋮ do Chrome e toque em “Instalar app” ou “Adicionar à tela inicial”. Se a opção não aparecer, feche e abra o link de novo depois de alguns segundos.",
  instalarComputador: "No computador: clique no ícone de instalar na barra de endereço do Chrome/Edge, ou abra o menu do navegador e procure “Instalar aplicativo”.",
  jaInstalado: "O aplicativo já está instalado neste aparelho.",
  linkCopiado: "Link copiado. É só colar onde quiser compartilhar.",
  compartilharTexto: "Ouça {nome} ao vivo: {slogan}",
  copiarReserva: "Copie o endereço da barra do navegador: {link}",
  copiarSemLink: "Publique a página no GitHub Pages para ter um link para compartilhar.",
  pedirMusicaTexto: "Olá, {nome}! Quero pedir uma música:",
  slideImagemQuebradaTitulo: "Imagem do comercial não carregou",
  slideImagemQuebradaTexto: "Confira o nome do arquivo no config.js: {imagem}",
  slideImagemQuebradaCurta: "Imagem do comercial não carregou: confira o nome no config.js.",
 // PADRÃO VAZIO de propósito: sem preencher, slide
 // tel: com Texto vazio fica SEM legenda automática.
  slideLigue: ""
};
const TEXTOS_MAX = 300;
// slideLigue: teto 120 e variáveis só {numero}/{nome}/
// {slogan}, igual ao editor — variável errada ({numeros},
// {link}...) ou chave solta descarta o texto inteiro
// (volta ao padrão vazio), nunca aparece literal na tela.
const SLIDE_LIGUE_MAX = 120;
function variaveisSlideLigueOk(valor) {
  const resto = valor.split("{numero}").join("")
    .split("{nome}").join("").split("{slogan}").join("");
  return !resto.includes("{") && !resto.includes("}");
}
// Modelo validado de um texto da tela, SEM substituir
// variáveis — quem usa o mesmo modelo muitas vezes (slides)
// valida uma vez só e reaplica com aplicarVars.
function textoTelaModelo(chave) {
  const bruto = cfg.textos && cfg.textos[chave];
 // Mesma validação do editor (code points, proibidos e
 // visível de verdade): texto que o editor aceita o app
 // mostra; plantado inválido volta ao padrão. slideLigue
 // vazio/ausente é o padrão válido (sem legenda), não erro.
  const teto = chave === "slideLigue" ? SLIDE_LIGUE_MAX
    : TEXTOS_MAX;
  return (typeof bruto === "string" && bruto.trim() &&
    [...bruto].length <= teto &&
    !TEXTO_PROIBIDO.test(bruto) && temTextoVisivel(bruto) &&
    (chave !== "slideLigue" || variaveisSlideLigueOk(bruto)))
    ? bruto.trim() : TEXTOS_PADRAO[chave];
}
function textoTela(chave, vars) {
  return substituirVars(textoTelaModelo(chave), vars);
}
// Passada ÚNICA sobre o modelo: valor inserido nunca é
// revarrido — {numero} (ou {nome}/{slogan}) escrito dentro
// do nome/slogan/link é dado, não variável, e fica literal.
// Variável desconhecida no modelo também fica literal.
function aplicarVars(valor, dados) {
  return valor.replace(/\{([^{}]+)\}/g, (inteiro, chave) =>
    Object.prototype.hasOwnProperty.call(dados, chave)
      ? String(dados[chave]) : inteiro);
}
function substituirVars(valor, vars) {
  const dados = Object.assign({
    nome: cfgText(cfg.nome) || "a rádio",
    slogan: cfgText(cfg.slogan, 120)
  }, vars || {});
  return aplicarVars(valor, dados);
}
const TAMANHOS = {
  hora: ["--fs-hora", 30, 18, 44, "px"],
  dataTemp: ["--fs-data-temp", 14, 10, 20, "px"],
  tituloSlide: ["--fs-titulo-slide", 20, 12, 34, "px"],
  textoSlide: ["--fs-texto-slide", 15, 10, 24, "px"],
  status: ["--fs-status", 14, 10, 22, "px"],
  botoes: ["--fs-botoes", 13, 10, 20, "px"],
  logoAltura: ["--logo-max", 18, 8, 30, "dvh"]
};
(function applyTamanhos() {
  Object.keys(TAMANHOS).forEach((chave) => {
    const [prop, padrao, min, max, unidade] = TAMANHOS[chave];
    const bruto = cfg.tamanhos && cfg.tamanhos[chave];
    let valor = (typeof bruto === "number" ||
      (typeof bruto === "string" && bruto.trim() !== ""))
      ? Number(bruto) : NaN;
    if (!Number.isFinite(valor)) valor = padrao;
    valor = Math.min(max, Math.max(min, valor));
    document.documentElement.style.setProperty(prop, valor + unidade);
  });
})();

const statusEl = $("status");
const installBtn = $("installBtn");
const installHelp = $("installHelp");
const shareBtn = $("shareBtn");
const copyBtn = $("copyBtn");
const whatsBtn = $("whatsBtn");

// Textos visíveis vindos do editor/config (com padrão seguro).
(function applyTextos() {
  const porId = {
    installBtn: "botaoInstalar",
    shareBtn: "botaoCompartilhar", copyBtn: "botaoCopiar",
    whatsBtn: "botaoPedirMusica", slidesPause: "pausarSlides",
    casterFallback: "playerOficialBotao",
    participeBtn: "participeBotao",
    programacaoBtn: "botaoProgramacao",
    casterLigarBtn: "botaoLigarPlayer",
    casterDesligadoAviso: "statusDesligado"
  };
  Object.keys(porId).forEach((id) => {
    const el = $(id);
    if (el) el.textContent = textoTela(porId[id]);
  });
})();

let deferredInstall = null;

const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone =
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

function setText(id, value) {
  const el = $(id);
  if (el && value) el.textContent = value;
}

if (cfgText(cfg.nome)) document.title = cfgText(cfg.nome, 60) + " — Ouça ao vivo";
(function setupLogo() {
  const logo = $("radioLogo");
  const link = $("logoLink");
  const raw = cfgText(cfg.logo, 300);
 // Logo é SÓ arquivo local do pacote, de propósito: logo https
 // viraria rastreador externo (o servidor dela veria cada
 // ouvinte) e sumiria offline. Logo https/data:/javascript: ou
 // caminho inválido cai no padrão logo/logo.png, com aviso no
 // console (sem reproduzir o endereço).
  const localOk = raw && !/[:<>\"'`\\]/.test(raw) && !raw.includes("..") && !raw.startsWith("/");
  if (raw && !localOk) console.warn("Logo: só arquivo local do pacote; usando logo/logo.png.");
  logo.src = localOk ? encodeURI(raw).replace(/#/g, "%23")
    .replace(/\?/g, "%3F") : "logo/logo.png";
  logo.alt = "Logo da " + (cfgText(cfg.nome) || "rádio");
  logo.addEventListener("error", () => { logo.src = "icons/icon-512.png"; }, { once: true });
  const site = validHttpsUrl(cfg.site);
  if (site) {
    link.href = site;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", "Abrir o site oficial da " + (cfgText(cfg.nome) || "rádio"));
  } else {
    link.removeAttribute("href");
    link.removeAttribute("target");
    link.removeAttribute("rel");
    link.setAttribute("aria-label", "Logo da " + (cfgText(cfg.nome) || "rádio"));
  }
})();

// ---------- Player oficial Caster.fm (widget embutido) ----------
// Código oficial do botão "Get embed code" do Caster.fm: uma
// div.cstrEmbed + script //cdn.cloud.caster.fm//widgets/embed.js,
// que injeta o iframe do player. Aqui a div é montada por
// createElement a partir do config validado (token público,
// tema e cor) — config plantado não injeta atributo/script.
// Sem autoplay (o widget exige toque no PLAY) e sem stream
// direto: no plano free só o player deles pode tocar.
//
// VOLUME: no celular estreito o widget oficial
// esconde o slider de volume (captura do dono na :
// capa/título/Live/PLAY, sem volume; nas telas largas o
// volume aparece ao lado do PLAY). Não é corte nosso: a
// caixa não tinha altura máxima nem overflow sobre o
// iframe. A correção é dar ao iframe a largura interna do
// layout completo e escalar o conjunto para caber na tela
// (transform: scale), sem inventar atributo fora do código
// oficial. Breakpoint MEDIDO no navegador (2026-12-29,
// sem PLAY): volume só com largura interna >= 521px
// (360/480/520 sem volume; 521/540/600 com; cartão
// empilhado ~271px + margens ~287px; >=700 horizontal
// ~175px). Nenhum parâmetro oficial força o volume e
// theme=dark não resolve. CASTER_LARGURA_COMPLETA=540 é
// a ÚNICA constante: 521 medidos + 19px de margem p/
// borda/barra de rolagem interna/arredondamento não
// derrubarem a largura útil p/ <=520. Abaixo dela,
// escala = largura útil / constante; acima, sem escala.
// A altura visual é a altura
// que o embed pedir x escala (a caixa acompanha via
// ResizeObserver/MutationObserver, sem travar nem cortar).
// Trade-off declarado: PLAY/volume encolhem na mesma
// proporção da escala; se ficar pequeno no aparelho, o
// botão de reserva abre o pop-up oficial completo.
const CASTER_LARGURA_COMPLETA = 540;
function casterConfigValida() {
  const c = (cfg.caster && typeof cfg.caster === "object" &&
             !Array.isArray(cfg.caster)) ? cfg.caster : {};
  const token = typeof c.publicToken === "string"
    ? c.publicToken.trim() : "";
  const theme = typeof c.theme === "string" ? c.theme.trim() : "";
  const color = typeof c.color === "string" ? c.color.trim() : "";
 // Igual ao editor: token UUID canônico, tema light/dark,
 // cor 6 hex sem #. Fora disso, nenhum widget é montado.
  if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(token)) return null;
  if (theme !== "light" && theme !== "dark") return null;
  if (!/^[0-9a-fA-F]{6}$/.test(color)) return null;
  return { token: token.toLowerCase(), theme, color: color.toUpperCase() };
}
function casterFallbackUrl() {
  const site = validHttpsUrl(cfg.site);
  if (site) {
    try { return new URL(site).origin + "/player"; } catch (_) {}
  }
  return "https://tecwebradio.ismyradio.com/player";
}
function setStatus(text, isError) {
  if (!text) { statusEl.hidden = true; statusEl.textContent = ""; return; }
  statusEl.hidden = false;
  statusEl.textContent = text;
  statusEl.classList.toggle("error", Boolean(isError));
}
// Estado do widget p/ o Desligar sozinho desmontar e o
// "Ligar o player" remontar sem duplicar widget/script.
// O Caster é cross-origin: não dá p/ pausar por dentro;
// remover o embed/iframe da página encerra o áudio.
let casterDiv = null;
let casterScript = null;
let casterWidgetOk = false;
let casterDesmontado = false;
let casterVigia = null;
let casterPrazoFallback = null;
let casterObservandoIframe = null;
let casterObsResize = null;
let casterObsMutacao = null;
function pararVigiaCaster() {
  if (casterVigia) { clearInterval(casterVigia); casterVigia = null; }
  if (casterPrazoFallback) {
    clearTimeout(casterPrazoFallback); casterPrazoFallback = null;
  }
}
function mostrarFallbackCaster() {
 // Fallback/vigia NUNCA ressuscita widget desmontado pelo
 // temporizador: só o botão "Ligar o player" remonta.
  if (casterWidgetOk || casterDesmontado) return;
  const aviso = $("casterAviso");
  const fallback = $("casterFallback");
  aviso.textContent = textoTela("playerOficialAviso");
  aviso.hidden = false;
  fallback.hidden = false;
}
function conferirWidgetCaster() {
  if (casterDesmontado || !casterDiv) return false;
  if (casterDiv.querySelector("iframe")) {
    casterWidgetOk = true;
    ajustarEscalaCaster();
    $("casterAviso").hidden = true;
    $("casterFallback").hidden = true;
    return true;
  }
  return false;
}
function ajustarEscalaCaster() {
  const box = $("casterWidget");
  if (!box || !casterDiv || casterDesmontado) return;
  const div = casterDiv;
  const util = box.clientWidth;
  if (!util) return;
  const iframe = div.querySelector("iframe");
  if (iframe && iframe !== casterObservandoIframe) {
    casterObservandoIframe = iframe;
 // Religar monta iframe novo: observador do antigo sai,
 // sem acumular um par a cada ciclo desligar/religar.
    if (casterObsResize) casterObsResize.disconnect();
    if (casterObsMutacao) casterObsMutacao.disconnect();
    casterObsResize = null;
    casterObsMutacao = null;
    if (typeof ResizeObserver === "function") {
      casterObsResize = new ResizeObserver(ajustarEscalaCaster);
      casterObsResize.observe(iframe);
    }
    if (typeof MutationObserver === "function") {
      casterObsMutacao = new MutationObserver(ajustarEscalaCaster);
      casterObsMutacao.observe(iframe,
        { attributes: true, attributeFilter: ["style", "height"] });
    }
  }
  if (util >= CASTER_LARGURA_COMPLETA) {
    div.style.width = "";
    div.style.transform = "";
    box.style.height = "";
    box.style.overflow = "";
    return;
  }
  const escala = util / CASTER_LARGURA_COMPLETA;
  div.style.width = CASTER_LARGURA_COMPLETA + "px";
  div.style.transformOrigin = "0 0";
  div.style.transform = "scale(" + escala + ")";
  const altura = div.offsetHeight;
  if (altura > 0) {
    box.style.height = Math.ceil(altura * escala) + "px";
 // Só apara o excesso de layout (a caixa não escalada);
 // o conteúdo visual cabe exato em largura e altura.
    box.style.overflow = "clip";
  }
}
function montarCaster() {
  const box = $("casterWidget");
  const fallback = $("casterFallback");
  casterDesmontado = false;
  casterWidgetOk = false;
  pararVigiaCaster();
  $("casterDesligado").hidden = true;
  fallback.href = casterFallbackUrl();
 // Religar monta SEMPRE embed novo (div + script trocados,
 // um só de cada no DOM), igual à primeira montagem:
 // recolocar o div já renderizado recarregava o iframe sem
 // vigia/prazo — religar offline ou com o Caster falhando
 // deixava player morto sem aviso nem reserva. Com embed
 // novo, "ok" só vem de iframe criado DEPOIS de remontar
 // (conferirWidgetCaster), a vigia/prazo de 8s rearmam a
 // cada montagem e offline mostra o fallback na hora.
  if (casterDiv && casterDiv.parentNode) casterDiv.remove();
  casterDiv = null;
  casterObservandoIframe = null;
  const conf = casterConfigValida();
  if (!conf) {
    if (casterScript && casterScript.parentNode) casterScript.remove();
    casterScript = null;
    mostrarFallbackCaster();
    return;
  }
  const div = document.createElement("div");
  div.className = "cstrEmbed";
  div.setAttribute("data-type", "newStreamPlayer");
  div.setAttribute("data-publicToken", conf.token);
  div.setAttribute("data-theme", conf.theme);
  div.setAttribute("data-color", conf.color);
  div.setAttribute("data-channelId", "");
  div.setAttribute("data-rendered", "false");
 // Backlinks exigidos pelo código oficial do widget.
  ["Shoutcast Hosting", "Stream Hosting", "Radio Server Hosting"]
    .forEach((rotulo) => {
      const a = document.createElement("a");
      a.href = "https://www.caster.fm";
      a.textContent = rotulo;
      div.appendChild(a);
      div.appendChild(document.createTextNode(" "));
    });
  casterDiv = div;
  box.appendChild(div);
  ajustarEscalaCaster();
  if (navigator.onLine === false) mostrarFallbackCaster();
  if (casterScript && casterScript.parentNode) casterScript.remove();
  const script = document.createElement("script");
  script.src = "https://cdn.cloud.caster.fm/widgets/embed.js";
  script.async = true;
 // Erro de script de montagem antiga (já trocado) não mostra
 // fallback por cima da montagem nova.
  script.addEventListener("error", () => {
    if (casterScript === script) mostrarFallbackCaster();
  });
  casterScript = script;
  document.body.appendChild(script);
 // embed.js injeta o iframe e ajusta a altura via postMessage.
 // Se em 8s nenhum iframe apareceu (rede/adblock/CSP), o
 // ouvinte ganha aviso + botão p/ o pop-up oficial — nunca
 // tela morta. Se o iframe chegar depois, o fallback some.
 // A vigia NÃO desliga de vez: iframe que chega depois dos
 // 8s (rede lenta) esconde aviso+fallback em vez de duplicar
 // player e botão na tela. Desmontar para a vigia; religar
 // rearma vigia e prazo do zero (pararVigiaCaster acima).
  casterVigia = setInterval(() => {
    if (conferirWidgetCaster()) pararVigiaCaster();
  }, 500);
  casterPrazoFallback = setTimeout(() => {
    if (!conferirWidgetCaster()) mostrarFallbackCaster();
  }, 8000);
}
function desmontarCaster() {
  casterDesmontado = true;
  casterWidgetOk = false;
  pararVigiaCaster();
  if (casterObsResize) casterObsResize.disconnect();
  if (casterObsMutacao) casterObsMutacao.disconnect();
  casterObsResize = null;
  casterObsMutacao = null;
  casterObservandoIframe = null;
  const box = $("casterWidget");
  if (casterDiv && casterDiv.parentNode) casterDiv.remove();
  box.style.height = "";
  box.style.overflow = "";
  $("casterAviso").hidden = true;
  $("casterFallback").hidden = true;
  $("casterDesligadoAviso").textContent = textoTela("statusDesligado");
  $("casterDesligado").hidden = false;
}
(function setupCaster() {
  $("casterFallback").href = casterFallbackUrl();
  window.addEventListener("resize", ajustarEscalaCaster);
  window.addEventListener("orientationchange", ajustarEscalaCaster);
  window.addEventListener("offline", () => {
    if (!conferirWidgetCaster()) mostrarFallbackCaster();
  });
  window.addEventListener("online", () => {
 // Voltou a internet sem widget vivo (abriu/religou
 // offline ou o script falhou): tenta montar de novo,
 // sem recarregar a página. Desmontado pelo temporizador
 // NUNCA ressuscita sozinho: só o "Ligar o player".
    if (casterDesmontado || conferirWidgetCaster()) return;
    montarCaster();
  });
  montarCaster();
})();

// ---------- Desligar sozinho (temporizador) ----------
// Com player próprio só armaria tocando; aqui o estado
// do widget Caster é desconhecido (cross-origin), então
// arma/troca/cancela a qualquer hora e, ao vencer,
// desmonta o widget — tocando ou não, o som para. Trocar
// rearme limpo (um timer só); religar manual limpa tudo.
(function setupDesligar() {
  const select = $("sleepTimer");
  const contagem = $("sleepStatus");
  if (!select || !contagem) return;
  const opcoes = { "0": "desligarNao", "15": "desligar15",
                   "30": "desligar30", "60": "desligar60",
                   "agora": "desligarAgora" };
  Array.from(select.options).forEach((op) => {
    if (opcoes[op.value]) op.textContent = textoTela(opcoes[op.value]);
  });
  select.setAttribute("aria-label", textoTela("desligarRotulo"));
  let prazo = null;
  let contagemTimer = null;
  let avisoTimer = null;
  let vencimento = 0;
  function limparTimers() {
    if (prazo) { clearTimeout(prazo); prazo = null; }
    if (contagemTimer) { clearInterval(contagemTimer); contagemTimer = null; }
    if (avisoTimer) { clearTimeout(avisoTimer); avisoTimer = null; }
    vencimento = 0;
  }
  function mostrarContagem() {
    const resta = Math.max(0, vencimento - Date.now());
    const seg = Math.ceil(resta / 1000);
    const mm = String(Math.floor(seg / 60)).padStart(2, "0");
    const ss = String(seg % 60).padStart(2, "0");
    contagem.textContent = textoTela("desligarContagem",
      { tempo: mm + ":" + ss });
    contagem.hidden = false;
  }
  function vencer() {
    limparTimers();
    select.value = "0";
    contagem.hidden = true;
    contagem.textContent = "";
    setStatus("");
    desmontarCaster();
  }
  function cancelar(avisar) {
    const estavaArmado = Boolean(prazo);
    limparTimers();
    contagem.hidden = true;
    contagem.textContent = "";
    if (avisar && estavaArmado) {
      setStatus(textoTela("desligarCancelado"));
    }
  }
  select.addEventListener("change", () => {
    const valor = select.value;
    if (valor === "agora") { vencer(); return; }
    const minutos = Number(valor);
    if (![15, 30, 60].includes(minutos)) {
      select.value = "0";
      cancelar(true);
      return;
    }
    limparTimers();
    vencimento = Date.now() + minutos * 60 * 1000;
    prazo = setTimeout(vencer, minutos * 60 * 1000);
    contagemTimer = setInterval(mostrarContagem, 1000);
    mostrarContagem();
    const aviso = textoTela("statusVaiDesligar", { minutos });
    setStatus(aviso);
 // Aviso transitório: a contagem fica; o status libera
 // a altura depois de 5s (se ninguém trocou o texto).
 // Rearmar limpa o timer do aviso anterior (limparTimers):
 // rearmar os MESMOS minutos não apaga o aviso novo cedo
 // pelo prazo do aviso velho, de texto idêntico.
    avisoTimer = setTimeout(() => {
      avisoTimer = null;
      if (statusEl.textContent === aviso) setStatus("");
    }, 5000);
  });
 // Aba em segundo plano: o navegador pode atrasar timers;
 // ao voltar, prazo vencido desliga na hora (sem esperar
 // o timer atrasado) e a contagem se acerta pelo relógio.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !prazo) return;
    if (Date.now() >= vencimento) vencer();
    else mostrarContagem();
  });
  $("casterLigarBtn").addEventListener("click", () => {
    cancelar(false);
    select.value = "0";
    setStatus("");
    montarCaster();
  });
})();

// Busca de texto com teto e prazo (temperatura).
async function fetchTextCapped(url, maxBytes, rotulo, origemEsperada) {
  const controller = "AbortController" in window ? new AbortController() : null;
  const abortTimer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: controller ? controller.signal : undefined
    });
    if (origemEsperada) {
 // Redirect NÃO muda a origem esperada: a URL final
 // precisa ficar na MESMA origem, sempre https público.
      let finalOk = false;
      try {
        const final = new URL(res.url || "");
        finalOk = final.protocol === "https:" && !final.username &&
          !final.password && !isPrivateHost(final.hostname) &&
          final.origin === origemEsperada;
      } catch (_) { finalOk = false; }
      if (!finalOk) {
        console.warn((rotulo || "Pedido") +
          ": endereço final fora da origem esperada; resposta recusada.");
        try { if (res.body) await res.body.cancel(); } catch (_) {}
        return null;
      }
    }
    if (!res.ok) {
 // Erro HTTP não é silencioso: avisa o status (nunca a URL).
      console.warn((rotulo || "Pedido") + ": servidor respondeu HTTP " + res.status + ".");
      return null;
    }
    if (res.body && res.body.getReader) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > maxBytes) { try { reader.cancel(); } catch (_) {} return null; }
        text += decoder.decode(value, { stream: true });
      }
      return text + decoder.decode();
    }
    const text = await res.text();
    return text.length > maxBytes ? null : text;
  } finally {
    if (abortTimer) clearTimeout(abortTimer);
  }
}

// ---------- Clima segue o NOME da cidade ----------
// A Cidade preenchida manda na temperatura: o nome é
// geocodificado no Open-Meteo (gratuito, sem chave) e a
// temperatura é consultada nas coordenadas ACHADAS.
// Formato documentado da API de geocodificação:
// GET https://geocoding-api.open-meteo.com/v1/search?
// name=<cidade>&count=20&language=pt&format=json devolve
// {results:[{name,latitude,longitude,country_code,
// admin1,population,...}]}; sem resultado, o campo
// results vem AUSENTE. admin1 é o nome do estado.
// Escolha fail-closed: só resultado brasileiro
// (country_code "BR" exigido sempre, com ou sem UF) com
// o MESMO nome (sem acento/caixa); com UF escrita
// ("Nome - UF", "Nome/UF", "Nome, UF" ou "Nome-UF"), só
// o do estado da UF — homônima de outro estado nunca
// entra. Entre as homônimas que casam, manda primeiro
// o feature_code (sede administrativa PPLA2/PPLA/PPLC
// > povoado PPL > outros > ausente/inválido) e só
// dentro do nível mais alto a população: sede única
// vence povoados mesmo sem população deles; empate
// real entre sedes principais (população ausente ou
// empatada no nível mais alto) é ambíguo e não entra
// (ver escolherResultadoGeo).
// Nada casando = sem coordenadas da cidade (reserva do
// config ou temperatura escondida), nunca outra cidade
// rotulada com este nome. O rótulo é a cidade como o
// dono escreveu.
const UF_ESTADO = {
  AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas",
  BA: "Bahia", CE: "Ceará", DF: "Distrito Federal",
  ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão",
  MT: "Mato Grosso", MS: "Mato Grosso do Sul",
  MG: "Minas Gerais", PA: "Pará", PB: "Paraíba",
  PR: "Paraná", PE: "Pernambuco", PI: "Piauí",
  RJ: "Rio de Janeiro", RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima",
  SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe",
  TO: "Tocantins"
};
const CIDADE_MAX = 60; // igual ao editor (validar)
function normalizarNomeCidade(valor) {
  return valor.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[-.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
// Cidade válida p/ o clima, ou null (vazia/inválida:
// sem busca e sem rótulo). Igual ao editor: teto de 60,
// controle/bidi barrados, só letras (acento vale),
// espaços, hífen, apóstrofo e ponto no nome; UF válida
// no fim separada por -, / ou, (com ou sem espaços).
// Sufixo de 2 letras que não é UF é parte do nome
// (ex.: "Xangri-lá"). Nome com menos de 2 letras ou
// começando/terminando em pontuação não vale.
function analisarCidade(bruto) {
  if (typeof bruto !== "string") return null;
  const rotulo = bruto.trim();
  if (!rotulo || [...rotulo].length > CIDADE_MAX ||
      TEXTO_PROIBIDO.test(rotulo)) return null;
  let nome = rotulo;
  let uf = null;
  const m = rotulo.match(/^(.+?)\s*[-/,]\s*([A-Za-z]{2})$/);
  if (m && UF_ESTADO[m[2].toUpperCase()]) {
    nome = m[1].trim();
    uf = m[2].toUpperCase();
  }
  if (!/^[\p{L}\p{M} .'\u2019-]+$/u.test(nome)) return null;
  if ((nome.match(/\p{L}/gu) || []).length < 2) return null;
  if (!/^\p{L}/u.test(nome) || !/\p{L}$/u.test(nome)) return null;
  return { rotulo, nome, uf,
           chave: normalizarNomeCidade(nome) + "|" + (uf || "") };
}
function coordsValidas(lat, lon) {
 // Só número de verdade: null/true/texto não vira 0,0
 // nem 1,1 rotulado com a cidade. 0,0 é recusado (é o
 // "sem reserva" do config).
  return typeof lat === "number" && typeof lon === "number" &&
    Number.isFinite(lat) && Number.isFinite(lon) &&
    Math.abs(lat) <= 90 && Math.abs(lon) <= 180 &&
    !(lat === 0 && lon === 0);
}
// Cache das coordenadas achadas, por cidade normalizada,
// por 24 h (memória + localStorage quando houver).
// Trocar a cidade troca a chave: cache velho de outra
// cidade nunca é usado. Ao reler, tudo é revalidado
// (coordenadas na faixa, UF e nome casando, prazo) —
// registro vencido/malformado é ignorado e a busca
// refaz. RESIDUAL DECLARADO: quem tem acesso ao
// aparelho/navegador pode FORJAR um registro bem
// formado (nome/UF casando, prazo válido) com
// coordenadas de outro lugar, e a temperatura desse
// lugar aparece rotulada com a cidade por até 24 h —
// no cliente não há como assinar o cache. É acesso
// local ao próprio aparelho; apagar os dados do site
// limpa. Declarado no MANUAL, não escondido.
const GEO_CACHE_PREFIXO = "clima-cidade-v3:";
const GEO_CACHE_PRAZO = 24 * 60 * 60 * 1000;
const _geoCacheMem = new Map();
function _registroGeoValido(dados, cidade) {
  const agora = Date.now();
  if (!dados || typeof dados !== "object" ||
      Array.isArray(dados) ||
      !coordsValidas(dados.lat, dados.lon) ||
      typeof dados.ts !== "number" ||
      !Number.isFinite(dados.ts) ||
      dados.ts > agora || agora - dados.ts >= GEO_CACHE_PRAZO ||
      dados.uf !== (cidade.uf || null) ||
      dados.nome !== normalizarNomeCidade(cidade.nome)) {
    return null;
  }
  return { lat: dados.lat, lon: dados.lon };
}
function lerCacheGeo(cidade) {
  const doCacheMem = _registroGeoValido(
    _geoCacheMem.get(cidade.chave), cidade);
  if (doCacheMem) return doCacheMem;
  try {
    const bruto = window.localStorage.getItem(
      GEO_CACHE_PREFIXO + cidade.chave);
    if (typeof bruto !== "string" || bruto.length > 512) {
      return null;
    }
    const dados = JSON.parse(bruto);
    const achado = _registroGeoValido(dados, cidade);
    if (achado) _geoCacheMem.set(cidade.chave, dados);
    return achado;
  } catch (_) {
    return null; // sem storage/JSON quebrado: busca de novo
  }
}
function gravarCacheGeo(cidade, coords) {
  const registro = { lat: coords.lat, lon: coords.lon,
    ts: Date.now(), uf: cidade.uf || null,
    nome: normalizarNomeCidade(cidade.nome) };
  _geoCacheMem.set(cidade.chave, registro);
  try {
    window.localStorage.setItem(
      GEO_CACHE_PREFIXO + cidade.chave,
      JSON.stringify(registro));
  } catch (_) { /* memória já guarda nesta abertura */ }
}
// Escolha do resultado (fail-closed, ver cabeçalho do
// bloco): resposta fora do formato documentado, results
// ausente/não-lista, nome diferente, fora do Brasil,
// estado divergente da UF ou coordenada inválida nunca
// viram clima desta cidade.
// HOMÔNIMAS: manda primeiro o feature_code do
// Open-Meteo/GeoNames, validado como código exato
// (maiúsculas, sem espaço; grafia fora do padrão ou
// tipo errado nunca promove ninguém):
// nível 3: PPLC/PPLA/PPLA2 — sede administrativa
// (capital, capital de estado, sede de
// município: a cidade de verdade);
// nível 2: PPL — povoado/lugar povoado;
// nível 1: qualquer outro código válido (PPLA3-5,
// PPLX, PPLL, STLMT etc.);
// nível 0: feature_code ausente ou inválido.
// Só o nível mais alto presente concorre. Nível mais
// alto com UMA candidata: ela vence, mesmo que as de
// nível menor não tenham população conhecida — é o
// caso de Limoeiro-PE (sede PPLA2 com população e 2
// povoados sem população no mesmo estado: a sede
// entra e rotula "em Limoeiro-PE"). Nível mais alto
// com VÁRIAS candidatas distintas: só entra se TODAS
// tiverem população conhecida (>0) e houver uma maior
// única — empate real entre sedes principais, ou
// população ausente/empatada no nível mais alto, é
// ambíguo: devolve null e quem chama cai na reserva
// SEM nome ou esconde a temperatura. Nunca chuta a
// primeira da lista rotulando com a cidade. Entradas
// repetidas do MESMO lugar (mesmas coordenadas)
// contam uma vez só, ficando com o maior nível e a
// população conhecida entre as repetições.
function _nivelFeatureCode(valor) {
  if (typeof valor !== "string") return 0;
  // Código EXATO (v1.01): sem trim/upper — grafia fora do
  // padrão (minúscula, espaço) nunca promove ninguém.
  const codigo = valor;
  if (!/^[A-Z]{1,10}[0-9]?$/.test(codigo)) return 0;
  if (codigo === "PPLC" || codigo === "PPLA" ||
      codigo === "PPLA2") return 3;
  if (codigo === "PPL") return 2;
  return 1;
}
function escolherResultadoGeo(data, cidade) {
  if (!data || typeof data !== "object" ||
      Array.isArray(data)) return null;
  if (data.results === undefined) return null;
  if (!Array.isArray(data.results)) return null;
  const nomeAlvo = normalizarNomeCidade(cidade.nome);
  const estadoAlvo = cidade.uf
    ? normalizarNomeCidade(UF_ESTADO[cidade.uf]) : null;
  const candidatos = [];
  for (const r of data.results.slice(0, 20)) {
    if (!r || typeof r !== "object" || Array.isArray(r)) continue;
    if (typeof r.name !== "string" ||
        normalizarNomeCidade(r.name) !== nomeAlvo) continue;
    if (!coordsValidas(r.latitude, r.longitude)) continue;
    if (r.country_code !== "BR") continue;
    if (estadoAlvo && (typeof r.admin1 !== "string" ||
        normalizarNomeCidade(r.admin1) !== estadoAlvo)) continue;
    const pop = (typeof r.population === "number" &&
      Number.isInteger(r.population) && r.population > 0 &&
      r.population <= 20000000) ? r.population : null;
    const nivel = _nivelFeatureCode(r.feature_code);
    const repetido = candidatos.find((c) =>
      c.lat === r.latitude && c.lon === r.longitude);
    if (repetido) {
      if (repetido.pop === null) repetido.pop = pop;
      if (nivel > repetido.nivel) repetido.nivel = nivel;
      continue;
    }
    candidatos.push({ lat: r.latitude, lon: r.longitude,
                      pop, nivel });
  }
  if (!candidatos.length) return null;
  // Nível maior único vence (sede contra povoados).
  // Mesmo nível no topo (resposta REAL de Limoeiro-PE:
  // 3 resultados TODOS PPL, a sede com população 56510
  // e 2 povoados SEM população): exatamente UMA com
  // população conhecida escolhe ela; várias com
  // população, a maior ÚNICA; nenhuma com população
  // ou empate no topo = ambíguo, recusa sem chutar.
  const nivelMax = Math.max(...candidatos.map((c) => c.nivel));
  const topo = candidatos.filter((c) => c.nivel === nivelMax);
  if (topo.length === 1) return { lat: topo[0].lat, lon: topo[0].lon };
  const comPop = topo.filter((c) => c.pop !== null);
  if (comPop.length === 1) {
    return { lat: comPop[0].lat, lon: comPop[0].lon };
  }
  if (!comPop.length) return null;
  comPop.sort((a, b) => b.pop - a.pop);
  if (comPop[0].pop === comPop[1].pop) return null;
  return { lat: comPop[0].lat, lon: comPop[0].lon };
}
async function coordsDaCidade(cidade) {
  const cache = lerCacheGeo(cidade);
  if (cache) return cache;
  const url = "https://geocoding-api.open-meteo.com/v1/search?name=" +
    encodeURIComponent(cidade.nome) +
    "&count=20&language=pt&format=json";
 // Mesmo fetch com teto/prazo da temperatura: o prazo
 // cobre o corpo inteiro (AbortController até o fim da
 // leitura) e redirect p/ fora da origem é recusado.
  const text = await fetchTextCapped(url, 32768,
    "Cidade do clima", "https://geocoding-api.open-meteo.com");
  if (text === null) return null;
  let data;
  try { data = JSON.parse(text); } catch (_) { return null; }
  const coords = escolherResultadoGeo(data, cidade);
  if (coords) gravarCacheGeo(cidade, coords);
  return coords;
}

// ---------- Faixa: hora certa, calendário e temperatura ----------
(function setupInfoBar() {
  const bar = $("infoBar");
  const clockEl = $("infoClock");
  const dateEl = $("infoDate");
  const tempEl = $("infoTemp");
  const showClock = cfg.mostrarRelogio === true;
  const showTemp = cfg.mostrarTemperatura === true;
  if (!showClock && !showTemp) return;

 // Faixa estável: a estrutura (separadores/visibilidade) só muda
 // quando uma parte aparece ou some; a cada segundo muda SÓ o texto
 // do relógio, sem reconstruir a faixa nem mexer na data/temperatura.
  let barSignature = null;
  let lastClockText = "";
  let lastDateText = "";
  function renderBar() {
    const parts = [clockEl, dateEl, tempEl].filter((el) => el.textContent);
    const signature = parts.map((el) => el.id).join(",");
    if (signature === barSignature) return;
    barSignature = signature;
    bar.hidden = parts.length === 0;
 // Empilhado: hora grande em cima; embaixo data • temperatura.
 // O separador só entra antes da temperatura quando há data.
    [clockEl, dateEl, tempEl].forEach((el) => {
      el.classList.toggle("info-sep",
        el === tempEl && Boolean(dateEl.textContent) && Boolean(tempEl.textContent));
    });
  }
  function tickClock() {
    if (!showClock || document.hidden) return;
    const now = new Date();
    const clockText = now.toLocaleTimeString("pt-BR", { hour12: false });
    if (clockText !== lastClockText) {
      lastClockText = clockText;
      clockEl.textContent = clockText;
    }
    const date = now.toLocaleDateString("pt-BR", {
      weekday: "long", day: "numeric", month: "long"
    });
    const dateText = date.charAt(0).toUpperCase() + date.slice(1);
    if (dateText !== lastDateText) {
      lastDateText = dateText;
      dateEl.textContent = dateText;
    }
    renderBar();
  }
  tickClock();
  if (showClock) setInterval(tickClock, 1000);

  let lastTempAt = 0;
  async function updateTemp() {
    if (!showTemp || document.hidden) return;
 // Freio: voltar à aba não refaz a busca se a última tem
 // menos de 5 min (o ciclo normal é de 15 min).
    if (Date.now() - lastTempAt < 5 * 60 * 1000) return;
    lastTempAt = Date.now();
 // O clima segue o NOME da Cidade: geocodifica o nome
 // e consulta a temperatura nas coordenadas achadas.
 // latitude/longitude do config são só RESERVA
 // opcional: entram quando a cidade não é achada
 // (nome sem resultado no Brasil/UF, homônimas
 // ambíguas, sem internet na busca) OU quando a
 // consulta de temperatura nas coordenadas achadas
 // falha. Temperatura da RESERVA nunca leva o rótulo
 // da cidade: a reserva pode ter ficado de outra
 // cidade (trocar a Cidade mantendo latitude/
 // longitude velhas) e rotular seria clima errado
 // com nome novo — só "NN°C", sem nome. Rótulo só
 // quando as coordenadas vieram da cidade achada
 // pelo nome E a temperatura veio delas. Cidade
 // vazia/inválida: sem busca e sem rótulo. Sem
 // cidade achada e sem reserva válida (ou as duas
 // consultas falhando), a temperatura some honesta.
    const cidade = analisarCidade(cfg.cidade);
    let coordsCidade = null;
    if (cidade) {
      try { coordsCidade = await coordsDaCidade(cidade); }
      catch (_) { coordsCidade = null; } // falha da busca: reserva
    }
    const reserva = coordsValidas(cfg.latitude, cfg.longitude)
      ? { lat: cfg.latitude, lon: cfg.longitude } : null;
 // Uma consulta de temperatura; null = falhou (rede,
 // redirect p/ outra origem, corpo/resposta inválida).
    async function buscarTemp(coords) {
      const url = "https://api.open-meteo.com/v1/forecast?latitude=" + coords.lat +
        "&longitude=" + coords.lon + "&current=temperature_2m&timezone=America%2FSao_Paulo";
      try {
 // Redirect da temperatura também não muda a origem: só
 // vale resposta final do próprio open-meteo (https público,
 // sem credencial); outra origem é falha da consulta.
        const text = await fetchTextCapped(url, 32768, "Temperatura",
          "https://api.open-meteo.com");
        if (text === null) return null;
        const data = JSON.parse(text);
        const temp = data && data.current && data.current.temperature_2m;
        if (typeof temp !== "number" || !Number.isFinite(temp) ||
            temp < -50 || temp > 60) return null;
        return temp;
      } catch (_) { return null; }
    }
    let temp = null;
    let daCidade = false;
    if (coordsCidade) {
      temp = await buscarTemp(coordsCidade);
      daCidade = temp !== null;
    }
    if (temp === null && reserva &&
        !(coordsCidade && reserva.lat === coordsCidade.lat &&
          reserva.lon === coordsCidade.lon)) {
 // Cidade achada mas a temperatura dela falhou (ou
 // cidade não achada): tenta a reserva, SEM rótulo.
      temp = await buscarTemp(reserva);
      daCidade = false;
    }
    if (temp === null) {
      if (tempEl.textContent) tempEl.textContent = ""; // falha esconde só a temperatura
    } else {
 // Rótulo = cidade como o dono escreveu, SÓ se a
 // temperatura veio das coordenadas dela achada
 // pelo nome; reserva (ou cidade vazia/inválida)
 // mostra só o número, nunca nome de cidade em
 // clima de outro lugar.
      const tempText = Math.round(temp) + "°C" +
        (cidade && daCidade ? " em " + cidade.rotulo : "");
      if (tempEl.textContent !== tempText) tempEl.textContent = tempText;
    }
    renderBar();
  }
  updateTemp();
  if (showTemp) {
    setInterval(updateTemp, 15 * 60 * 1000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) updateTemp();
    });
  }
})();

// ---------- Instalar como aplicativo ----------
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstall = event;
});

function installInstructions() {
  if (location.protocol === "file:") return textoTela("instalarArquivo");
  if (isIos) return textoTela("instalarIos");
  if (/android/i.test(navigator.userAgent)) return textoTela("instalarAndroid");
  return textoTela("instalarComputador");
}

let installBusy = false;
installBtn.addEventListener("click", async () => {
  if (installBusy) return;
  installBusy = true;
  try { await installClick(); } finally { installBusy = false; }
});
async function installClick() {
  if (!installHelp.hidden && !deferredInstall) {
    installHelp.hidden = true; // tocar de novo fecha a ajuda
    return;
  }
  if (isStandalone || appInstalled) {
    installHelp.textContent = textoTela("jaInstalado");
    installHelp.hidden = false;
    return;
  }
  if (deferredInstall) {
    try {
      const r = deferredInstall.prompt();
      if (r && r.catch) await r.catch(() => {});
      await deferredInstall.userChoice;
    } catch (_) { installHelp.textContent = installInstructions(); installHelp.hidden = false; }
    deferredInstall = null;
    return;
  }
  installHelp.textContent = installInstructions();
  installHelp.hidden = false;
}

let appInstalled = false;
window.addEventListener("appinstalled", () => {
  appInstalled = true;
  installBtn.textContent = textoTela("botaoInstalado");
  installHelp.hidden = true;
  setStatus(textoTela("statusInstalado"));
});
if (isStandalone) installBtn.textContent = textoTela("botaoInstalado");

// ---------- Compartilhar ----------
function cleanPageUrl() {
 // Endereço público canônico primeiro: compartilhar/copiar usam
 // ele mesmo na prévia/file:, não o endereço temporário.
  const publico = validHttpsUrl(cfg.enderecoPublico);
  if (publico) return publico.endsWith("/") ? publico : publico + "/";
  if (location.protocol === "file:") return "";
  return location.origin + location.pathname;
}
function shareText() {
  const url = cleanPageUrl();
  return (textoTela("compartilharTexto") + (url ? " " + url : "")).trim();
}

shareBtn.addEventListener("click", () => {
  if (!cleanPageUrl()) { setStatus(textoTela("copiarSemLink")); return; }
  const whats = "https://wa.me/?text=" + encodeURIComponent(shareText());
  const aberta = window.open(whats, "_blank", "noopener,noreferrer");
  if (!aberta) {
 // Popup bloqueado: avisa e mostra o caminho manual, sem
 // deixar o toque sem retorno.
    setStatus(cleanPageUrl()
      ? textoTela("copiarReserva", { link: cleanPageUrl() })
      : textoTela("copiarSemLink"));
  }
});

copyBtn.addEventListener("click", async () => {
  try {
    if (!cleanPageUrl()) throw new Error("file");
    await navigator.clipboard.writeText(cleanPageUrl());
    const anterior = statusEl.hidden ? "" : statusEl.textContent;
    setStatus(textoTela("linkCopiado"));
    setTimeout(() => {
      if (statusEl.textContent === textoTela("linkCopiado")) {
        setStatus(anterior);
      }
    }, 3000);
  } catch (_) {
    setStatus(cleanPageUrl()
      ? textoTela("copiarReserva", { link: cleanPageUrl() })
      : textoTela("copiarSemLink"));
  }
});

// ---------- WhatsApp e redes sociais com ícones ----------
const digits = (typeof cfg.whatsapp === "string" ? cfg.whatsapp
  : (typeof cfg.whatsapp === "number" && Number.isFinite(cfg.whatsapp)
      ? String(Math.trunc(cfg.whatsapp)) : "")).replace(/\D/g, "");
const whatsNumber = digits.length >= 12 && digits.length <= 15 && !/^(\d)\1+$/.test(digits) ? digits : "";
if (whatsNumber) {
  whatsBtn.href = "https://wa.me/" + whatsNumber + "?text=" +
    encodeURIComponent(textoTela("pedirMusicaTexto"));
  whatsBtn.hidden = false;
}

// ---------- Menu "Participe" (WhatsApp) ----------
// Botão SEMPRE visível na linha de menus (: na
// ele sumia com o WhatsApp vazio e o dono cobrou). As
// opções são a lista "participe" do config (aba Participe
// do editor: adicionar/remover/reordenar/editar), cada
// uma {rotulo, mensagem}; config antigo sem a lista usa
// as 5 padrão. Com WhatsApp válido cada opção abre o
// WhatsApp com a mensagem pronta (só texto codificado no
// link wa.me do número validado — item plantado não
// injeta HTML nem URL). Sem WhatsApp: aviso honesto.
// Lista vazia/toda inválida: aviso sem opções. Nunca
// botão morto nem link quebrado.
const PARTICIPE_MAX = 12;
const PARTICIPE_ROTULO_MAX = 60;
const PARTICIPE_MENSAGEM_MAX = 300;
const PARTICIPE_PADRAO = [
  { rotulo: "Pedido de oração",
    mensagem: "Olá, {nome}! Quero fazer um pedido de oração:" },
  { rotulo: "Meu testemunho",
    mensagem: "Olá, {nome}! Quero contar meu testemunho:" },
  { rotulo: "Mandar um áudio",
    mensagem: "Olá, {nome}! Vou mandar um áudio para a rádio." },
  { rotulo: "Pedir música",
    mensagem: "Olá, {nome}! Quero pedir uma música:" },
  { rotulo: "Votar no louvor",
    mensagem: "Olá, {nome}! Meu voto para o louvor da semana é:" }
];
function participeTextoOk(valor, teto) {
 // Igual ao editor: texto não vazio até o teto em CODE
 // POINTS (emoji vale 1), sem proibido e com algo visível
 // de verdade (definição única em temTextoVisivel).
  return typeof valor === "string" && valor.trim() &&
    [...valor.trim()].length <= teto &&
    !TEXTO_PROIBIDO.test(valor) && temTextoVisivel(valor);
}
function participeOpcoes() {
  const bruto = cfg.participe;
 // Presente com tipo errado (texto/objeto/número/null) NÃO
 // cai nas opções padrão: o editor recusa esse config, e no
 // app plantado ele vale lista vazia (aviso sem opções).
 // Só AUSENTE (config antigo) converte/padrão, abaixo.
  if (bruto !== undefined && !Array.isArray(bruto)) return [];
  let lista = Array.isArray(bruto) ? bruto : null;
  if (!lista) {
 // Config antigo sem a lista: converte os textos
 // antigos das opções, preservando o que foi editado.
    const t = (cfg.textos && typeof cfg.textos === "object")
      ? cfg.textos : {};
    const legado = [["partOracao", "partOracaoMsg"],
      ["partTestemunho", "partTestemunhoMsg"],
      ["partAudio", "partAudioMsg"],
      ["partMusica", "pedirMusicaTexto"],
      ["partVoto", "partVotoMsg"]];
    lista = legado.some(([r, m]) => r in t || m in t)
      ? legado.map(([r, m], i) => ({
          rotulo: typeof t[r] === "string" ? t[r]
            : PARTICIPE_PADRAO[i].rotulo,
          mensagem: typeof t[m] === "string" ? t[m]
            : PARTICIPE_PADRAO[i].mensagem }))
      : PARTICIPE_PADRAO;
  }
  return lista.slice(0, PARTICIPE_MAX)
    .filter((item) => item && typeof item === "object" &&
      !Array.isArray(item) &&
      participeTextoOk(item.rotulo, PARTICIPE_ROTULO_MAX) &&
      participeTextoOk(item.mensagem, PARTICIPE_MENSAGEM_MAX))
    .map((item) => ({
      rotulo: substituirVars(item.rotulo.trim()),
      mensagem: substituirVars(item.mensagem.trim())
    }));
}
(function menuParticipe() {
  const abrir = $("participeBtn");
  if (!abrir) return;
  const numero = whatsNumber;
  const opcoes = participeOpcoes();
  const dlg = document.createElement("dialog");
  if (typeof dlg.showModal !== "function") {
 // Navegador antigo sem <dialog>: com WhatsApp e opções
 // fica o botão de música (whatsBtn); senão o toque avisa.
    if (!numero) {
      abrir.addEventListener("click", () =>
        setStatus(textoTela("participeSemWhatsApp")));
    } else if (!opcoes.length) {
      abrir.addEventListener("click", () =>
        setStatus(textoTela("participeSemOpcoes")));
    } else {
      abrir.addEventListener("click", () => whatsBtn.click());
    }
    return;
  }
  const criar = (tag, classe, texto) => {
    const el = document.createElement(tag);
    el.className = classe;
    if (texto) el.textContent = texto;
    return el;
  };
  dlg.className = "participe";
  dlg.setAttribute("aria-label", textoTela("participeTitulo"));
  dlg.appendChild(criar("h2", "", textoTela("participeTitulo")));
  if (!numero) {
    dlg.appendChild(criar("p", "participe-sem-whats",
      textoTela("participeSemWhatsApp")));
  } else if (!opcoes.length) {
    dlg.appendChild(criar("p", "participe-sem-whats",
      textoTela("participeSemOpcoes")));
  } else {
    opcoes.forEach((opcao) => {
      const a = criar("a", "participe-item");
      a.href = "https://wa.me/" + numero + "?text=" +
        encodeURIComponent(opcao.mensagem);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.appendChild(criar("strong", "", opcao.rotulo));
      a.addEventListener("click", () => dlg.close());
      dlg.appendChild(a);
    });
    dlg.appendChild(criar("p", "", textoTela("participeAviso")));
    whatsBtn.hidden = true;
  }
  const fechar = criar("button", "btn", textoTela("participeFechar"));
  fechar.type = "button";
  fechar.addEventListener("click", () => dlg.close());
  dlg.appendChild(fechar);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  abrir.addEventListener("click", () => dlg.showModal());
  document.body.appendChild(dlg);
})();

const ICONS = {
  whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.3z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.9.1-3.2 0-3.6 0-4.8-.1-3.3-.1-4.8-1.7-4.9-4.9-.1-1.3-.1-1.6-.1-4.8s0-3.6.1-4.8C2.4 4 4 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zm0 3.6a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.5 12 4.5 12 4.5s-7 0-8.9.6A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.6 8.9.6 8.9.6s7 0 8.9-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 23.5 12 31 31 0 0 0 23 7.2zM9.8 15.5v-7l6 3.5-6 3.5z"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.6 6.7a5.8 5.8 0 0 1-3.5-4.2V2h-3.4v13.7a2.9 2.9 0 1 1-2-2.7V9.5a6.3 6.3 0 1 0 5.4 6.2V8.6a9 9 0 0 0 5.2 1.6V6.8c-.6 0-1.2 0-1.7-.1z"/></svg>',
  site: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm7.9 6h-3a15.6 15.6 0 0 0-1.4-3.3A8 8 0 0 1 19.9 8zM12 4.1c.9 1.2 1.9 2.8 2.4 3.9H9.6C10.1 6.9 11.1 5.3 12 4.1zM4.1 8a8 8 0 0 1 4.4-3.3A15.6 15.6 0 0 0 7.1 8h-3zM4.1 10h2.6c-.1.7-.2 1.3-.2 2s.1 1.3.2 2H4.1a8.2 8.2 0 0 1 0-4zm.9 6h3c.3 1.2.8 2.3 1.4 3.3A8 8 0 0 1 5 16zm7 3.9c-.9-1.2-1.9-2.8-2.4-3.9h4.8c-.5 1.1-1.5 2.7-2.4 3.9zm2.6-5.9H9.4a14 14 0 0 1 0-4h5.2a14 14 0 0 1 0 4zm.9 5.3c.6-1 1.1-2.1 1.4-3.3h3a8 8 0 0 1-4.4 3.3zm1.4-5.3c.1-.7.2-1.3.2-2s-.1-1.3-.2-2h2.6a8.2 8.2 0 0 1 0 4h-2.6z"/></svg>'
};

const social = $("social");
[
  ["whatsapp", "WhatsApp da rádio", whatsNumber ? "https://wa.me/" + whatsNumber : ""],
  ["site", "Site da rádio", cfg.site],
  ["instagram", "Instagram da rádio", cfg.instagram],
  ["facebook", "Facebook da rádio", cfg.facebook],
  ["youtube", "YouTube da rádio", cfg.youtube],
  ["tiktok", "TikTok da rádio", cfg.tiktok]
].forEach(([key, label, rawUrl]) => {
  const url = validHttpsUrl(rawUrl);
  if (!url) return;
  const a = document.createElement("a");
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.className = key;
  a.setAttribute("aria-label", label);
  a.title = label;
  a.innerHTML = ICONS[key];
  social.appendChild(a);
});

// ---------- Slides de fotos, textos e comerciais ----------
// Posição configurável: "abaixo" move a área para depois do player.
if (String(cfg.posicaoSlides || "acima").trim().toLowerCase() === "abaixo") {
  const slidesBoxEl = $("slidesBox");
  const casterBoxEl = $("casterBox");
  if (slidesBoxEl && casterBoxEl && casterBoxEl.parentNode) {
    casterBoxEl.parentNode.insertBefore(slidesBoxEl, casterBoxEl.nextSibling);
  }
}
(function setupSlides() {
  const box = $("slidesBox");
  const viewport = $("slidesViewport");
  const track = $("slidesTrack");
  const dotsBox = $("slidesDots");
  const pauseBtn = $("slidesPause");
  const raw = Array.isArray(cfg.slides) ? cfg.slides : [];

  function validImage(value) {
    const v = String(value || "").trim();
    if (!v) return "";
    if (/^https:\/\//i.test(v)) return validHttpsUrl(v);
 // Caminho relativo dentro do pacote: aceita espaço e acento no
 // nome do arquivo; recusa esquema, //, .. e caracteres de HTML.
    if (!/[:<>\"'`\\]/.test(v) && !v.includes("..") && !v.startsWith("/")) return v;
    return "";
  }

 // TETO DURO DE EXAME: no máximo os 1.000 primeiros
 // slides BRUTOS são examinados (válidos, vazios ou
 // inválidos — contam todos), e no máximo 30 VÁLIDOS
 // entram. É o teto de exame que fecha a classe do
 // congelamento: 200 mil slides inválidos DISTINTOS
 // (porta inválida na imagem, título invisível +
 // imagem inválida, punycode, credencial) custavam
 // segundos validando um por um, porque nenhum virava
 // válido p/ bater no teto de 30 e a memoização só
 // ajuda repetido. Com 1.000, a pior variante medida
 // fica em dezenas de ms (MANUAL). Lista maior que o
 // teto: o resto é IGNORADO sem exame, mesmo com
 // válido depois dele, e o console avisa nomeando o
 // teto e o total. Dentro do teto, válido depois de
 // vazios/inválidos continua entrando, na ordem (o
 // editor limita a 30, então lista normal nunca chega
 // perto do teto). Checagem barata de conteúdo antes
 // de validar URL/imagem e memoização continuam.
 // Depois do 30º válido dentro do teto, a varredura
 // continua só p/ saber se um válido foi cortado DE
 // FATO: esse aviso só sai nesse caso (30 válidos +
 // inválidos depois, dentro do teto, = sem aviso).
 // slideLigue validado UMA vez, fora do laço (modelo +
 // nome/slogan prontos; por slide só troca o {numero}).
  const SLIDES_EXAMINAR_MAX = 1000;
  const slideLigueModelo = textoTelaModelo("slideLigue");
  const slideLigueDados = {
    nome: cfgText(cfg.nome) || "a rádio",
    slogan: cfgText(cfg.slogan, 120),
    numero: ""
  };
  const _memoSlide = new Map();
  function validacaoMemoizada(tipo, valor, validar) {
    if (typeof valor !== "string") return validar(valor);
    const chave = tipo + "\n" + valor;
    if (_memoSlide.has(chave)) return _memoSlide.get(chave);
    const resultado = validar(valor);
    if (_memoSlide.size < 4096) _memoSlide.set(chave, resultado);
    return resultado;
  }
  function imagemHttpsHostRecusado(valor) {
    if (typeof valor !== "string") return false;
    const v = valor.trim();
    if (!/^https:\/\//i.test(v)) return false;
    const hostCru = hostCruDaUrl(v);
    return Boolean(hostCru) && !hostCru.startsWith("[") &&
      !hostEditorValido(hostCru);
  }
  const slides = [];
  let cortou = false;
  const examinar = Math.min(raw.length, SLIDES_EXAMINAR_MAX);
  for (let indice = 0; indice < examinar; indice++) {
    const s = raw[indice];
    if (!s || typeof s !== "object") continue;
    const titulo = (typeof s.titulo === "string" && s.titulo)
      ? cfgText(s.titulo, 120) : "";
    const texto = (typeof s.texto === "string" && s.texto)
      ? cfgText(s.texto, 240) : "";
    const imagemBruta = s.imagem;
    const linkBruto = s.link;
    let imagem = "";
    let link = "";
    let imagemValidada = false;
    let linkValidado = false;
 // Legenda efetiva: texto do dono vence; sem
 // texto, SÓ slide tel: pode usar o slideLigue que o
 // dono preencheu (padrão vazio = sem legenda, nunca
 // "Ligue:" automático). https/sem link: nada.
    let textoEfetivo = texto;
    if (!titulo && !texto) {
 // Barato primeiro: sem imagem bruta e sem chance de
 // legenda tel:, nada aqui aparece — nem valida URL.
      const temImagemBruta = typeof imagemBruta === "string"
        ? imagemBruta.trim() !== ""
        : Boolean(String(imagemBruta || "").trim());
      const podeLigue = Boolean(slideLigueModelo) &&
        typeof linkBruto === "string" &&
        linkBruto.trim().startsWith("tel:");
      if (!temImagemBruta && !podeLigue) continue;
      if (temImagemBruta) {
 // Imagem https com host já recusado pelo validador
 // de host: validHttpsUrl recusaria igual, sem pagar
 // a validação inteira por slide plantado distinto.
        const chaveMemo = typeof imagemBruta === "string"
          ? "imagem\n" + imagemBruta : null;
        if (chaveMemo && _memoSlide.has(chaveMemo)) {
          imagem = _memoSlide.get(chaveMemo);
          imagemValidada = true;
        } else if (imagemHttpsHostRecusado(imagemBruta)) {
          imagem = "";
          imagemValidada = true;
          if (chaveMemo && _memoSlide.size < 4096) {
            _memoSlide.set(chaveMemo, "");
          }
        } else {
          imagem = validacaoMemoizada("imagem", imagemBruta,
            validImage);
          imagemValidada = true;
        }
      }
      if (!imagem) {
        if (!podeLigue) continue;
        link = validacaoMemoizada("link", linkBruto,
          validSlideLink);
        linkValidado = true;
        if (!link.startsWith("tel:")) continue;
        slideLigueDados.numero = formatarTelefoneBr(link);
        textoEfetivo = aplicarVars(slideLigueModelo,
          slideLigueDados);
 // Modelo só "{slogan}" com slogan vazio vira "" e
 // o slide não aparece (editor simula igual e barra
 // como vazio, nomeando).
        if (!textoEfetivo) continue;
      }
    }
    if (!imagemValidada) {
      imagem = validacaoMemoizada("imagem", imagemBruta,
        validImage);
    }
    if (!linkValidado) {
      link = (typeof linkBruto === "string" && linkBruto.trim())
        ? validacaoMemoizada("link", linkBruto, validSlideLink)
        : "";
    }
    if (!textoEfetivo && slideLigueModelo &&
        link.startsWith("tel:")) {
      slideLigueDados.numero = formatarTelefoneBr(link);
      textoEfetivo = aplicarVars(slideLigueModelo,
        slideLigueDados);
    }
    if (!imagem && !titulo && !textoEfetivo) continue;
    if (slides.length >= 30) { cortou = true; break; }
    slides.push({
      imagem,
      alt: cfgText(s.alt, 120),
      titulo,
      texto,
      textoEfetivo,
      imagemInvalida: Boolean(String(imagemBruta || "").trim()) && !imagem,
      link,
      segundos: Math.min(30, Math.max(3, Number(s.segundos) || 6))
    });
  }
  if (raw.length > SLIDES_EXAMINAR_MAX) {
    console.warn("Slides: a lista tem " + raw.length +
      " slides; só os " + SLIDES_EXAMINAR_MAX +
      " primeiros foram examinados e o resto foi " +
      "ignorado (mesmo que haja slide válido depois " +
      "do teto). O editor limita a 30 slides.");
  }
  if (cortou) {
    console.warn("Slides: só os 30 primeiros slides " +
      "válidos são usados.");
  }

  if (!slides.length) return;
  box.hidden = false;

  let index = 0;
  let timer = null;
  let userPaused = false;
  let hoverPaused = false;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  slides.forEach((slide, i) => {
    const el = document.createElement(slide.link ? "a" : "div");
    el.className = "slide";
    if (slide.link) {
      el.href = slide.link;
      const ligacao = slide.link.startsWith("tel:");
      if (!ligacao) el.target = "_blank";
      el.rel = "noopener noreferrer";
      const rotulo = slide.alt || slide.titulo || "Comercial";
      el.setAttribute("aria-label", (rotulo +
        (slide.texto ? ". " + slide.texto : "") +
        (ligacao ? ". " + formatarTelefoneBr(slide.link) : "")) +
        (ligacao ? " (fazer ligação)" : " (abre em nova aba)"));
    }
    if (slide.imagem) {
      const img = document.createElement("img");
      img.src = encodeURI(slide.imagem).replace(/#/g, "%23")
        .replace(/\?/g, "%3F");
      img.alt = slide.alt || slide.titulo || "Comercial da rádio";
      img.loading = i === 0 ? "eager" : "lazy";
      img.referrerPolicy = "no-referrer"; // slide https externo não recebe a página
      el.appendChild(img);
 // Uma legenda só: título/texto e, se a imagem quebrar, o
 // aviso entra NA MESMA legenda (nunca duas empilhadas).
      let cap = null;
 // Só título/texto do dono (textoEfetivo já resolve o
 // slideLigue opt-in); sem os dois, sem legenda.
      const textoCap = slide.textoEfetivo;
      if (slide.titulo || textoCap) {
        cap = document.createElement("div");
        cap.className = "slide-caption";
        if (slide.titulo) {
          const strong = document.createElement("strong");
          strong.textContent = slide.titulo;
          cap.appendChild(strong);
        }
        if (textoCap) {
          const span = document.createElement("span");
          span.textContent = textoCap;
          cap.appendChild(span);
        }
        el.appendChild(cap);
      }
      img.addEventListener("load", () => ajustarAlturaSlide());
      img.addEventListener("error", () => {
        img.remove();
        el.classList.add("slide-quebrado");
        if (cap) {
          const warn = document.createElement("span");
          warn.className = "slide-caption-erro";
          warn.textContent = textoTela("slideImagemQuebradaCurta");
          cap.appendChild(warn);
        } else {
          const warn = document.createElement("div");
          warn.className = "slide-text-only";
          const strong = document.createElement("strong");
          strong.textContent = textoTela("slideImagemQuebradaTitulo");
          const span = document.createElement("span");
          span.textContent = textoTela("slideImagemQuebradaTexto", { imagem: slide.imagem });
          warn.appendChild(strong);
          warn.appendChild(span);
          el.appendChild(warn);
        }
        ajustarAlturaSlide();
      });
    } else {
      const textBox = document.createElement("div");
      textBox.className = "slide-text-only";
      if (slide.titulo) {
        const strong = document.createElement("strong");
        strong.textContent = slide.titulo;
        textBox.appendChild(strong);
      }
      if (slide.textoEfetivo) {
        const span = document.createElement("span");
        span.textContent = slide.textoEfetivo;
        textBox.appendChild(span);
      }
      if (slide.imagemInvalida) {
        const span = document.createElement("span");
        span.textContent = textoTela("slideImagemQuebradaCurta");
        textBox.appendChild(span);
      }
      el.appendChild(textBox);
    }
    track.appendChild(el);

    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", "Ir para o slide " + (i + 1));
    dot.addEventListener("click", () => goTo(i, true));
    dotsBox.appendChild(dot);
  });

  const dots = Array.from(dotsBox.children);
  const slideEls = Array.from(track.children);

  function ajustarAlturaSlide() {
 // Caixa de altura FIXA no CSS: texto e foto têm a
 // mesma altura total e o play não pula entre slides. O
 // dataset só ajusta a fonte da legenda longa.
 // (: caixa fixa também aqui — o widget Caster não
 // pula entre slides.)
    const slide = slides[index] || {};
    const tamanho = (slide.titulo || "").length +
      (slide.textoEfetivo || "").length;
    document.body.dataset.legenda =
      tamanho > 190 ? "grande" : (tamanho > 80 ? "media" : "curta");
  }
  window.addEventListener("resize", ajustarAlturaSlide);
  function render() {
    ajustarAlturaSlide();
    track.style.transform = "translateX(-" + index * 100 + "%)";
    dots.forEach((dot, i) => {
      dot.classList.toggle("active", i === index);
      if (i === index) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    slideEls.forEach((el, i) => {
      const active = i === index;
      el.setAttribute("aria-hidden", active ? "false" : "true");
      if (el.tagName === "A") el.tabIndex = active ? 0 : -1;
    });
  }

  function schedule() {
    if (timer) clearTimeout(timer);
    timer = null;
    if (slides.length < 2 || userPaused || hoverPaused || reducedMotion || document.hidden) return;
    timer = setTimeout(() => goTo(index + 1, false), slides[index].segundos * 1000);
  }

  function goTo(next, manual) {
    index = ((next % slides.length) + slides.length) % slides.length;
    render();
    schedule();
  }

  $("slidePrev").addEventListener("click", () => goTo(index - 1, true));
  $("slideNext").addEventListener("click", () => goTo(index + 1, true));

  pauseBtn.addEventListener("click", () => {
    userPaused = !userPaused;
    pauseBtn.textContent = textoTela(userPaused ? "retomarSlides" : "pausarSlides");
    pauseBtn.setAttribute("aria-label", userPaused ? "Retomar os slides" : "Pausar os slides");
    schedule();
  });

  ["mouseenter", "focusin", "touchstart"].forEach((eventName) =>
    viewport.addEventListener(eventName, () => { hoverPaused = true; schedule(); }, { passive: true })
  );
  viewport.addEventListener("mouseleave", () => { hoverPaused = false; schedule(); });
  viewport.addEventListener("focusout", (event) => {
    if (event.relatedTarget && viewport.contains(event.relatedTarget)) return;
    hoverPaused = false; schedule();
  });
  viewport.addEventListener("touchend", () => { hoverPaused = false; schedule(); }, { passive: true });

  let touchX = null;
  let suppressClickUntil = 0;
  viewport.addEventListener("touchstart", (event) => {
    touchX = event.changedTouches[0].clientX;
  }, { passive: true });
  viewport.addEventListener("touchend", (event) => {
    if (touchX === null) return;
    const dx = event.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 45) {
 // Arrastar para passar o slide não pode abrir o link do anunciante.
      suppressClickUntil = Date.now() + 600;
      goTo(index + (dx < 0 ? 1 : -1), true);
    }
  }, { passive: true });
  viewport.addEventListener("click", (event) => {
    if (Date.now() < suppressClickUntil) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  document.addEventListener("visibilitychange", schedule);

  if (slides.length < 2) {
    $("slidePrev").hidden = true;
    $("slideNext").hidden = true;
    pauseBtn.hidden = true;
    dotsBox.hidden = true;
  }
  render();
  schedule();
})();

// ---------- Programa no ar ----------
(function programacao() {
  const DIAS = { Sun: "domingo", Mon: "segunda", Tue: "terca", Wed: "quarta",
                 Thu: "quinta", Fri: "sexta", Sat: "sabado" };
  const grade = {}; // dia -> { lidaEm, programas }

  function agoraNaRadio() { // horário da rádio (America/Recife), onde quer que o ouvinte esteja
    const p = {};
    new Intl.DateTimeFormat("en-US", { timeZone: "America/Recife",
      weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date()).forEach((x) => { p[x.type] = x.value; });
    return { dia: DIAS[p.weekday], minuto: Number(p.hour) * 60 + Number(p.minute) };
  }

 // Linha válida: HH:MM-HH:MM | nome | locutor. Horário fora
 // de 00:00-23:59 (fim pode ser 24:00 ou 00:00 = meia-noite),
 // fim menor/igual ao início e linha sem nome são IGNORADAS
 // no app; o editor barra ao aplicar nomeando arquivo/linha.
 // Programa que passa da meia-noite: dividir entre os dias.
  function lerGrade(texto) {
    const linha = /^\s*(\d{1,2})[:h](\d{2})\s*(?:-|–|às|as|a)\s*(\d{1,2})[:h](\d{2})\s*\|([^|]+)(?:\|(.*))?$/;
    const programas = [];
    texto.split(/\r?\n/).forEach((l) => {
      const m = l.match(linha);
      if (!m) return;
      const hi = Number(m[1]), mi = Number(m[2]);
      const hf = Number(m[3]), mf = Number(m[4]);
      const nome = cfgText(m[5], 80);
      if (!nome || hi > 23 || mi > 59 || mf > 59 || hf > 24 ||
          (hf === 24 && mf !== 0)) return;
      const inicio = hi * 60 + mi;
      let fim = hf * 60 + mf;
      if (fim === 0) fim = 24 * 60; // 22:00-00:00 termina à meia-noite
      if (fim <= inicio) return; // invertido/duração zero: fora
      programas.push({ inicio, fim, nome,
        locutor: cfgText(m[6] || "", 80),
        horario: m[1].padStart(2, "0") + ":" + m[2] + " às " +
          m[3].padStart(2, "0") + ":" + m[4] });
    });
    return programas;
  }
 // Programa atual quando há sobreposição: o que começou por
 // último; empate de início, o primeiro da lista. Faixa e
 // grade usam ESTA escolha — só um ganha "No ar agora".
  function programaAtual(programas, minuto) {
    let atual = null;
    programas.forEach((p) => {
      if (minuto >= p.inicio && minuto < p.fim &&
          (!atual || p.inicio > atual.inicio)) atual = p;
    });
    return atual;
  }

 // null = não carregou (erro); [] = carregou e o dia está
 // sem grade cadastrada. Prazo de 4s cobre fetch E corpo:
 // o timer só desliga depois do arrayBuffer (corpo
 // pendurado sem service worker também aborta).
  async function carregarGrade(dia) {
    const salva = grade[dia];
    if (salva && Date.now() - salva.lidaEm < 5 * 60000) return salva.programas;
    try {
      const ctrl = typeof AbortController === "function"
        ? new AbortController() : null;
      const prazo = ctrl
        ? setTimeout(() => ctrl.abort(), 4000) : null;
      let bytes;
      try {
        const r = await fetch("programacao/" + dia + ".txt",
          { cache: "no-cache",
            signal: ctrl ? ctrl.signal : undefined });
        if (!r.ok) throw new Error(String(r.status));
        bytes = await r.arrayBuffer();
      } finally { if (prazo) clearTimeout(prazo); }
      let texto;
      try { texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
      catch (_) { texto = new TextDecoder("windows-1252").decode(bytes); }
      grade[dia] = { lidaEm: Date.now(), programas: lerGrade(texto) };
    } catch (_) {
      return salva ? salva.programas : null;
    }
    return grade[dia].programas;
  }

  const faixa = document.createElement("button");
  faixa.type = "button";
  faixa.className = "no-ar-faixa";
  faixa.hidden = true;
  const faixaInfo = document.createElement("span");
  const faixaNome = document.createElement("strong");
  faixa.append(faixaInfo, faixaNome);
  const caixaSlides = $("slidesBox");
  caixaSlides.parentNode.insertBefore(faixa, caixaSlides);

  let seqFaixa = 0;
  async function atualizarNoAr() {
    const seq = ++seqFaixa; // resposta velha não sobrescreve a nova
    const { dia, minuto } = agoraNaRadio();
    const programas = await carregarGrade(dia);
    if (seq !== seqFaixa) return;
    const lista = programas || [];
    const atual = programaAtual(lista, minuto);
    let p = atual;
    let rotulo = "noArAgora";
    if (!p) {
      p = lista.filter((x) => x.inicio > minuto)
        .sort((x, y) => x.inicio - y.inicio)[0];
      rotulo = "aSeguir";
    }
    if (!p) {
 // Acabou a grade de hoje (ou dia sem grade): anuncia o
 // primeiro programa do próximo dia que tiver grade.
      const ordem = Object.values(DIAS);
      for (let k = 1; k <= 7 && !p; k++) {
        const proxDia = ordem[(ordem.indexOf(dia) + k) % 7];
        const doDia = await carregarGrade(proxDia);
        if (seq !== seqFaixa) return;
        if (doDia && doDia.length) {
          p = doDia.slice().sort((x, y) => x.inicio - y.inicio)[0];
          rotulo = k === 1 ? "aSeguirAmanha" : "aSeguir";
        }
      }
    }
    faixa.hidden = !p;
    if (!p) return;
    let info = textoTela(rotulo) + " • " + p.horario;
    if (p.locutor && !/^autom[aá]tico$/i.test(p.locutor)) info += " • " + p.locutor;
    faixaInfo.textContent = info;
    faixaNome.textContent = p.nome;
    faixa.setAttribute("aria-label",
      info + ". " + p.nome + ". Abrir a programação.");
  }

 // ---------- Grade completa (botão "Programação") ----------
  (function menuProgramacao() {
    const abrir = $("programacaoBtn");
    const dlg = document.createElement("dialog");
    if (!abrir) return;
    if (typeof dlg.showModal !== "function") {
 // Sem <dialog>: o botão continua vivo e resume a
 // grade de hoje no status (nunca botão morto).
      abrir.addEventListener("click", async () => {
        const programas = await carregarGrade(agoraNaRadio().dia);
        if (!programas || !programas.length) {
          setStatus(textoTela(programas
            ? "programacaoSemGrade" : "programacaoErro"));
          return;
        }
        setStatus(programas.slice()
          .sort((x, y) => x.inicio - y.inicio)
          .map((pr) => pr.horario + " " + pr.nome)
          .join(" • ").slice(0, 300));
      });
      return;
    }
    const criar = (tag, classe, texto) => {
      const el = document.createElement(tag);
      el.className = classe;
      if (texto) el.textContent = texto;
      return el;
    };
    const titulo = textoTela("botaoProgramacao");
    dlg.className = "participe grade";
    dlg.setAttribute("aria-label", titulo);
    dlg.appendChild(criar("h2", "", titulo));
    const abas = criar("div", "grade-dias");
    const lista = criar("div", "grade-lista");
    const chaves = Object.values(DIAS);
    const nomes = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    let escolhido = "";
    async function mostrar(dia) {
      escolhido = dia;
      Array.from(abas.children).forEach((b, i) =>
        b.setAttribute("aria-pressed", String(chaves[i] === dia)));
      const programas = await carregarGrade(dia);
      if (escolhido !== dia) return; // outro dia foi tocado enquanto carregava
      lista.replaceChildren();
      if (!programas || !programas.length) {
        lista.appendChild(criar("p", "", textoTela(programas
          ? "programacaoSemGrade" : "programacaoErro")));
        return;
      }
      const agora = agoraNaRadio();
      const atualGrade = dia === agora.dia
        ? programaAtual(programas, agora.minuto) : null;
      programas.slice().sort((x, y) => x.inicio - y.inicio).forEach((p) => {
        const noAr = p === atualGrade;
        const item = criar("div", "grade-item" + (noAr ? " no-ar" : ""));
        item.appendChild(criar("span", "", p.horario + (noAr ? " • " + textoTela("noArAgora") : "")));
        item.appendChild(criar("strong", "", p.nome));
        if (p.locutor && !/^autom[aá]tico$/i.test(p.locutor)) item.appendChild(criar("span", "", p.locutor));
        lista.appendChild(item);
      });
      const atual = lista.querySelector(".no-ar");
      if (atual) atual.scrollIntoView({ block: "center" });
    }
    chaves.forEach((dia, i) => {
      const b = criar("button", "", nomes[i]);
      b.type = "button";
      b.addEventListener("click", () => mostrar(dia));
      abas.appendChild(b);
    });
    dlg.appendChild(abas);
    dlg.appendChild(lista);
    const fechar = criar("button", "btn", textoTela("participeFechar"));
    fechar.type = "button";
    fechar.addEventListener("click", () => dlg.close());
    dlg.appendChild(fechar);
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    const abrirGrade = () => { dlg.showModal(); mostrar(agoraNaRadio().dia); };
    abrir.addEventListener("click", abrirGrade);
    faixa.addEventListener("click", abrirGrade);
    document.body.appendChild(dlg);
  })();

  atualizarNoAr();
  setInterval(atualizarNoAr, 20000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) atualizarNoAr();
  });
})();

// ---------- Service worker ----------
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch((erro) => {
      console.warn("Service worker não registrou (offline/instalação podem falhar):", erro);
    });
  });
}
