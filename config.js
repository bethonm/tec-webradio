// ============================================================
//  CONFIGURAÇÃO DA RÁDIO — edite pelo Editar_App.pyw (raiz do
//  projeto; a prévia no navegador é manual por padrão: clique
//  em "Atualizar prévia") ou direto neste arquivo.
// ============================================================
// LOGO: clicar na logo abre o campo site (site oficial).
//       Substitua o arquivo logo/logo.png pela logo da rádio
//       (pode ser retangular; a página ajusta sem cortar).
//       Os ícones do aplicativo instalado ficam na pasta icons/.
// STREAM: cole o link entre as aspas de streamUrl.
//       O link PRECISA começar com https:// para tocar no celular.
// REDES: cole os links completos https:// de cada rede.
//       Campo vazio = ícone escondido na página.
// SLIDES/COMERCIAIS: lista "slides" no fim deste arquivo.
//       imagem: foto do comercial (pasta slides/, ideal 1200x628)
//               ou "" para slide só de texto.
//       titulo/texto: aparecem sobre a foto ou no slide de texto.
//       link: site/WhatsApp do anunciante (https://) ou "".
//       segundos: tempo de cada slide na tela (3 a 30).
//       Para tirar um slide, apague o bloco dele. Lista vazia
//       slides: [] esconde a área inteira.
// CORES: só pelo editor/config, bloco "cores" abaixo.
//       Formato #RRGGBB (ex.: "#f2c14e"). Cor inválida é ignorada
//       e vale a cor padrão. Veja exemplos no MANUAL.txt.
// TEXTOS/TAMANHOS: aba Tela/Textos do editor (blocos abaixo).
// WHATSAPP: só números, com DDI e DDD. Ex.: "5583999999999"
// ATENÇÃO: trocar o nome aqui muda título/compartilhar/status, mas o nome
//       do aplicativo instalado fica no manifest.webmanifest
//       (o editor acerta os dois ao aplicar; divergente, ele barra).
//       Nunca cole senha de painel aqui: repositório público
//       expõe tudo o que estiver neste arquivo.
// ============================================================

window.RADIO_CONFIG = {
  nome: "TEC Web Rádio",
  slogan: "Sempre Com Você",
  cidade: "Limoeiro-PE",
  logo: "logo/logo.png",

  // Cores do aplicativo (mude à vontade; formato #RRGGBB).
  cores: {
    fundo: "#0b1026",
    fundo2: "#1b2450",
    destaque: "#f2c14e",
    destaque2: "#dea742",
    texto: "#ffffff",
    textoSuave: "#eceef8"
  },

  // Link do stream (https://; ver STREAM no cabeçalho).
  streamUrl: "https://sapircast.caster.fm:16230/7dcIJ?token=300dedc1ab05a42f0b465a55414643b8",

  // Volume ao abrir o app: de 0 a 100 (80 = 80%).
  // No iPhone/iPad o Safari ignora o volume da página.
  volumeInicial: 80,

  // Autoplay: true = tenta tocar sozinho ao abrir o app.
  // Atenção: Chrome/Safari costumam bloquear som sem toque; nesse
  // caso a página pede um toque e o primeiro toque inicia.
  // false = só toca quando o ouvinte aperta o play (padrão).
  autoplay: false,

  // Música em execução: vazio = procura sozinho no servidor do
  // stream (Icecast/Shoutcast), só com mount confirmado (fonte
  // única só após o som tocar; Shoutcast só com sid > 0). Se o
  // painel do streaming der um endereço próprio de "tocando
  // agora", cole aqui. Sem título de verdade, a caixa esconde.
  musicaAtualUrl: "",

  // Faixa abaixo da logo: hora certa, calendário e temperatura.
  mostrarRelogio: true,
  mostrarTemperatura: true,
  latitude: -8.359,
  longitude: -35.224,

  whatsapp: "5581979065835",
  site: "https://tecwebradio.ismyradio.com",
  // Endereço público do app publicado (ex.: https://usuario.github.io/radio/).
  // Vazio = prévia de compartilhamento relativa; preenchido e aplicado
  // pelo editor (e republicado), og:url/og:image viram absolutos e
  // compartilhar/copiar usam esse endereço.
  enderecoPublico: "",
  instagram: "",
  facebook: "",
  youtube: "https://www.youtube.com/@bethopagodinhoradio",
  tiktok: "",

  // Posição dos slides: "acima" (logo -> slides -> play, recomendado:
  // comercial visto antes de tocar) ou "abaixo" (logo -> play -> slides).
  posicaoSlides: "acima",

  // Textos da tela (edite na aba Tela/Textos do editor).
  // {nome}, {slogan}, {minutos}, {segundos}, {link} e {imagem}
  // são trocados sozinhos. No app, texto vazio usa o padrão;
  // o editor recusa aplicar texto vazio (apague a linha
  // para voltar ao padrão). Tipo errado o editor recusa.
  textos: {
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
  },

  // Tamanhos da tela em px (logoAltura em % da altura da tela).
  tamanhos: {
    hora: 30,
    dataTemp: 14,
    tituloSlide: 20,
    textoSlide: 15,
    musica: 16,
    status: 14,
    botoes: 13,
    logoAltura: 18
  },

  // Slides de comerciais/anunciantes e avisos.
  slides: [
    {
      imagem: "",
      titulo: "Entre Em Contato!",
      texto: "Fale com agente pelo: (81) 9 7906-5835",
      link: "https://wa.me/5581979065835",
      segundos: 6
    },
    {
      imagem: "slides/zap.png",
      titulo: "Fale no WhatsApp",
      texto: "",
      link: "https://wa.me/5581979065835",
      segundos: 6
    },
    {
      imagem: "slides/exemplo-anuncie.png",
      titulo: "",
      texto: "",
      link: "",
      segundos: 6
    },
    {
      imagem: "slides/ligar.png",
      titulo: "Ligue para a rádio",
      texto: "",
      link: "tel:+5581979065835",
      segundos: 6
    },
    {
      imagem: "slides/cidade.png",
      titulo: "Limoeiro-PE",
      texto: "",
      link: "https://www.google.com/search?q=cidade+de+limoeiro-pe&sxsrf=AKL5yDioCrqackrMfusPQpOlPYdCOy2PtQ%3A1798494369023",
      segundos: 6
    }
  ]
};
