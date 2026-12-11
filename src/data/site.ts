import {
  BookOpenText,
  Broadcast,
  Church,
  Folders,
  Keyboard,
  ListChecks,
  MonitorPlay,
  MusicNotes,
  Palette,
  Sparkle,
  Television,
  Users,
  WifiSlash,
} from "@phosphor-icons/react";

export const appUrl = "https://app.bibliaverbo.com.br";
/** Instalador do app Windows (GitHub Releases). Sobrescrevível por env na build. */
export const downloadUrl =
  import.meta.env.VITE_DESKTOP_DOWNLOAD_URL ||
  "https://github.com/MoisesAmaral/biblia-verbo-releases/releases/latest/download/Biblia-Verbo-Setup.exe";
export const whatsappUrl =
  "https://wa.me/5531998268940?text=Ol%C3%A1%2C%20quero%20conhecer%20a%20B%C3%ADblia%20Verbo%20para%20igreja.";
export const email = "contato@123devs.com.br";

export const navLinks = [
  { label: "Como funciona", href: "/#como-funciona" },
  { label: "Teste agora", href: "/#demo" },
  { label: "Recursos", href: "/#recursos" },
  { label: "Planos", href: "/#planos" },
  { label: "Baixar app", href: "/baixar" },
  { label: "Dúvidas", href: "/#duvidas" },
];

// Fatos do produto (nada de número inventado).
export const facts = [
  { value: "66", label: "livros, em 4 versões" },
  { value: "640", label: "hinos da Harpa Cristã" },
  { value: "4", label: "temas para a Tela 2" },
  { value: "100%", label: "offline no app Windows" },
];

/** Capítulo usado na demonstração e no herói (Salmos 23, ACF). */
export const demoChapter = {
  book: "Salmos",
  chapter: 23,
  testament: "Antigo Testamento",
  version: "ACF",
  verses: [
    "O Senhor é o meu pastor, nada me faltará.",
    "Deitar-me faz em verdes pastos, guia-me mansamente a águas tranquilas.",
    "Refrigera a minha alma; guia-me pelas veredas da justiça, por amor do seu nome.",
    "Ainda que eu andasse pelo vale da sombra da morte, não temeria mal algum, porque tu estás comigo; a tua vara e o teu cajado me consolam.",
    "Preparas uma mesa perante mim na presença dos meus inimigos, unges a minha cabeça com óleo, o meu cálice transborda.",
    "Certamente que a bondade e a misericórdia me seguirão todos os dias da minha vida; e habitarei na casa do Senhor por longos dias.",
  ],
};

export const pains = [
  {
    before: "O pastor lê a referência e a tela fica parada esperando alguém achar o versículo.",
    after: "Digite “Sl 23” e aperte Enter. Clique no versículo e aperte Espaço: está na tela.",
  },
  {
    before: "O PowerPoint trava, a letra fica pequena e o slide aparece com a janela do Windows.",
    after: "A Tela 2 é uma janela só para a TV, em tela cheia, com a letra ajustada sozinha ao tamanho da tela.",
  },
  {
    before: "A internet do templo caiu e a Bíblia online parou junto.",
    after: "No app para Windows, a Bíblia baixada funciona sem internet nenhuma.",
  },
  {
    before: "Alguém clicou errado e a congregação viu o que não devia.",
    after: "Tudo passa primeiro pelo Preview, que só o operador vê. Na dúvida, B deixa a tela preta.",
  },
];

export const steps = [
  {
    icon: Keyboard,
    title: "Encontre",
    description: "Digite a referência (Jo 3:16, Sl 23) ou o número ou nome do hino. Abre direto no lugar certo.",
  },
  {
    icon: MonitorPlay,
    title: "Confira no Preview",
    description: "Clique no versículo. Ele aparece no Preview, que só você vê.",
  },
  {
    icon: Broadcast,
    title: "Ir ao ar",
    description: "Espaço ou Enter e está na Tela 2. As setas avançam o Preview; L mostra o logo da igreja.",
  },
];

export const features = [
  {
    icon: MonitorPlay,
    title: "Preview e Programa",
    description: "O mesmo modelo das mesas de vídeo profissionais: prepare o próximo slide enquanto o atual está no ar.",
    span: "lg:col-span-2",
  },
  {
    icon: MusicNotes,
    title: "Harpa Cristã completa",
    description: "Os 640 hinos com estrofes e coro intercalados na ordem certa.",
    span: "",
  },
  {
    icon: BookOpenText,
    title: "4 versões da Bíblia",
    description: "ACF, ARA, NVI e Almeida Revisada. Troque de versão com um clique.",
    span: "",
  },
  {
    icon: Palette,
    title: "A cara da sua igreja",
    description: "Logo e nome da congregação na tela de espera, e 4 temas: Escuro, Claro, Azul e Sépia.",
    span: "",
  },
  {
    icon: ListChecks,
    title: "Fila Ao vivo",
    description: "Monte a fila do culto antes: leituras, hinos e apresentações na sequência. Durante o culto, é só avançar.",
    span: "lg:col-span-2",
  },
  {
    icon: Folders,
    title: "Departamentos",
    description: "Jovens, Louvor, Crianças: cada um com as próprias apresentações, feitas no editor de slides.",
    span: "",
  },
  {
    icon: WifiSlash,
    title: "Funciona sem internet",
    description: "No app para Windows (Videira e Cedro), baixe a Bíblia e projete mesmo com o Wi-Fi do templo fora do ar.",
    span: "lg:col-span-2",
  },
  {
    icon: Television,
    title: "Windows e navegador",
    description: "App para Windows, com a Bíblia offline, ou direto no navegador em qualquer computador.",
    span: "lg:col-span-2",
  },
];

export const useCases = [
  { icon: Church, label: "Culto de domingo" },
  { icon: BookOpenText, label: "Escola Bíblica" },
  { icon: Sparkle, label: "Santa Ceia" },
  { icon: MusicNotes, label: "Ensaio de louvor" },
  { icon: Users, label: "Células e departamentos" },
  { icon: Broadcast, label: "Congressos" },
];

// Assinatura mensal pela Hotmart. Os links de checkout vêm das variáveis
// VITE_CHECKOUT_SEMENTE / _VIDEIRA / _CEDRO (Vercel → projeto da landing).
// Vazio = o botão abre o WhatsApp.
export const plans = [
  {
    id: "semente",
    name: "Semente",
    tagline: "Para começar a projetar a Palavra",
    price: "29,90",
    checkoutUrl: import.meta.env.VITE_CHECKOUT_SEMENTE ?? "",
    featured: false,
    items: [
      "Bíblia em 4 versões e Harpa Cristã",
      "Tela 2 com Preview e Programa",
      "Uso pelo navegador",
      "Ordem do culto e fila Ao vivo",
      "Temas Escuro e Claro",
      "3 departamentos, até 10 apresentações cada",
      "Suporte por e-mail",
    ],
  },
  {
    id: "videira",
    name: "Videira",
    tagline: "Para a igreja que serve toda semana",
    price: "49,90",
    checkoutUrl: import.meta.env.VITE_CHECKOUT_VIDEIRA ?? "",
    featured: true,
    items: [
      "Tudo do Semente, e mais:",
      "App para Windows offline em 1 computador",
      "Logo e nome da igreja na tela",
      "Os 4 temas de projeção",
      "10 departamentos, até 20 apresentações cada",
      "Suporte por e-mail",
    ],
  },
  {
    id: "cedro",
    name: "Cedro",
    tagline: "Para igrejas com muitos ministérios",
    price: "89,90",
    checkoutUrl: import.meta.env.VITE_CHECKOUT_CEDRO ?? "",
    featured: false,
    items: [
      "Tudo do Videira, e mais:",
      "App para Windows offline em 2 computadores",
      "Departamentos e apresentações ilimitados",
      "Imagem de fundo nos slides",
      "Suporte prioritário no WhatsApp",
    ],
  },
] as const;

/** Tabela "comparar planos": [recurso, semente, videira, cedro]. */
export const planMatrix: [string, string | boolean, string | boolean, string | boolean][] = [
  ["Bíblia (4 versões) e Harpa Cristã", true, true, true],
  ["Tela 2 com Preview e Programa", true, true, true],
  ["Ordem do culto e fila Ao vivo", true, true, true],
  ["Uso pelo navegador", true, true, true],
  ["App para Windows (funciona sem internet)", false, "1 computador", "2 computadores"],
  ["Temas de projeção", "2", "4", "4"],
  ["Logo e nome da igreja na tela", false, true, true],
  ["Departamentos", "3", "10", "Ilimitados"],
  ["Apresentações por departamento", "10", "20", "Ilimitadas"],
  ["Imagem de fundo nos slides", false, false, true],
  ["Suporte", "E-mail", "E-mail", "WhatsApp prioritário"],
];

export const comparison: [string, string | boolean, boolean][] = [
  ["Feito para projeção na igreja", false, true],
  ["Achar o versículo digitando a referência", "lento", true],
  ["Harpa Cristã pronta, na ordem certa", false, true],
  ["Prévia antes de ir para a tela", false, true],
  ["Tela de espera com o logo da igreja", "manual", true],
  ["Funciona sem internet", "às vezes", true],
];

// Depoimentos reais de igrejas. Enquanto estiver vazio, a seção não aparece.
// Formato: { quote: "...", name: "Nome", role: "Mídia · Igreja X, Cidade/UF" }
export const testimonials: { quote: string; name: string; role: string }[] = [];

export const faqs = [
  {
    question: "Preciso instalar alguma coisa?",
    answer:
      "Não necessariamente. Dá para usar direto no navegador, em app.bibliaverbo.com.br. Nos planos Videira e Cedro você também pode instalar o app para Windows, que funciona sem internet depois de baixar a Bíblia.",
  },
  {
    question: "Funciona em TV, projetor ou telão?",
    answer:
      "Sim. A Bíblia Verbo abre uma segunda janela, a Tela 2, que você coloca na TV ou no projetor em tela cheia. O operador continua controlando tudo na tela do computador.",
  },
  {
    question: "Funciona sem internet?",
    answer:
      "No app para Windows (planos Videira e Cedro), sim: baixe a versão da Bíblia que a igreja usa e projete mesmo sem conexão. Basta conectar uma vez por mês para confirmar a assinatura. A versão de navegador precisa de internet.",
  },
  {
    question: "Como funciona a assinatura?",
    answer:
      "É mensal, pela Hotmart, no cartão. Você escolhe entre Semente, Videira e Cedro, pode mudar de plano quando quiser e cancelar a qualquer momento, sem multa. O acesso continua até o fim do mês já pago.",
  },
  {
    question: "E se não servir para a minha igreja?",
    answer:
      "Você tem 7 dias de garantia incondicional. Peça o reembolso dentro do prazo e devolvemos 100% do valor, sem perguntas.",
  },
  {
    question: "Posso usar em mais de um computador?",
    answer:
      "No navegador, a conta funciona em um computador por vez: entrar em outro encerra a sessão anterior. O app para Windows fica ativado em 1 computador no Videira e em 2 no Cedro, e você troca de computador pelas Configurações.",
  },
  {
    question: "Tem a Harpa Cristã?",
    answer: "Tem, completa: os 640 hinos, com estrofes e coro intercalados automaticamente para apresentar.",
  },
  {
    question: "Dá para colocar o logo da minha igreja?",
    answer:
      "Sim, a partir do plano Videira. O logo e o nome da congregação aparecem na tela de espera da Tela 2, entre um conteúdo e outro (atalho L).",
  },
  {
    question: "É difícil de usar?",
    answer:
      "Não. São três passos: encontrar, conferir no Preview e ir ao ar com Espaço. Qualquer voluntário da mídia aprende no primeiro culto.",
  },
];
