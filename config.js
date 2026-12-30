// ============================================================
//  CONFIGURAÇÃO DA RÁDIO — edite pelo Editar_App.pyw (raiz do
//  projeto; a prévia no navegador é manual por padrão: clique
//  em "Atualizar prévia") ou direto neste arquivo.
// ============================================================
// LOGO: clicar na logo abre o campo site (site oficial).
//       Substitua o arquivo logo/logo.png pela logo da rádio
//       (pode ser retangular; a página ajusta sem cortar).
//       Os ícones do aplicativo instalado ficam na pasta icons/.
// PLAYER: oficial embutido do Caster.fm (bloco caster).
//       publicToken é o token PÚBLICO do código de
//       incorporação (Get embed code) — não é senha.
//       theme: light ou dark. color: 6 hex sem #.
//       Sem autoplay: o ouvinte toca no PLAY do player.
// REDES: cole os links completos https:// de cada rede.
//       Campo vazio = ícone escondido na página.
// SLIDES/COMERCIAIS: lista "slides" no fim deste arquivo.
//       imagem: foto do comercial (pasta slides/, ideal 1200x628)
//               ou "" para slide só de texto.
//       alt: texto alternativo da foto (acessibilidade);
//            titulo/texto são a legenda EM CIMA da foto —
//            deixe vazios se a arte já diz tudo.
//       link: https:// do anunciante, tel:+55DDDnumero
//            brasileiro válido (celular 9 dígitos começando
//            em 9; fixo 8 começando em 2-5) ou "".
//            Slide tel: com texto vazio NÃO ganha legenda
//            automática: só entra o texto slideLigue (aba
//            Tela/Textos) se você preencher, ex.:
//            "Ligue: {numero}" ({numero} = número
//            formatado). Vazio = sem legenda. Texto do
//            slide preenchido sempre vence.
//       segundos: tempo de cada slide na tela (3 a 30).
//       Para tirar um slide, apague o bloco dele. Lista vazia
//       slides: [] esconde a área inteira. Máximo de 30 no
//       editor; no app só os 1.000 primeiros da lista são
//       examinados (resto ignorado com aviso no console).
// CORES: só pelo editor/config, bloco "cores" abaixo.
//       Formato #RRGGBB (ex.: "#f2c14e"). Cor inválida é ignorada
//       e vale a cor padrão. Veja exemplos no MANUAL.txt.
// TEXTOS/TAMANHOS: aba Tela/Textos do editor (blocos abaixo).
// WHATSAPP: só números, com DDI e DDD. Ex.: "5583999999999"
//       O botão Participe aparece sempre; preenchido, ele
//       abre as ações da lista "participe" abaixo (hoje:
//       mandar um áudio e pedir música). Vazio, o Participe
//       avisa que o WhatsApp ainda não foi configurado.
//       As opções do Participe são a lista "participe"
//       abaixo (aba Participe do editor: adicionar,
//       remover, reordenar e editar cada opção).
// DESLIGAR: menu ao lado do Participe/Programação (15/30/60
//       min ou agora). Ao vencer, o player oficial é
//       desmontado (o som para) e aparece "Ligar o player".
// PROGRAMAÇÃO: pasta programacao/ (um .txt por dia, formato
//       nos comentários de cada arquivo). Grade vazia = faixa
//       "No ar agora" escondida e aviso honesto no botão
//       Programação; nada é inventado.
// CLIMA/TEMPERATURA: quem manda é o campo cidade (ex.:
//       "Limoeiro-PE" mostra o clima de Limoeiro-PE):
//       o app acha as coordenadas pelo NOME da cidade
//       (Open-Meteo) e a UF desempata cidades homônimas
//       de estados diferentes. Dentro do estado, sede
//       administrativa (feature_code PPLA2/PPLA/PPLC)
//       vence povoado (PPL) e outros lugares, mesmo que
//       o povoado não tenha população conhecida — é o
//       caso de Limoeiro-PE (1 sede + 2 povoados sem
//       população). Empate real entre sedes principais
//       (ou entre lugares do mesmo nível sem população
//       conhecida/empatada) é ambíguo e não rotula.
//       latitude/longitude são só RESERVA opcional,
//       usadas se a cidade não for achada ou se a
//       consulta de temperatura dela falhar; 0,0 = sem
//       reserva (sem cidade achada/sem internet =
//       temperatura some, sem inventar).
//       Temperatura da reserva NUNCA leva o nome da
//       cidade (pode ser reserva velha, de outra
//       cidade): aparece só a temperatura, sem nome.
//       Cidade vazia: sem busca e sem nome na faixa.
// ATENÇÃO: trocar o nome aqui muda título/compartilhar/status, mas o nome
//       do aplicativo instalado fica no manifest.webmanifest
//       (o editor acerta os dois ao aplicar; divergente, ele barra).
//       Nunca cole senha de painel aqui: repositório público
//       expõe tudo o que estiver neste arquivo.
// ============================================================

window.RADIO_CONFIG = {
  nome: "Tec Web Rádio",
  slogan: "Sempre Com Você!",
  cidade: "Limoeiro-PE",
  logo: "logo/logo.png",

  // Cores do aplicativo (mude à vontade; formato #RRGGBB).
  cores: {
    fundo: "#071633",
    fundo2: "#0b2a6b",
    destaque: "#ffd400",
    destaque2: "#f5a800",
    texto: "#ffffff",
    textoSuave: "#f2f6ff"
  },

  // Player oficial Caster.fm (ver PLAYER no cabeçalho).
  caster: {
    publicToken: "dd1f4222-da67-411c-8954-1a17f87e83fe",
    theme: "light",
    color: "6C2BDD"
  },

  // Faixa abaixo da logo: hora certa, calendário e
  // temperatura da Cidade acima (pelo nome; ver CLIMA no
  // cabeçalho). latitude/longitude = reserva opcional.
  mostrarRelogio: true,
  mostrarTemperatura: true,
  latitude: -7.87472,
  longitude: -35.45028,

  whatsapp: "5581979065835",
  site: "https://tecwebradio.ismyradio.com/",
  // Endereço público do app publicado (ex.: https://usuario.github.io/radio/).
  // Vazio = prévia de compartilhamento relativa; preenchido e aplicado
  // pelo editor (e republicado), og:url/og:image viram absolutos e
  // compartilhar/copiar usam esse endereço.
  enderecoPublico: "",
  instagram: "https://www.instagram.com/okauaanderson?dmpr=MXFpMnI5MWtlaGtwYQ==",
  facebook: "",
  youtube: "https://www.youtube.com/@bethopagodinhoradio",
  tiktok: "",

  // Posição dos slides: "acima" (logo -> slides -> player, recomendado:
  // comercial visto antes de tocar) ou "abaixo" (logo -> player -> slides).
  posicaoSlides: "acima",

  // Participe: opções do botão Participe (máximo 12, aba
  // Participe do editor). rotulo é o nome no menu (até 60
  // caracteres); mensagem abre pronta no WhatsApp (até 300;
  // {nome} vira o nome da rádio). Lista vazia participe: []
  // = botão visível avisando que não há opções.
  participe: [
    { rotulo: "Mandar um áudio", mensagem: "Olá, {nome}! Vou mandar um áudio para a rádio." },
    { rotulo: "Pedir música", mensagem: "Olá, {nome}! Quero pedir uma música:" }
  ],

  // Textos da tela (edite na aba Tela/Textos do editor).
  // {nome}, {slogan}, {link}, {imagem}, {minutos} e {tempo}
  // são trocados sozinhos; {numero} só vale no slideLigue.
  // No app, texto vazio usa o padrão; o editor recusa
  // aplicar texto vazio (apague a linha para voltar ao
  // padrão) — EXCEÇÃO: slideLigue vazio é o padrão (sem
  // legenda no slide tel:). Tipo errado o editor recusa.
  textos: {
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
    slideLigue: ""
  },

  // Tamanhos da tela em px (logoAltura em % da altura da tela).
  tamanhos: {
    hora: 26,
    dataTemp: 14,
    tituloSlide: 20,
    textoSlide: 15,
    status: 14,
    botoes: 13,
    logoAltura: 13
  },

  // Slides de comerciais/anunciantes e avisos.
  slides: [
    {
      imagem: "slides/zap.png",
      alt: "",
      titulo: "Clique Abaixo!",
      texto: "",
      link: "https://wa.me/5581998666814",
      segundos: 6
    },
    {
      imagem: "slides/cidade.png",
      alt: "",
      titulo: "Limoeiro-PE",
      texto: "",
      link: "https://www.google.com/search?q=Cidade+de+Limoeiro-PE&sxsrf=AKL5yDgRSJURmf2Mbxgd0DLVqYnWbJrvzQ%3A1798592372786",
      segundos: 6
    },
    {
      imagem: "slides/exemplo-anuncie.png",
      alt: "",
      titulo: "",
      texto: "",
      link: "",
      segundos: 6
    },
    {
      imagem: "",
      alt: "",
      titulo: "Sempre Com Você!",
      texto: "Slide só de texto: edite no config.js ou apague este bloco.",
      link: "",
      segundos: 6
    },
    {
      imagem: "slides/exemplo-programacao.png",
      alt: "",
      titulo: "",
      texto: "",
      link: "",
      segundos: 6
    },
    {
      imagem: "slides/ligar.png",
      alt: "",
      titulo: "Clique Abaixo!",
      texto: "",
      link: "tel:+5581979065835",
      segundos: 6
    },
    {
      imagem: "slides/cidade 2.png",
      alt: "",
      titulo: "Limoeiro-PE",
      texto: "",
      link: "https://www.google.com/search?q=cidade+de+limoeiro-pe&sxsrf=AKL5yDioCrqackrMfusPQpOlPYdCOy2PtQ%3A1798494369023",
      segundos: 6
    }
  ]
};
