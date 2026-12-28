"use strict";
// Correção pós-reauditoria v2.47/v1.38: underscore em
// rótulo IDN literal editor = app — o navegador codifica
// "münchen_test" como xn--mnchen_test-thb (underscore no
// segmento básico do punycode) e o editor aceita, mas o
// decodificador do app recusava "_" na entrada, tratava o
// rótulo como invisível e derrubava o host. Agora "_" vale
// no segmento básico (antes do último hífen); no trecho
// codificado continua inválido, e xn-- literal com "_"
// continua recusado nos dois (gate do resto em
// hostNormalizadoEditor / _host_normalizado).
// Correção pós-reauditoria v2.45/v1.36: host punycode
// round-trip ß/ς igual no app e no editor — são desvios
// NÃO-transicionais do UTS46: o navegador preserva ß/ς
// (xn--zca/xn--3xa) em vez de dobrar p/ ss/σ, então o app
// não dobra mais na renormalização (recusava o punycode
// legítimo que o editor aceitava) e o editor confere o
// round-trip do xn-- igual ao app (fullwidth/maiúscula
// acentuada dentro do punycode recusa nos dois).
// Correção pós-reauditoria v2.44/v1.35: host com regra
// bidi IDNA (RFC 5893) igual no app e no editor — no app
// quem impõe é o parser de URL do navegador (rótulo com
// R/AL/AN, hebraico/árabe/dígito arábico-índico, só vale
// como rótulo RTL inteiro); o editor espelha a regra
// (_rotulo_bidi_ok), pois aceitava 261 caracteres BMP
// desses blocos em rótulo latino que o navegador recusa,
// e recusava marcas/caracteres novos que ele aceita.
// Correção pós-reauditoria v2.43/v1.34: host não-global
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
// percent-codificado) é recusado, em stream/música/redes/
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
function hostPunycodeTemInvisivel(host) {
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
function hostEditorValido(hostCru) {
  const host = hostNormalizadoEditor(hostCru);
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
function isPrivateHost(hostname) {
  // URL.hostname mantém os colchetes do IPv6 ("[::1]"): tirar.
  // Ignorados que tenham sobrevivido ao parser somem ANTES da
  // conferência, para o disfarce cair na regra do host real.
  const cru = String(hostname || "").toLowerCase()
    .replace(/^\[|\]$/g, "");
  // Rótulo vazio (ponto inicial ou "..", venha de separador
  // Unicode ou %2E já normalizados pelo parser) recusa igual
  // ao editor; ponto final único continua legítimo.
  if (!cru.includes(":") && (cru.startsWith(".") ||
      cru.includes(".."))) return true;
  const host = cru
    .replace(new RegExp(IGNORADOS_UTS46.source, "gu"), "")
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
    // :: e ::1 caem aqui pelo 0.0.0.x embutido), NAT64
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
// Link de slide: https:// ou tel: (só dígitos, "+" opcional).
function validSlideLink(value) {
  const v = typeof value === "string" ? value.trim() : "";
  if (/^tel:\+?\d{8,15}$/.test(v)) return v;
  return validHttpsUrl(v);
}
// Teto por campo: nome/slogan 120, título de slide 120, texto de
// slide 240 de verdade, URL do stream 2048 (link longo não corta).
function cfgText(value, max) {
  const teto = (typeof max === "number" && max > 0) ? max : 120;
  if (typeof value !== "string") return "";
  // Controle e bidi (U+202A-E, U+2066-9) plantados somem: nome ou
  // slide não pode inverter/esconder texto na tela do ouvinte.
  const limpo = value.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
    .trim();
  // Corte por code points: emoji no limite não vira surrogate partido.
  return Array.from(limpo).slice(0, teto).join("");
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
// {nome}, {slogan}, {minutos}, {segundos}, {link} e {imagem}
// são trocados na hora de mostrar.
const TEXTOS_PADRAO = {
  botaoProgramacao: "Programação",
  aSeguir: "A seguir",
  programacaoVazia: "Sem programas cadastrados para este dia.",
  programacaoErro: "Não foi possível carregar. Abra o app pelo endereço publicado na internet e confira a internet.",
  noArAgora: "No ar agora",
  participeBotao: "Participe",
  participeTitulo: "Participe",
  participeFechar: "Fechar",
  participeAviso: "Cada opção abre o WhatsApp com a mensagem pronta.",
  partOracao: "Pedido de oração",
  partOracaoSub: "Queremos orar por você",
  partOracaoMsg: "Olá, {nome}! Quero fazer um pedido de oração:",
  partTestemunho: "Meu testemunho",
  partTestemunhoSub: "Conte o que Deus fez",
  partTestemunhoMsg: "Olá, {nome}! Quero contar meu testemunho:",
  partAudio: "Mandar um áudio",
  partAudioSub: "Grave no WhatsApp",
  partAudioMsg: "Olá, {nome}! Vou mandar um áudio para a rádio.",
  partMusica: "Pedir música",
  partMusicaSub: "Escolha seu louvor",
  partVoto: "Votar no louvor",
  partVotoSub: "O destaque da semana",
  partVotoMsg: "Olá, {nome}! Meu voto para o louvor da semana é:",
  tocandoAgora: "Tocando agora",
  statusParado: "Toque em ▶ para ouvir",
  statusTocando: "Você está ouvindo {nome} ao vivo.",
  statusConectando: "Conectando à rádio…",
  statusReconectando: "Reconectando…",
  statusCarregando: "Carregando o áudio…",
  statusPausado: "Pausado. Toque em ▶ para ouvir de novo.",
  statusErroConexao: "Não consegui conectar ao stream. Confira se a rádio está no ar e toque para tentar de novo.",
  statusDesligado: "Desligado pelo temporizador. Toque em ▶ para ouvir de novo.",
  statusVaiDesligar: "A rádio vai desligar sozinha em {minutos} minutos.",
  statusInstalado: "Aplicativo instalado. Bom som!",
  botaoInstalar: "📲 Instalar o app",
  botaoInstalado: "✅ Aplicativo instalado",
  botaoCompartilhar: "💬 Compartilhar no WhatsApp",
  botaoCopiar: "Copiar link",
  botaoPedirMusica: "Pedir música no WhatsApp",
  pausarSlides: "Pausar slides",
  retomarSlides: "Retomar slides",
  desligarNao: "Desligar: não",
  desligar15: "Desligar: 15 min",
  desligar30: "Desligar: 30 min",
  desligar60: "Desligar: 1 hora",
  instalarArquivo: "Para instalar, primeiro publique a página no GitHub Pages e abra o endereço https:// no celular. Abrindo o arquivo solto, o navegador não instala.",
  instalarIos: "No iPhone/iPad: toque em Compartilhar no navegador e depois em “Adicionar à Tela de Início”.",
  instalarAndroid: "No Android: abra o menu ⋮ do Chrome e toque em “Instalar app” ou “Adicionar à tela inicial”. Se a opção não aparecer, feche e abra o link de novo depois de alguns segundos.",
  instalarComputador: "No computador: clique no ícone de instalar na barra de endereço do Chrome/Edge, ou abra o menu do navegador e procure “Instalar aplicativo”.",
  jaInstalado: "O aplicativo já está instalado neste aparelho.",
  linkCopiado: "Link copiado. É só colar onde quiser compartilhar.",
  compartilharTexto: "Ouça {nome} ao vivo: {slogan}",
  erroStreamSemLink: "Falta configurar o link do stream no arquivo config.js.",
  erroStreamInvalido: "O link do stream no config.js não é um endereço válido.",
  erroStreamSenha: "O link do stream não pode conter senha. Cole só o endereço de escuta.",
  erroStreamProtocolo: "O link do stream precisa começar com https://.",
  erroStreamHttp: "O stream está em http:// e o navegador bloqueia. É preciso um link https://.",
  erroStreamLocal: "O link do stream aponta para a rede local e não toca para o ouvinte. É preciso o endereço público https:// da rádio.",
  statusSinalInstavel: "Sinal instável, aguardando o áudio…",
  statusTransmissaoEncerrou: "A transmissão encerrou a conexão.",
  statusNaoConectou: "Não consegui conectar.",
  statusAudioTravou: "O áudio travou. Reconectando…",
  statusSinalTravou: "O sinal travou. Reconectando…",
  statusNovaTentativa: "Nova tentativa em {segundos}s…",
  copiarReserva: "Copie o endereço da barra do navegador: {link}",
  copiarSemLink: "Publique a página no GitHub Pages para ter um link para compartilhar.",
  pedirMusicaTexto: "Olá, {nome}! Quero pedir uma música:",
  slideImagemQuebradaTitulo: "Imagem do comercial não carregou",
  slideImagemQuebradaTexto: "Confira o nome do arquivo no config.js: {imagem}",
  slideImagemQuebradaCurta: "Imagem do comercial não carregou: confira o nome no config.js.",
  toqueParaOuvir: "▶ Toque para ouvir"
};
const TEXTOS_MAX = 300;
function textoTela(chave, vars) {
  const bruto = cfg.textos && cfg.textos[chave];
  let valor = (typeof bruto === "string" && bruto.trim() &&
    bruto.length <= TEXTOS_MAX && !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(bruto))
    ? bruto.trim() : TEXTOS_PADRAO[chave];
  const dados = Object.assign({
    nome: cfgText(cfg.nome) || "a rádio",
    slogan: cfgText(cfg.slogan).slice(0, 120)
  }, vars || {});
  Object.keys(dados).forEach((k) => {
    valor = valor.split("{" + k + "}").join(String(dados[k]));
  });
  return valor;
}
const TAMANHOS = {
  hora: ["--fs-hora", 30, 18, 44, "px"],
  dataTemp: ["--fs-data-temp", 14, 10, 20, "px"],
  tituloSlide: ["--fs-titulo-slide", 20, 12, 34, "px"],
  textoSlide: ["--fs-texto-slide", 15, 10, 24, "px"],
  musica: ["--fs-musica", 16, 11, 26, "px"],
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

const audio = $("audio");
const playBtn = $("playBtn");
const playIcon = $("playIcon");
const pauseIcon = $("pauseIcon");
const spinner = $("spinner");
const statusEl = $("status");
const volume = $("volume");
const volumeRow = $("volumeRow");
const muteBtn = $("muteBtn");
const soundIcon = $("soundIcon");
const muteIcon = $("muteIcon");
const sleepTimer = $("sleepTimer");
const installBtn = $("installBtn");
const installHelp = $("installHelp");
const shareBtn = $("shareBtn");
const copyBtn = $("copyBtn");
const whatsBtn = $("whatsBtn");
const nowTitle = $("nowTitle");
const autoplayOverlay = $("autoplayOverlay");
const autoplayMainBtn = $("autoplayMainBtn");
const autoplayCloseBtn = $("autoplayCloseBtn");

// Textos visíveis vindos do editor/config (com padrão seguro).
(function applyTextos() {
  const porId = {
    nowLabel: "tocandoAgora", installBtn: "botaoInstalar",
    shareBtn: "botaoCompartilhar", copyBtn: "botaoCopiar",
    whatsBtn: "botaoPedirMusica", slidesPause: "pausarSlides",
    autoplayOverlayText: "toqueParaOuvir",
    status: "statusParado"
  };
  Object.keys(porId).forEach((id) => {
    const el = $(id);
    if (el) el.textContent = textoTela(porId[id]);
  });
  const opcoes = { "0": "desligarNao", "15": "desligar15",
                   "30": "desligar30", "60": "desligar60" };
  Array.from(sleepTimer.options).forEach((op) => {
    if (opcoes[op.value]) op.textContent = textoTela(opcoes[op.value]);
  });
  $("nowPlaying").setAttribute("aria-label", textoTela("tocandoAgora"));
})();

let wantPlaying = false;
let intentionalStop = false;
let retryCount = 0;
let retryTimer = null;
let retryPending = false;
let watchdogTimer = null;
let sleepTimeout = null;
let deferredInstall = null;
let lastVolume = 1;
let attemptId = 0;
let hasPlayedThisAttempt = false;
let uiState = "idle";
let totalRetries = 0;
let progressTimer = null;
let lastProgressTime = 0;
let lastProgressAt = 0;

const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone =
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

function setText(id, value) {
  const el = $(id);
  if (el && value) el.textContent = value;
}

if (cfgText(cfg.nome)) document.title = cfgText(cfg.nome).slice(0, 60) + " — Ouça ao vivo";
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

function streamUrlCrua() {
  // Sem cfgText: ele apaga tab/bidi/FEFF e o stream aceitaria
  // host com invisível que editor e demais campos recusam.
  return typeof cfg.streamUrl === "string"
    ? cfg.streamUrl.trim().slice(0, 2048) : "";
}
function streamProblem() {
  if (typeof cfg.streamUrl === "string" &&
      cfg.streamUrl.trim().length > 2048) {
    return textoTela("erroStreamInvalido");
  }
  const url = streamUrlCrua();
  if (!url || url.includes("COLE_AQUI")) {
    return textoTela("erroStreamSemLink");
  }
  if (/[\u0000-\u0020\u007f"'<>`\\]/.test(url)) {
    return textoTela("erroStreamInvalido");
  }
  let parsed;
  try {
    parsed = new URL(url);
  } catch (_) {
    return textoTela("erroStreamInvalido");
  }
  if (parsed.username || parsed.password) {
    return textoTela("erroStreamSenha");
  }
  if (!hostDaUrlValidoEditor(url) || parsed.port === "0" ||
      isPrivateHost(parsed.hostname)) {
    return textoTela("erroStreamLocal");
  }
  if (parsed.protocol === "http:") {
    // Em qualquer página (https, http ou file:): a CSP só deixa
    // mídia https:, então http nunca tocaria — recusa clara já,
    // sem cair no retry genérico.
    return textoTela("erroStreamHttp");
  }
  if (parsed.protocol !== "https:") {
    return textoTela("erroStreamProtocolo");
  }
  return "";
}

function setStatus(text, isError) {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", Boolean(isError));
}

// Ícones SVG não obedecem à propriedade .hidden (só HTMLElement):
// é preciso mexer no atributo, senão play não vira pausa na tela.
function setHidden(el, hide) {
  if (hide) el.setAttribute("hidden", "");
  else el.removeAttribute("hidden");
}

function setUi(state) {
  uiState = state;
  // state: idle | loading | playing | error
  setHidden(playIcon, state === "playing" || state === "loading");
  setHidden(pauseIcon, state !== "playing");
  setHidden(spinner, state !== "loading");
  playBtn.setAttribute("aria-label", state === "playing" ? "Pausar a rádio" : "Ouvir a rádio");
}

function clearRetry() {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  retryPending = false;
}

function clearWatchdog() {
  if (watchdogTimer) clearTimeout(watchdogTimer);
  watchdogTimer = null;
}

// Vigia de progresso: som que trava em silêncio sem disparar evento
// (currentTime parado) também reconecta, sem ficar "ouvindo" mudo.
function startProgressWatch() {
  stopProgressWatch();
  lastProgressTime = audio.currentTime || 0;
  lastProgressAt = Date.now();
  progressTimer = setInterval(() => {
    if (!wantPlaying || uiState !== "playing") return;
    const t = audio.currentTime || 0;
    if (t !== lastProgressTime) {
      lastProgressTime = t;
      lastProgressAt = Date.now();
    } else if (Date.now() - lastProgressAt > 15000) {
      stopProgressWatch();
      scheduleRetry(textoTela("statusAudioTravou"));
    }
  }, 5000);
}
function stopProgressWatch() {
  if (progressTimer) clearInterval(progressTimer);
  progressTimer = null;
}

let watchdogDeadline = 0;
function armWatchdog(ms, reinicia) {
  // Teto ABSOLUTO: waiting/stalled repetidos não empurram o prazo
  // para sempre. Só tentativa nova/progresso real reinicia.
  const agora = Date.now();
  if (reinicia || !watchdogDeadline || watchdogDeadline <= agora) {
    watchdogDeadline = agora + ms;
  }
  clearWatchdog();
  watchdogTimer = setTimeout(() => {
    watchdogDeadline = 0;
    if (wantPlaying) scheduleRetry(textoTela("statusSinalTravou"));
  }, Math.max(0, watchdogDeadline - agora));
}

let autoplayBlocked = false;
let autoplayDismissed = false;
// Aviso grande NÃO bloqueante (pílula no rodapé): o contêiner tem
// pointer-events:none e só os botões recebem toque, então
// compartilhar/instalar/controles/redes/slides seguem clicáveis
// com o aviso visível. O corpo reserva espaço no rodapé para a
// pílula não cobrir os botões da tela.
function showAutoplayOverlay() {
  if (!autoplayOverlay || autoplayDismissed) return;
  autoplayOverlay.hidden = false;
  document.body.classList.add("autoplay-aviso");
}
function hideAutoplayOverlay() {
  if (autoplayOverlay) autoplayOverlay.hidden = true;
  document.body.classList.remove("autoplay-aviso");
}
// Fechar (× ou Esc) ENCERRA a tentativa de autoplay: não inicia
// agora nem depois por foco/visibilidade/toque neutro. Só o play
// manual (ou o botão grande antes de fechar) inicia.
function dismissAutoplayOverlay() {
  autoplayDismissed = true;
  autoplayBlocked = false;
  hideAutoplayOverlay();
}
if (autoplayCloseBtn) autoplayCloseBtn.addEventListener("click", dismissAutoplayOverlay);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && autoplayOverlay && !autoplayOverlay.hidden) {
    dismissAutoplayOverlay();
  }
});
async function startPlayback(isRetry) {
  const problem = streamProblem();
  if (problem) {
    wantPlaying = false;
    setUi("error");
    setStatus(problem, true);
    return;
  }
  wantPlaying = true;
  intentionalStop = false;
  retryPending = false;
  hasPlayedThisAttempt = false;
  const myAttempt = ++attemptId;
  setUi("loading");
  setStatus(textoTela(isRetry ? "statusReconectando" : "statusConectando"));
  audio.src = streamUrlCrua();
  armWatchdog(20000, true);
  try {
    await audio.play();
  } catch (err) {
    if (myAttempt !== attemptId) return;
    // Autoplay bloqueado pelo navegador (sem toque): não finge,
    // não entra em loop de reconexão; o primeiro toque inicia.
    if (err && err.name === "NotAllowedError") {
      wantPlaying = false;
      autoplayBlocked = true;
      clearWatchdog();
      setUi("idle");
      setStatus(textoTela("statusParado"));
      showAutoplayOverlay(); // aviso grande: um toque e toca
      return;
    }
    // Rejeição de tentativa antiga não agenda por cima da nova.
    if (wantPlaying && !intentionalStop) scheduleRetry();
  }
}

function stopPlayback(message) {
  wantPlaying = false;
  intentionalStop = true;
  attemptId += 1;
  hasPlayedThisAttempt = false;
  retryCount = 0;
  totalRetries = 0;
  clearRetry();
  clearWatchdog();
  stopProgressWatch();
  if (sleepTimeout) { clearTimeout(sleepTimeout); sleepTimeout = null; sleepTimer.value = "0"; }
  hideAutoplayOverlay();
  clearNowPlaying();
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  setUi("idle");
  setStatus(message || textoTela("statusParado"));
  if ("mediaSession" in navigator) {
    try { navigator.mediaSession.playbackState = "paused"; } catch (_) {}
  }
}

// Exaustão (8 seguidas OU 24 no total deste play): para de
// verdade e limpa título, MediaSession, desligar sozinho e o
// elemento de áudio — nada fica "tocando" fantasma nem o
// temporizador sobrescreve o erro depois.
function exhaustRetries() {
  wantPlaying = false;
  intentionalStop = true;
  attemptId += 1;
  hasPlayedThisAttempt = false;
  clearRetry();
  clearWatchdog();
  stopProgressWatch();
  if (sleepTimeout) { clearTimeout(sleepTimeout); sleepTimeout = null; sleepTimer.value = "0"; }
  hideAutoplayOverlay();
  clearNowPlaying();
  try { audio.pause(); } catch (_) {}
  audio.removeAttribute("src");
  try { audio.load(); } catch (_) {}
  setUi("error");
  setStatus(textoTela("statusErroConexao"), true);
  if ("mediaSession" in navigator) {
    try { navigator.mediaSession.playbackState = "paused"; } catch (_) {}
  }
}

function scheduleRetry(reason) {
  if (!wantPlaying || intentionalStop || retryPending) return;
  clearWatchdog();
  // Dois tetos: 8 falhas seguidas (tocou entre elas, zera) E 24
  // reconexões no total por play real (não zera ao tocar: toca
  // 2 s e cai, repetindo, também para). Só play manual zera o total.
  if (retryCount >= 8 || totalRetries >= 24) {
    exhaustRetries();
    return;
  }
  retryCount += 1;
  totalRetries += 1;
  stopProgressWatch();
  try { audio.pause(); } catch (_) {}
  const wait = Math.min(2000 * retryCount, 15000);
  retryPending = true;
  setUi("loading");
  setStatus((reason || textoTela("statusNaoConectou")) + " " +
    textoTela("statusNovaTentativa", { segundos: Math.round(wait / 1000) }));
  retryTimer = setTimeout(() => startPlayback(true), wait);
}

let suppressPlayClickUntil = 0;
let playPressedAt = 0;
playBtn.addEventListener("pointerdown", () => { playPressedAt = Date.now(); });
playBtn.addEventListener("click", () => {
  if (playPressedAt && Date.now() - playPressedAt > 900 && wantPlaying) {
    playPressedAt = 0; return; // segurou o play: soltar não pausa
  }
  playPressedAt = 0;
  // Toque que destravou o autoplay já iniciou no pointerdown;
  // o click do mesmo toque não pode cancelar (pausar) em seguida.
  if (Date.now() < suppressPlayClickUntil) { suppressPlayClickUntil = 0; return; }
  if (wantPlaying) stopPlayback();
  else { retryCount = 0; totalRetries = 0; autoplayDismissed = false; startPlayback(false); }
});

audio.addEventListener("playing", () => {
  // Playing tardio após parar/esgotar (ou durante a espera de
  // reconexão) não recoloca a tela em "tocando": só vale com
  // intenção atual de tocar e áudio realmente não pausado.
  if (!wantPlaying || intentionalStop || retryPending) return;
  if (audio.paused) {
    // playing com paused=true (pausa externa/sistema na largada):
    // não é som tocando e não pode deixar "Conectando…" preso —
    // vira pausa honesta, toque de novo para ouvir.
    stopPlayback(textoTela("statusPausado"));
    return;
  }
  hasPlayedThisAttempt = true;
  retryCount = 0;
  clearRetry();
  clearWatchdog();
  watchdogDeadline = 0;
  autoplayBlocked = false;
  autoplayDismissed = false;
  hideAutoplayOverlay();
  setUi("playing");
  setStatus(textoTela("statusTocando"));
  startProgressWatch();
  setupMediaSession();
  nowNextAt = 0; // título atualiza já ao tocar, sem esperar recuo
  updateNowPlaying();
});
audio.addEventListener("waiting", () => {
  if (wantPlaying) {
    setUi("loading");
    setStatus(textoTela("statusCarregando"));
    armWatchdog(20000);
  }
});
audio.addEventListener("stalled", () => {
  if (wantPlaying) {
    setUi("loading"); // spinner também no stalled, não só waiting
    setStatus(textoTela("statusSinalInstavel"));
    armWatchdog(15000);
  }
});
audio.addEventListener("error", () => {
  if (wantPlaying && !intentionalStop) scheduleRetry();
});
audio.addEventListener("ended", () => {
  if (wantPlaying && !intentionalStop) scheduleRetry(textoTela("statusTransmissaoEncerrou"));
});
audio.addEventListener("pause", () => {
  // Pause externo (sistema/fone) após tocar é pausa, não queda:
  // não reconecta lutando com o ouvinte. Queda de verdade vem por
  // error/ended/stalled/vigia. Pause antes de tocar é ignorado.
  if (wantPlaying && !intentionalStop && !retryPending && hasPlayedThisAttempt) {
    stopPlayback(textoTela("statusPausado"));
  }
});

// ---------- Volume e mudo ----------
function syncMuteUi() {
  const muted = audio.muted || audio.volume === 0;
  setHidden(soundIcon, muted);
  setHidden(muteIcon, !muted);
  muteBtn.setAttribute("aria-pressed", String(muted));
  muteBtn.setAttribute("aria-label", muted ? "Ativar o som" : "Silenciar");
}

volume.addEventListener("input", () => {
  audio.volume = Number(volume.value);
  if (audio.volume > 0) {
    lastVolume = audio.volume;
    audio.muted = false;
  }
  syncMuteUi();
});
// Volume ao abrir: config volumeInicial (0 a 100); inválido = 80.
(function applyInitialVolume() {
  const rawVolume = cfg.volumeInicial;
  let v = (typeof rawVolume === "number" || typeof rawVolume === "string")
    ? Number(rawVolume) : NaN;
  if (typeof rawVolume === "string" && rawVolume.trim() === "") v = NaN;
  if (!Number.isFinite(v)) v = 80;
  v = Math.min(100, Math.max(0, v)) / 100;
  audio.volume = v;
  volume.value = String(v);
  lastVolume = v || 0.8;
})();

muteBtn.addEventListener("click", () => {
  if (audio.muted || audio.volume === 0) {
    audio.muted = false;
    audio.volume = lastVolume || 0.8;
    volume.value = String(audio.volume);
  } else {
    lastVolume = audio.volume;
    audio.muted = true;
  }
  syncMuteUi();
});
syncMuteUi();

// No iPhone/iPad o Safari ignora o volume da página: esconde o
// controle deslizante e mantém só o botão de mudo.
if (isIos) {
  volume.hidden = true;
  const label = volumeRow.querySelector("label");
  if (label) label.hidden = true;
}

// ---------- Desligar sozinho ----------
sleepTimer.addEventListener("change", () => {
  if (sleepTimeout) clearTimeout(sleepTimeout);
  sleepTimeout = null;
  const minutes = Number(sleepTimer.value);
  if (minutes && !wantPlaying) {
    sleepTimer.value = "0";
    setStatus(textoTela("statusParado"));
    return; // desligar sozinho só arma com a rádio tocando
  }
  if (!minutes) {
    if (uiState !== "loading") {
      setStatus(textoTela(wantPlaying ? "statusTocando" : "statusParado"));
    }
    return;
  }
  sleepTimeout = setTimeout(() => {
    sleepTimer.value = "0";
    stopPlayback(textoTela("statusDesligado"));
  }, minutes * 60 * 1000);
  if (uiState !== "loading") setStatus(textoTela("statusVaiDesligar", { minutos: minutes }));
});

function setupMediaSession() {
  if (!("mediaSession" in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: nowTitle.textContent || cfgText(cfg.nome) || "Rádio ao vivo",
      artist: cfgText(cfg.nome) || "Rádio ao vivo",
      album: cfgText(cfg.cidade),
      artwork: [
        { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" }
      ]
    });
    navigator.mediaSession.playbackState = "playing";
  } catch (_) {}
  [["play", () => {
      if (wantPlaying) return; // já tocando/conectando: não reinicia
      retryCount = 0; totalRetries = 0; autoplayDismissed = false;
      startPlayback(false);
    }],
   ["pause", () => stopPlayback()],
   ["stop", () => stopPlayback()]].forEach(([action, handler]) => {
    try { navigator.mediaSession.setActionHandler(action, handler); } catch (_) {}
  });
}

// ---------- Tocando agora (sem inventar música) ----------
// Regra do mount confirmado (alto da auditoria 2026-12-27): título
// só aparece se der para confirmar que é DESTA rádio.
//  - musicaAtualUrl explícita no config: o dono apontou o
//    endereço, é a confirmação — aceita texto puro, JSON de topo,
//    Icecast e 7.html desse endereço.
//  - Derivado do stream, Icecast status-json.xsl: só fonte cujo
//    listenurl tem o caminho EXATO do mount do stream. Exceção
//    estreita e documentada: fonte ÚNICA no servidor, sem
//    listenurl (ou listenurl na raiz "/"), vinda da MESMA origem
//    do stream — é o formato de proxy tipo Caster.fm (stream em
//    caminho próprio, status na raiz sem mount) E só depois do
//    evento playing confirmado; recusar mataria
//    o título já provado da Ipueira. Com 2+ fontes, ou listenurl
//    de outro mount, sem título: nunca mostrar outra estação.
//  - Derivado 7.html (Shoutcast): só se o próprio stream indicar
//    Shoutcast — parâmetro sid=, caminho raiz ou "/;..." — senão
//    o 7.html da raiz pode ser de outra estação do servidor.
//  - JSON de topo e texto puro derivados: nunca (sem mount).
// Redirect do endpoint de título para outra origem (ou http/
// rede local) é recusado pela URL final da resposta: derivado
// só aceita a origem do stream; explícito, só a origem do
// endereço configurado pelo dono.
// A caixa só aparece com título de verdade; título velho some na
// 2ª falha seguida ou ao parar. Busca só com a rádio tocando/
// conectando (parado não expõe o IP do ouvinte ao servidor de
// título nem mostra "tocando agora" de quem não está ouvindo).
let nowFailures = 0; // falhas seguidas p/ o título velho sumir (2ª)
let nowBackoff = 0;  // recuo entre tentativas: NÃO zera ao limpar
                     // o título; só um título válido zera.
let nowSeq = 0;
let nowNextAt = 0;
let nowUrlWarned = false;
function clearNowPlaying() {
  nowSeq += 1;
  nowFailures = 0; // nowBackoff fica: falha permanente recua de verdade
  nowTitle.textContent = "";
  $("nowPlaying").hidden = true;
  if ("mediaSession" in navigator && navigator.mediaSession.metadata) {
    try { navigator.mediaSession.metadata = new MediaMetadata({
      title: cfgText(cfg.nome) || "Rádio ao vivo",
      artist: cfgText(cfg.nome) || "Rádio ao vivo",
      album: cfgText(cfg.cidade),
      // Limpar o título não perde a arte da tela bloqueada.
      artwork: [
        { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" }
      ] }); } catch (_) {}
  }
}
function streamUrlParsed() {
  const url = streamUrlCrua();
  if (!hostDaUrlValidoEditor(url)) return null;
  try {
    const parsed = new URL(url);
    return isPrivateHost(parsed.hostname) ? null : parsed;
  } catch (_) { return null; }
}
function sidValido(parsed) {
  const sid = parsed ? parsed.searchParams.get("sid") : null;
  return sid !== null && /^[1-9]\d{0,9}$/.test(sid) ? sid : "";
}
function shoutcastIndicado(parsed) {
  if (!parsed) return false;
  // sid presente mas inválido (0, vazio, negativo, texto): NÃO
  // indica Shoutcast nem cai para a raiz — em servidor com várias
  // estações, 7.html sem sid certo pode ser de outra rádio.
  if (parsed.searchParams.has("sid")) return Boolean(sidValido(parsed));
  const path = parsed.pathname || "/";
  return path === "/" || path.startsWith("/;");
}
function nowPlayingCandidates() {
  const bruto = typeof cfg.musicaAtualUrl === "string" ? cfg.musicaAtualUrl.trim() : "";
  const configured = validHttpsUrl(cfg.musicaAtualUrl);
  if (configured) return [{ url: configured, explicit: true, shout: true,
      origin: new URL(configured).origin }];
  if (bruto && !nowUrlWarned) {
    // Inválida não cai em silêncio: avisa (sem reproduzir o
    // endereço) e só então tenta o derivado com mount confirmado.
    nowUrlWarned = true;
    console.warn("Tocando agora: musicaAtualUrl inválida (precisa ser https público); tentando o endereço derivado do stream.");
  }
  const stream = validHttpsUrl(cfg.streamUrl);
  if (!stream) return [];
  try {
    const parsed = new URL(stream);
    const ice = { url: parsed.origin + "/status-json.xsl", explicit: false, shout: false,
        origin: parsed.origin };
    if (shoutcastIndicado(parsed)) {
      // Shoutcast v2: 7.html do sid certo PRIMEIRO — fonte única
      // do status-json pode ser outra estação do servidor e não
      // pode vencer o título confirmado pelo sid. v1/raiz: idem.
      const sid = sidValido(parsed);
      return [{
        url: parsed.origin + "/7.html" + (sid ? "?sid=" + encodeURIComponent(sid) : ""),
        explicit: false, shout: true, origin: parsed.origin
      }, ice];
    }
    return [ice];
  } catch (_) {
    return [];
  }
}
// Entidade literal do servidor ("&amp;") vira o caractere, como
// texto (textContent depois, nunca HTML).
function decodeEntities(text) {
  return String(text)
    .replace(/&#x([0-9a-f]{1,6});/gi, (_, h) => {
      const n = parseInt(h, 16);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
    })
    .replace(/&#(\d{1,7});/g, (_, d) => {
      const n = Number(d);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
    })
    .replace(/&quot;/gi, '"').replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&");
}
// Título pode vir número (JSON title:123, icestats title número):
// número finito é título válido e aparece como texto. Booleano,
// objeto e afins continuam sem título.
function titleValue(value) {
  if (typeof value === "string") return decodeEntities(value).trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}
function caminhoDe(url, base) {
  try {
    // Decodifica por segmento: %2F dentro do mount NÃO vira "/"
    // (senão /live%2Foutra colidiria com /live/outra).
    const bruto = new URL(String(url || ""), base).pathname;
    return bruto.split("/").map((seg) => {
      try { return decodeURIComponent(seg).replace(/\//g, "%2F"); }
      catch (_) { return seg; }
    }).join("/").replace(/\/+$/, "") || "/";
  } catch (_) { return ""; }
}
function titleFromNowPlayingText(text, cand) {
  const explicit = Boolean(cand && cand.explicit);
  const clean = String(text || "").trim();
  if (!clean) return "";
  try {
    const data = JSON.parse(clean);
    if (!data || typeof data !== "object") return "";
    const source = data.icestats && data.icestats.source;
    if (source) {
      const listaFontes = Array.isArray(source) ? source : [source];
      const mounts = listaFontes
        .filter((m) => m && typeof m === "object");
      const stream = streamUrlParsed();
      const mount = stream ? caminhoDe(stream.href, stream.origin) : "";
      const base = stream ? stream.origin : undefined;
      // listenurl com credencial embutida (user:senha@) nunca
      // confirma fonte: nem no mount exato, nem no explícito, nem
      // na exceção da fonte única.
      const comCredencial = (listen) => {
        if (!listen) return false;
        try {
          const u = new URL(String(listen), base);
          return Boolean(u.username || u.password);
        } catch (_) { return false; }
      };
      const comTitulo = mounts.filter((m) =>
        titleValue(m.title) && !comCredencial(m.listenurl));
      // Mount EXATO (caminho inteiro): /outra/live não casa /live.
      const mesmaOrigem = (listen) => {
        try { return new URL(String(listen), base).origin === base; }
        catch (_) { return false; }
      };
      const exata = comTitulo.find((m) =>
        m.listenurl && mount &&
        (explicit || mesmaOrigem(m.listenurl)) &&
        caminhoDe(m.listenurl, base) === mount);
      if (exata) return titleValue(exata.title);
      // Explícito coerente com texto/JSON do dono: endereço
      // apontado por ele com UMA fonte Icecast é a confirmação,
      // mesmo se listenurl for raiz/outro caminho/origem. Com
      // várias fontes e nenhum mount exato, continua recusando.
      if (explicit && listaFontes.length === 1 &&
          comTitulo.length === 1) {
        return titleValue(comTitulo[0].title);
      }
      // Exceção estreita (ver cabeçalho): fonte única, sem
      // listenurl ou listenurl na raiz, da origem do stream (o
      // derivado já é da mesma origem; no explícito, o dono
      // apontou o endereço). 2+ fontes ou outro mount: recusa.
      // Fonte única sem mount só DEPOIS do playing confirmado
      // (conectando/waiting/retry não basta: título de outra
      // estação não aparece com a rádio ainda muda). Explícito
      // do dono dispensa. Contagem é da lista bruta: [null, fonte]
      // não vira "fonte única".
      if (listaFontes.length === 1 && comTitulo.length === 1 &&
          (explicit || uiState === "playing")) {
        const listen = comTitulo[0].listenurl;
        if (!listen || (mesmaOrigem(listen) &&
            caminhoDe(listen, base) === "/")) {
          // Se o servidor declara o nome da estação e ele não
          // casa com o nome desta rádio, é outra estação: recusa.
          const norm = (t) => t.toLowerCase().normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
          const meuNome = norm(cfgText(cfg.nome));
          // Nome genérico do servidor ("Radio", "Icecast2",
          // "Default Mountpoint", "Unspecified", "No Name",
          // "Web Radio", "Live"...) não identifica outra
          // estação e não esconde título válido da fonte única
          // já confirmada pela origem/mount/playing. Nome com
          // palavra distintiva divergente continua recusando.
          // server_name genérico não esconde server_description
          // distintiva de outra estação; e campos trocados no
          // servidor (nome na description, slogan no name) não
          // escondem título válido: os dois campos são lidos,
          // casa com o nome desta rádio em qualquer um aceita,
          // distintivo divergente sem casa nenhuma recusa.
          const genericas = new Set(["radio", "webradio", "web", "fm", "am",
            "icecast", "icecast2", "shoutcast", "stream", "streaming",
            "live", "online", "station", "default", "mountpoint",
            "mount", "server", "source", "unspecified", "unknown",
            "unnamed", "no", "name", "sem", "nome",
            "my", "the", "a", "o", "ao", "vivo", "audio", "music", "musica"]);
          const generico = (nomeNorm) => Boolean(nomeNorm) &&
            nomeNorm.split(" ").every((palavra) =>
              genericas.has(palavra) || /^\d+$/.test(palavra));
          const camposNome = [comTitulo[0].server_name,
            comTitulo[0].server_description]
            .map((v) => norm(titleValue(v))).filter(Boolean);
          const casaComigo = (n) => Boolean(meuNome) &&
            (n.includes(meuNome) || meuNome.includes(n));
          if (!explicit && meuNome &&
              camposNome.some((n) => !generico(n) && !casaComigo(n)) &&
              !camposNome.some(casaComigo)) return "";
          return titleValue(comTitulo[0].title);
        }
      }
      return "";
    }
    // JSON de topo (title/songtitle/...): só do endereço explícito
    // do dono; derivado não confirma mount nenhum.
    if (!explicit) return "";
    for (const key of ["title", "titulo", "musica", "song", "songtitle", "current_song"]) {
      const v = titleValue(data[key]);
      if (v) return v;
    }
    return "";
  } catch (_) {
    // Shoutcast 7.html: "ouvintes,...,título" — o DNAS real vem
    // embrulhado em <HTML><body>...</body></HTML>; procura o padrão.
    // Só vale explícito ou com Shoutcast indicado pelo stream.
    if (cand && cand.shout) {
      const shout = clean.match(/(?:^|>)(\d{1,7}),(\d),(\d{1,7}),(\d{1,7}),(\d{1,7}),(\d{1,4}),([^<]*)/);
      if (shout) {
        if (shout[2] !== "1") return ""; // streamstatus=0: fonte desligada
        const t = decodeEntities(shout[7]).trim();
        return /^unknown$/i.test(t) ? "" : t;
      }
    }
    // Texto puro só vale do endereço configurado pelo dono; nos
    // derivados, texto de erro do servidor não vira "música".
    if (!explicit || clean.length > 200 || clean.includes("<")) return "";
    if (/^(unknown|error|not found|unauthorized|forbidden|404)\b/i.test(clean)) return "";
    return decodeEntities(clean);
  }
}
async function fetchTextCapped(url, maxBytes, rotulo, origemEsperada) {
  const controller = "AbortController" in window ? new AbortController() : null;
  const abortTimer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: controller ? controller.signal : undefined
      // Sem referrerPolicy aqui de propósito: endpoint de título
      // tipo Caster.fm pode exigir Referer; vale a política da
      // página (strict-origin: só a origem, sem caminho/query).
    });
    if (origemEsperada) {
      // Redirect do endpoint de título NÃO muda a confirmação:
      // a URL final precisa ficar na MESMA origem esperada
      // (derivado = origem do stream; explícito = origem do
      // endereço que o dono configurou), sempre https público.
      // Redirect p/ outra origem, http ou rede local: recusa
      // sem ler o corpo (título de outra estação não entra).
      let finalOk = false;
      try {
        const final = new URL(res.url || "");
        finalOk = final.protocol === "https:" && !final.username &&
          !final.password && !isPrivateHost(final.hostname) &&
          final.origin === origemEsperada;
      } catch (_) { finalOk = false; }
      if (!finalOk) {
        console.warn((rotulo || "Pedido") +
          ": endereço final fora da origem esperada; título recusado.");
        try { if (res.body) await res.body.cancel(); } catch (_) {}
        return null;
      }
    }
    if (!res.ok) {
      // Erro HTTP não é silencioso: avisa o status (nunca a URL,
      // que pode carregar token) e conta para o recuo de quem chamou.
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
// Recuo progressivo em falha permanente (404/CORS/HTTP): 20s,
// 20s, 40s, 60s, 2min, 3min, 4min e teto de ~5min entre
// tentativas, só enquanto a rádio está tocando/conectando.
function nowDelayMs() {
  const tabela = [20, 20, 40, 60, 120, 180, 240, 300];
  return tabela[Math.min(nowBackoff, tabela.length - 1)] * 1000;
}
async function updateNowPlaying() {
  if (!wantPlaying) return; // parado: não busca (ver cabeçalho)
  const mySeq = ++nowSeq;
  nowNextAt = Date.now() + 20000; // provisório: não sobrepõe busca
  for (const cand of nowPlayingCandidates()) {
    try {
      const text = await fetchTextCapped(cand.url, 65536, "Tocando agora", cand.origin);
      if (text === null) continue;
      if (mySeq !== nowSeq) return; // resposta velha / após stop
      const title = cfgText(titleFromNowPlayingText(text, cand), 140);
      if (title && !/^(unknown|404( not found)?|not found|error|unauthorized|forbidden)$/i.test(title)) {
        nowFailures = 0;
        nowBackoff = 0; // só título válido zera o recuo
        nowNextAt = Date.now() + nowDelayMs();
        nowTitle.textContent = title;
        $("nowPlaying").hidden = false;
        if (wantPlaying) setupMediaSession();
        return;
      }
    } catch (_) {
      // Rede/CORS: avisa sem URL/token e conta para o recuo.
      console.warn("Tocando agora: falha de rede ao buscar o título.");
    }
  }
  if (mySeq !== nowSeq) return;
  nowFailures += 1;
  nowBackoff += 1;
  nowNextAt = Date.now() + nowDelayMs();
  if (nowFailures >= 2) clearNowPlaying(); // título velho some; recuo fica
}
if (nowPlayingCandidates().length) {
  // Confere a cada 5s se já é hora: o recuo (nowNextAt) manda.
  // Tocando 20s, falha permanente recua até ~5min. Parado, nada.
  setInterval(() => {
    if (document.hidden || !wantPlaying) return;
    if (Date.now() >= nowNextAt) updateNowPlaying();
  }, 5000);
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
    const lat = cfg.latitude;
    const lon = cfg.longitude;
    // Só número de verdade: null/true/texto não vira 0,0 nem 1,1
    // rotulado com a cidade. 0,0 também é recusado.
    if (typeof lat !== "number" || typeof lon !== "number" ||
        !Number.isFinite(lat) || !Number.isFinite(lon) ||
        Math.abs(lat) > 90 || Math.abs(lon) > 180 || (lat === 0 && lon === 0)) return;
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat +
      "&longitude=" + lon + "&current=temperature_2m&timezone=America%2FSao_Paulo";
    try {
      // Redirect da temperatura também não muda a origem: só
      // vale resposta final do próprio open-meteo (https público,
      // sem credencial); outra origem esconde a temperatura.
      const text = await fetchTextCapped(url, 32768, "Temperatura",
        "https://api.open-meteo.com");
      if (text === null) throw new Error("sem resposta");
      const data = JSON.parse(text);
      const temp = data && data.current && data.current.temperature_2m;
      if (typeof temp !== "number" || !Number.isFinite(temp) || temp < -50 || temp > 60) {
        throw new Error("temperatura inválida");
      }
      const cidade = cfgText(cfg.cidade);
      const tempText = Math.round(temp) + "°C" + (cidade ? " em " + cidade : "");
      if (tempEl.textContent !== tempText) tempEl.textContent = tempText;
    } catch (_) {
      if (tempEl.textContent) tempEl.textContent = ""; // falha esconde só a temperatura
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
  if (uiState !== "loading" && !wantPlaying) setStatus(textoTela("statusInstalado"));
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
    const anterior = statusEl.textContent;
    setStatus(textoTela("linkCopiado"));
    setTimeout(() => {
      if (statusEl.textContent === textoTela("linkCopiado")) {
        setStatus(wantPlaying && uiState === "playing"
          ? textoTela("statusTocando") : anterior);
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
(function menuParticipe() {
  const numero = String(cfg.whatsapp || "").replace(/\D/g, "");
  const acoes = document.querySelector(".actions");
  if (!whatsBtn || whatsBtn.hidden || !acoes || !numero) return;
  const dlg = document.createElement("dialog");
  if (typeof dlg.showModal !== "function") return; // navegador antigo: fica o botão de música
  const criar = (tag, classe, texto) => {
    const el = document.createElement(tag);
    el.className = classe;
    if (texto) el.textContent = texto;
    return el;
  };
  dlg.className = "participe";
  dlg.setAttribute("aria-label", textoTela("participeTitulo"));
  dlg.appendChild(criar("h2", "", textoTela("participeTitulo")));
  [["Oracao"], ["Testemunho"], ["Audio"], ["Musica", "pedirMusicaTexto"], ["Voto"]]
    .forEach(([nome, chaveMsg]) => {
      const a = criar("a", "participe-item");
      a.href = "https://wa.me/" + numero + "?text=" +
        encodeURIComponent(textoTela(chaveMsg || "part" + nome + "Msg"));
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.appendChild(criar("strong", "", textoTela("part" + nome)));
      a.appendChild(criar("span", "", textoTela("part" + nome + "Sub")));
      a.addEventListener("click", () => dlg.close());
      dlg.appendChild(a);
    });
  dlg.appendChild(criar("p", "", textoTela("participeAviso")));
  const fechar = criar("button", "btn", textoTela("participeFechar"));
  fechar.type = "button";
  fechar.addEventListener("click", () => dlg.close());
  dlg.appendChild(fechar);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  const abrir = criar("button", "btn participe-abrir", textoTela("participeBotao"));
  abrir.type = "button";
  abrir.addEventListener("click", () => dlg.showModal());
  acoes.parentNode.insertBefore(abrir, acoes);
  document.body.appendChild(dlg);
  whatsBtn.hidden = true;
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
// Posição configurável: "abaixo" move a área para depois do status.
if (String(cfg.posicaoSlides || "acima").trim().toLowerCase() === "abaixo") {
  const slidesBoxEl = $("slidesBox");
  if (slidesBoxEl && statusEl && statusEl.parentNode) {
    statusEl.parentNode.insertBefore(slidesBoxEl, statusEl.nextSibling);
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

  if (raw.length > 30) console.warn("Slides: só os 30 primeiros são usados.");
  const slides = raw
    .filter((s) => s && (validImage(s.imagem) || cfgText(s.titulo) || cfgText(s.texto)))
    .slice(0, 30)
    .map((s) => ({
      imagem: validImage(s.imagem),
      titulo: cfgText(s.titulo, 120),
      texto: cfgText(s.texto, 240),
      imagemInvalida: Boolean(String(s.imagem || "").trim()) && !validImage(s.imagem),
      link: validSlideLink(s.link),
      segundos: Math.min(30, Math.max(3, Number(s.segundos) || 6))
    }));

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
      el.setAttribute("aria-label", ((slide.titulo || "Comercial") +
        (slide.texto ? ". " + slide.texto : "")) + (ligacao ? " (fazer ligação)" : " (abre em nova aba)"));
    }
    if (slide.imagem) {
      const img = document.createElement("img");
      img.src = encodeURI(slide.imagem).replace(/#/g, "%23")
        .replace(/\?/g, "%3F");
      img.alt = slide.titulo || "Comercial da rádio";
      img.loading = i === 0 ? "eager" : "lazy";
      img.referrerPolicy = "no-referrer"; // slide https externo não recebe a página
      el.appendChild(img);
      // Uma legenda só: título/texto e, se a imagem quebrar, o
      // aviso entra NA MESMA legenda (nunca duas empilhadas).
      let cap = null;
      if (slide.titulo || slide.texto) {
        cap = document.createElement("div");
        cap.className = "slide-caption";
        if (slide.titulo) {
          const strong = document.createElement("strong");
          strong.textContent = slide.titulo;
          cap.appendChild(strong);
        }
        if (slide.texto) {
          const span = document.createElement("span");
          span.textContent = slide.texto;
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
      if (slide.texto) {
        const span = document.createElement("span");
        span.textContent = slide.texto;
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
    const ativo = slideEls[index];
    if (!ativo || !viewport) return;
    const slide = slides[index] || {};
    const tamanho = (slide.titulo || "").length +
      (slide.texto || "").length;
    document.body.dataset.legenda =
      tamanho > 190 ? "grande" : (tamanho > 80 ? "media" : "curta");
    // Altura é SÓ do slide ativo: legenda longa de slide
    // inativo não empurra a tela nem deixa buraco no ativo.
    requestAnimationFrame(() => {
      const altura = ativo.offsetHeight;
      if (altura > 0) viewport.style.height = altura + "px";
    });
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

  function agoraNaRadio() { // horário de Pernambuco, onde quer que o ouvinte esteja
    const p = {};
    new Intl.DateTimeFormat("en-US", { timeZone: "America/Recife",
      weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date()).forEach((x) => { p[x.type] = x.value; });
    return { dia: DIAS[p.weekday], minuto: Number(p.hour) * 60 + Number(p.minute) };
  }

  function lerGrade(texto) {
    const linha = /^\s*(\d{1,2})[:h](\d{2})\s*(?:-|–|às|as|a)\s*(\d{1,2})[:h](\d{2})\s*\|([^|]+)(?:\|(.*))?$/;
    return texto.split(/\r?\n/).map((l) => l.match(linha)).filter(Boolean).map((m) => {
      const inicio = Number(m[1]) * 60 + Number(m[2]);
      let fim = Number(m[3]) * 60 + Number(m[4]);
      if (fim <= inicio) fim = 24 * 60; // termina à meia-noite
      return { inicio, fim, nome: cfgText(m[5], 80), locutor: cfgText(m[6] || "", 80),
               horario: m[1].padStart(2, "0") + ":" + m[2] + " às " + m[3].padStart(2, "0") + ":" + m[4] };
    });
  }

  async function carregarGrade(dia) {
    const salva = grade[dia];
    if (salva && Date.now() - salva.lidaEm < 5 * 60000) return salva.programas;
    try {
      const r = await fetch("programacao/" + dia + ".txt", { cache: "no-cache" });
      if (!r.ok) throw new Error(String(r.status));
      const bytes = await r.arrayBuffer();
      let texto;
      try { texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
      catch (_) { texto = new TextDecoder("windows-1252").decode(bytes); }
      grade[dia] = { lidaEm: Date.now(), programas: lerGrade(texto) };
    } catch (_) {
      if (!salva) return [];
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

  async function atualizarNoAr() {
    const { dia, minuto } = agoraNaRadio();
    const programas = await carregarGrade(dia);
    // Se dois se sobrepõem, vale o que começou por último.
    const atual = programas.filter((p) => minuto >= p.inicio && minuto < p.fim)
      .sort((x, y) => y.inicio - x.inicio)[0];
    const prox = programas.filter((p) => p.inicio > minuto)
      .sort((x, y) => x.inicio - y.inicio)[0];
    const p = atual || prox;
    faixa.hidden = !p;
    if (!p) return;
    let info = textoTela(atual ? "noArAgora" : "aSeguir") + " • " + p.horario;
    if (p.locutor && !/^autom[aá]tico$/i.test(p.locutor)) info += " • " + p.locutor;
    faixaInfo.textContent = info;
    faixaNome.textContent = p.nome;
  }

  // ---------- Grade completa (botão "Programação") ----------
  (function menuProgramacao() {
    const acoes = document.querySelector(".actions");
    const dlg = document.createElement("dialog");
    if (!acoes || typeof dlg.showModal !== "function") return;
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
      if (!programas.length) {
        lista.appendChild(criar("p", "", textoTela(grade[dia] ? "programacaoVazia" : "programacaoErro")));
        return;
      }
      const agora = agoraNaRadio();
      programas.slice().sort((x, y) => x.inicio - y.inicio).forEach((p) => {
        const noAr = dia === agora.dia && agora.minuto >= p.inicio && agora.minuto < p.fim;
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
    const abrir = criar("button", "btn participe-abrir", titulo);
    abrir.type = "button";
    const abrirGrade = () => { dlg.showModal(); mostrar(agoraNaRadio().dia); };
    abrir.addEventListener("click", abrirGrade);
    faixa.addEventListener("click", abrirGrade);
    const linha = criar("div", "menus");
    const participe = document.querySelector(".participe-abrir");
    acoes.parentNode.insertBefore(linha, acoes);
    if (participe) linha.appendChild(participe);
    linha.appendChild(abrir);
    document.body.appendChild(dlg);
  })();

  atualizarNoAr();
  setInterval(atualizarNoAr, 20000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) atualizarNoAr();
  });
})();

// Estado inicial: só o play visível.
setUi("idle");
const initialProblem = streamProblem();
if (initialProblem) {
  setUi("error");
  setStatus(initialProblem, true);
}
{
  // Aviso "Toque para ouvir" funciona SEMPRE (autoplay ou play
  // manual bloqueado, ex.: iframe sem permissão): botão grande e
  // toque neutro iniciam; foco/visibilidade só no autoplay.
  const tentarAutoplay = () => {
    if (!autoplayBlocked || autoplayDismissed || wantPlaying) return;
    autoplayBlocked = false;
    hideAutoplayOverlay();
    retryCount = 0;
    totalRetries = 0;
    startPlayback(false);
  };
  if (autoplayMainBtn) autoplayMainBtn.addEventListener("click", tentarAutoplay);
  document.addEventListener("pointerdown", (event) => {
    if (!autoplayBlocked || autoplayDismissed || wantPlaying) return;
    const alvo = event.target;
    if (alvo && alvo.closest && alvo.closest("#autoplayCloseBtn")) return;
    if (alvo && alvo.closest && alvo.closest("a, input, select, .slide, .social, .actions, .controls-row")) return;
    if (alvo && alvo.closest && alvo.closest("button") && !playBtn.contains(alvo) &&
        !(autoplayOverlay && autoplayOverlay.contains(alvo))) return;
    if (alvo && playBtn.contains(alvo)) suppressPlayClickUntil = Date.now() + 1000;
    tentarAutoplay();
  });
  if (cfg.autoplay === true && !initialProblem) {
    document.addEventListener("visibilitychange", () => { if (!document.hidden) tentarAutoplay(); });
    window.addEventListener("focus", tentarAutoplay);
    window.addEventListener("pageshow", tentarAutoplay);
  }
}
if (!initialProblem && cfg.autoplay === true) {
  // Autoplay ligado no config/editor: tenta tocar ao abrir. Se o
  // navegador bloquear o som sem toque, o status pede o toque e o
  // primeiro toque em qualquer lugar da página inicia.
  retryCount = 0;
  totalRetries = 0;
  startPlayback(false);
}

// ---------- Service worker ----------
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch((erro) => {
      console.warn("Service worker não registrou (offline/instalação podem falhar):", erro);
    });
  });
}
