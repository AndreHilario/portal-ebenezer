# 09 — Design system: "Pedra de Ajuda" (white-label, para todas as idades)

> **Substitui a versão "iOS 26 / Liquid Glass".** O iOS passa a ser só a **base de usabilidade** (padrões que as pessoas já conhecem). A **identidade** nasce da história de Ebenézer: a *pedra de ajuda* que Samuel levantou dizendo "Até aqui o Senhor nos ajudou" (1 Samuel 7.12).
>
> **Regra de ouro:** se a vó da igreja consegue usar sozinha, num Android simples, com letra grande e internet fraca, o design está certo. **Quando beleza e legibilidade brigarem, ganha a legibilidade.** Cada vez que isso aconteceu neste documento está marcado com ⚖️.
>
> Os valores de cor e texto abaixo são o **tema da IPE**. Nada disso fica fixo no código: tudo vem do tenant (§10).

---

## 1. Conceito

| Ideia da história | Como vira interface |
|---|---|
| **A pedra (memorial)** | Formas de **seixo**: levemente irregulares e arredondadas em avatares, chips e cards de destaque. Marca d'água de **pedras empilhadas** no header e nas telas de celebração. Textura sutil de papel ou pedra **só** em fundos de destaque. |
| **"Até aqui" (caminho)** | As escalas contam uma trajetória: **linha do tempo** com marcos, uma **pedra marcada** a cada serviço cumprido, a frase "você serviu 12 domingos este ano" e uma **tela de gratidão** no fim do mês e do ano. **Sem ranking, sem competição, sem medalhas.** O tom é de testemunho ("Até aqui o Senhor te ajudou a servir 12 domingos"). |
| **"nos ajudou" (acolhimento)** | Linguagem pastoral e calorosa, saudação por horário ("Bom dia, Maria!"), frases completas ("Domingo você está na Sala 3 da EBD 🙌"), ilustrações simples de pessoas reais (mãos, mesa, bancos, crianças desenhando). Nada de robôs ou mascotes. |
| **"o Senhor" (o lema)** | O **versículo-lema** está no header de todas as telas. Ele é identidade, não enfeite: texto real, legível e discreto (§5). |

### O que fica do iOS (base de usabilidade) e o que sai
| Mantém | Muda |
|---|---|
| Tab bar inferior flutuante em cápsula | Rótulos **sempre visíveis** e maiores; a barra **não encolhe** ao rolar (encolher escondia os rótulos e confundia). ⚖️ |
| Large title que vira compacto ao rolar | Agora é o **header do versículo**: expandido → compacto (§5) |
| Bottom sheet com alça | Sempre com o botão **"Fechar"** visível, além da alça |
| Listas em grupos arredondados | Linhas mais altas (≥ 56 px), texto maior |
| Pull-to-refresh | Sempre acompanhado de um botão **"Atualizar"** |
| Transição do card para o detalhe; molas curtas | Molas sem "quique" (§7.4) |
| Liquid Glass em tudo | Vidro **só** nas camadas de navegação (tab bar, header compacto, sheets), tingido com verde ou creme. **O conteúdo fica sempre sobre superfície sólida.** |
| Tipografia SF / Inter | **Literata + Atkinson Hyperlegible Next** (§3) |
| Cinzas frios, fundo branco ou preto | Neutros **quentes** (areia), fundo **creme**, escuro em **verde-noite** |

---

## 2. Direções visuais (escolha 1)

As três usam o mesmo esqueleto, os mesmos componentes e o mesmo verde `#005B40`. O que muda é a atmosfera. Todas são **trocáveis por tenant** (campo `visual_direction`).

### A) Memorial ⭐ recomendada
**Moodboard:** pedras de rio empilhadas, granito claro, pátio de igreja antiga, luz de fim de tarde dourando a pedra, inscrição gravada, musgo verde-escuro, livro de capa de tecido verde com letras douradas.

| Papel | Cor |
|---|---|
| Fundo | Creme-pedra `#FCF7ED` |
| Marca / header | Verde `#005B40` |
| Destaque / versículo | Ocre `#FCD497` (referência), creme-dourado `#FFF5E8` (texto do versículo) |
| Alerta gentil | Terracota `#7F3113` |
| Texto | Pedra escura `#1C1810` |

**Assinatura:** formas de seixo em avatares e cards de destaque, marca d'água de pedras empilhadas, marcos de pedra na linha do tempo.

```
┌────────────────────────────────────┐
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│  verde #005B40, pedras
│▓ (◖◗)  Igreja Presbiteriana    ◦◦◦ ▓│  empilhadas em marca
│▓ logo  Ebenézer Taubaté       ◦◦◦◦ ▓│  d'água (6%)
│▓                                   ▓│
│▓ “Até aqui o Senhor nos ajudou.”   ▓│  Literata itálico, creme-dourado
│▓  1 SAMUEL 7.12 · NAA              ▓│  versalete, ocre
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
└────────────────────────────────────┘
```

**Por que recomendo:** conta exatamente a história do nome da igreja, dá identidade própria (não parece Apple nem Google) e as formas de seixo são **grandes e arredondadas**, o que ajuda o toque e a leitura. A textura de pedra fica restrita ao header e às celebrações, então não pesa no Android simples.

### B) Pergaminho
**Moodboard:** Bíblia de família antiga, papel de algodão, caligrafia, fita marcadora vermelho-terra, capitular ornamentada, carta escrita à mão.

| Papel | Cor |
|---|---|
| Fundo | Pergaminho `#F5EEE0` com textura de papel |
| Marca | Verde `#005B40` usado só em texto, linhas e botões |
| Destaque | Ocre-escuro `#664605` (texto dourado legível) |
| Header | **Claro** (pergaminho), com o versículo em verde |

```
┌────────────────────────────────────┐
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│  pergaminho + textura
│░ (logo) Igreja Presbiteriana       ░│  de papel (3%)
│░        Ebenézer Taubaté           ░│
│░ ─────────── ❦ ───────────         ░│  filete ornamental ocre
│░ “Até aqui o Senhor nos ajudou.”   ░│  Literata itálico, verde
│░  1 SAMUEL 7.12 · NAA              ░│
└────────────────────────────────────┘
```

**Riscos:** pode parecer "antigo demais" para adolescentes. A textura de papel em tela inteira custa desempenho e contraste no Android simples. ⚖️ Se for escolhida, a textura fica só no header.

### C) Jardim
**Moodboard:** horta comunitária, folhas de oliveira, aquarela verde-sálvia, mesa de piquenique depois do culto, luz da manhã.

| Papel | Cor |
|---|---|
| Fundo | Creme-sálvia `#F3F6EE` |
| Marca | Verde `#005B40` + sálvia `#94D0B5` em ilustrações |
| Destaque | Ocre `#C59544` (**só** em ícones grandes, nunca em texto) |
| Header | Verde com ramos de oliveira em linha fina |

```
┌────────────────────────────────────┐
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
│▓ (logo) Igreja Presbiteriana  ~❧~  ▓│  ramos em traço fino
│▓        Ebenézer Taubaté           ▓│
│▓ “Até aqui o Senhor nos ajudou.”   ▓│
│▓  1 SAMUEL 7.12 · NAA        ~❧~   ▓│
└────────────────────────────────────┘
```

**Riscos:** é a mais "fresca" e jovem, mas a menos ligada à história de Ebenézer. Se não houver cuidado, o verde-sálvia sobre creme fica com pouco contraste.

---

## 3. Tipografia

### 3.1 Pares avaliados (todos no Google Fonts, licença OFL, com acentos completos do português)

| Par | Títulos e versículo | Interface e texto | A favor | Contra |
|---|---|---|---|---|
| **1 ⭐ Literata + Atkinson Hyperlegible Next** | **Literata**: serifada feita para leitura longa em tela (Google Play Livros), eixo óptico, itálico bonito e legível | **Atkinson Hyperlegible Next** (Braille Institute, 2025): feita para **baixa visão**; letras que não se confundem (I l 1, O 0, rn m) | Máxima legibilidade nos dois papéis; itálico da Literata é calmo e fica ótimo no versículo; Atkinson tem personalidade humana sem ser infantil | Literata é menos "marcante" que a Fraunces |
| 2 Fraunces + Nunito Sans | **Fraunces**: serifada "soft", muito charmosa e calorosa | **Nunito Sans**: humanista arredondada, combina com os seixos | É o par **mais bonito** e mais "com cara de marca" | O itálico da Fraunces é expressivo e fica mais difícil de ler no versículo em tamanho pequeno ou no compacto. Nunito Sans tem `I`/`l` iguais. ⚖️ |
| 3 Source Serif 4 + Figtree | **Source Serif 4**: clássica e neutra | **Figtree**: geométrica e amigável | Seguro e profissional | Pouca identidade; Figtree tem `I`/`l` parecidos; o conjunto fica genérico (o que você não quer) |

**Recomendação: par 1 (Literata + Atkinson Hyperlegible Next).** ⚖️ O par 2 é mais bonito, mas o público inclui pessoas com vista cansada, e a Atkinson foi desenhada exatamente para elas. Implementado com `next/font` (Literata com eixo óptico; Atkinson Hyperlegible Next variável).

### 3.2 Carregamento
- `next/font/google`, `subsets: ['latin']` (já inclui á, â, ã, ç, é, ê, í, ó, ô, õ, ú), `display: 'swap'`, fontes **variáveis** (um arquivo por família e estilo).
- Pré-carregar **só** a Atkinson regular (texto). A Literata e o itálico do versículo carregam logo em seguida.
- Fallback com métricas ajustadas (`adjustFontFallback`) para o texto não "pular" quando a fonte chega numa internet lenta.
- Orçamento: ≤ 120 KB de fontes no primeiro carregamento (medir no Lighthouse; se passar, tirar pesos não usados).
- O tenant pode escolher outras fontes (§10), mas **só de uma lista curada**, todas testadas com acentos e com o corpo mínimo.

### 3.3 Escala de texto (tamanhos no nível "A", em `rem`)
O tamanho base respeita a **fonte do sistema** (o `html` não define px fixo) e é multiplicado pelo ajuste do app (§3.4).

| Estilo | Fonte | Tamanho / entrelinha | Peso | Uso |
|---|---|---|---|---|
| `display` | Literata | 32 / 40 | 600 | Título grande da tela ("Minhas escalas") |
| `title1` | Literata | 26 / 34 | 600 | Data em destaque ("Domingo, 14 de dezembro") |
| `title2` | Literata | 22 / 30 | 600 | Seções |
| `verse` | Literata itálico | 19 / 28 | 400 | Versículo no header expandido |
| `verse-compact` | Literata itálico | 17 / 24 | 400 | Versículo no header compacto |
| `headline` | Atkinson | 19 / 28 | 700 | Título de card e de linha |
| **`body`** | **Atkinson** | **18 / 28 (1,55)** | **400** | **Texto padrão** |
| `callout` | Atkinson | 17 / 26 | 400 | Texto secundário de linha |
| `label` | Atkinson | 16 / 24 | 600 | Rótulos, chips, abas da tab bar |
| `ref` | Atkinson versalete | 15 / 22 | 600 | Referência bíblica e sobretítulos (letter-spacing .06em) |

Regras:
- **Nada abaixo de 15 px** no nível A. Corpo nunca abaixo de 18 px.
- Pesos **400 a 700**. Nada abaixo de 400 (fino some em tela ruim e com reflexo de sol).
- Entrelinha mínima de **1,5** em texto corrido; linhas com no máximo ~65 caracteres.
- **Números tabulares** (`font-variant-numeric: tabular-nums`) em datas, horários e contagens. ⚠️ Confirmar na implementação se a Atkinson Hyperlegible Next tem `tnum`. Se não tiver, horários usam a Literata (que tem) e o teste visual garante o alinhamento.
- Datas **por extenso**: "Domingo, 14 de dezembro, às 9h". Nunca "14/12 09:00" sozinho. Abreviação só em tabela do admin, e sempre com o texto completo no `aria-label`.
- Texto em **frases**, com maiúscula só no início. CAIXA ALTA só no versalete curto (referência e sobretítulo de até 3 palavras).

### 3.4 Tamanho de texto ajustável (A / A+ / A++)
| Nível | Multiplicador | Corpo resultante (sistema em 100%) |
|---|---|---|
| **A** (padrão) | 1,00 | 18 px |
| **A+** | 1,15 | ~21 px |
| **A++** | 1,30 | ~23 px |

- Implementação: `html { font-size: calc(100% * var(--text-scale)) }`. Todos os tamanhos em `rem`, então **soma-se** à fonte do sistema (Android com fonte grande + A++ continua funcionando).
- Fica salvo **na conta** (`profile_preferences.text_scale`) e num cookie (para a página já chegar no tamanho certo, sem pular).
- Fica no Perfil e também no **menu da conta** do header (avatar + primeiro nome, canto direito): painel ancorado com atalhos (Minhas escalas, Meu perfil, Configurações, Administração quando houver), A / A+ / A++, claro/escuro e Sair. Visitante vê "Entrar". Padrão disclosure: Esc e toque fora fecham, o foco volta ao botão; o painel vai para o `<body>` (portal) para o vidro do header não cortar. No header compacto aparece só o avatar (com nome para o leitor de tela). ⚖️ Abaixo de 380 px o primeiro nome some do botão (fica o avatar com as iniciais) para caber com A++.
- **Vitrine do site público** (`.display-hero`, `.lede`): Literata em corte de display (eixo óptico) no convite da home, com uma palavra em itálico ocre; o texto de abertura também em Literata. ⚖️ O título de display é limitado a 13vw e o lede a 7vw (mínimo 18 px), para que em 320 px × A++ o convite não empurre o "Próximo culto" para fora da primeira tela. O resto do texto continua em Atkinson. A foto da fachada fica em seixo (`.photo-stone`) com uma pedra ocre atrás (some no alto contraste) e o selo "É aqui!" em superfície sólida, nunca texto sobre a foto.
- **Garantia:** layout testado em 320 px × A++ × fonte do sistema 130% (≈ 200% de zoom) sem rolagem horizontal, sem texto cortado e sem sobreposição (teste automatizado no Playwright, §11).

---

## 4. Cores

### 4.1 Escalas (OKLCH, mesma luminosidade por degrau em todas as escalas)
Verde: âncora `#005B40` (OKLCH 0.417 0.088 164.8) fixada no degrau 700. As outras são geradas por matiz e croma.

| Tom | Verde (marca) | Areia (neutro quente) | Ocre (destaque) | Terracota (alerta gentil) |
|---|---|---|---|---|
| 50 | `#E2FFF1` | `#FCF7ED` creme-pedra | `#FFF5E8` | `#FFF4F1` |
| 100 | `#C8FAE3` | `#F5EEE0` pergaminho | `#FFEACA` | `#FFE7DF` |
| 200 | `#B3E9D0` | `#E0DACF` | `#FCD497` | `#FFCEBE` |
| 300 | `#94D0B5` | `#C7C0B4` | `#E4B975` | `#F9AB90` |
| 400 | `#6AAF91` | `#A59D90` | `#C59544` | `#DA8567` |
| 500 | `#3B8C6C` | `#82796B` | `#9F7012` | `#B85C3B` |
| 600 | `#1E7053` | `#675F52` | `#805802` | `#994322` |
| **700** | **`#005B40`** | `#534C40` | `#664605` | `#7F3113` |
| 800 | `#054631` | `#403A2F` | `#4F3503` | `#662002` |
| 900 | `#023424` | `#302A21` | `#3B2701` | `#4E1601` |
| 950 | `#001E13` | `#1C1810` pedra escura | `#231500` | `#300A00` |

**Verde-noite** (fundos do modo escuro, matiz do verde da marca): `bg #091E16` · `surface #132A20` · `surface-2 #1F362C` · `separador #2E4239`.

Estados: **sucesso** = verde; **aviso/celebração** = ocre; **erro e ação destrutiva** = terracota (tom 700 ou mais escuro). Não há vermelho "de alarme": um erro é dito com calma ("Não deu certo agora. Tente de novo em instantes.").

### 4.2 Papéis semânticos

| Token | Claro (verde e creme) | Escuro (verde-noite) | Alto contraste claro | Alto contraste escuro |
|---|---|---|---|---|
| `--bg` | areia-50 `#FCF7ED` | `#091E16` | `#FFFFFF` | `#000000` |
| `--surface` (cards, listas) | `#FFFFFF` | `#132A20` | `#FFFFFF` | `#000000` |
| `--surface-2` (campos, chips) | areia-100 | `#1F362C` | `#FFFFFF` + borda | `#000000` + borda |
| `--border` | areia-200 | `#2E4239` | areia-950 (2 px) | `#FFFFFF` (2 px) |
| `--text` | areia-950 | areia-50 | `#000000` | `#FFFFFF` |
| `--text-2` (secundário) | areia-700 | areia-300 | areia-900 | areia-100 |
| `--brand` (header, botão primário) | verde-700 | verde-900 (header) / verde-300 (botão) | verde-900 | verde-200 |
| `--on-brand` | `#FFFFFF` | creme / verde-950 | `#FFFFFF` | `#000000` |
| `--link` | verde-700 | verde-300 | verde-900 sublinhado | verde-200 sublinhado |
| `--verse` (no header) | ocre-50 | areia-50 | `#FFFFFF` | `#FFFFFF` |
| `--verse-ref` | ocre-200 | ocre-200 | ocre-100 | ocre-200 |
| `--celebrate` (texto dourado) | ocre-800 | ocre-200 | ocre-900 | ocre-200 |
| `--alert` | terracota-700 | terracota-300 | terracota-800 | terracota-200 |
| `--focus` (anel de foco 3 px) | verde-700 | ocre-300 | `#000000` | ocre-200 |

### 4.3 Contraste verificado (WCAG 2.2; AA = 4.5, AAA = 7)
| Par | Razão | Nível |
|---|---|---|
| Texto `#1C1810` sobre fundo creme `#FCF7ED` | **16.56** | AAA |
| Texto `#1C1810` sobre card branco | **17.68** | AAA |
| Secundário areia-700 sobre creme / branco | 7.94 / 8.48 | AAA |
| Link e títulos verde-700 sobre creme | 7.65 | AAA |
| Branco sobre botão verde-700 | 8.17 | AAA |
| Versículo ocre-50 `#FFF5E8` sobre header verde-700 | 7.58 | AAA |
| Referência ocre-200 `#FCD497` sobre header verde-700 | 5.84 | AA (texto curto, secundário) ⚖️ |
| Texto dourado ocre-800 sobre creme | 10.67 | AAA |
| Alerta terracota-700 sobre creme | 8.36 | AAA |
| **Escuro:** texto creme sobre `#091E16` | **16.27** | AAA |
| **Escuro:** texto sobre card `#132A20` | 13.18 | AAA |
| **Escuro:** secundário areia-300 sobre card | 8.43 | AAA |
| **Escuro:** link verde-300 sobre fundo | 9.88 | AAA |
| **Escuro:** botão verde-950 sobre verde-300 | 10.00 | AAA |
| **Escuro:** versículo ocre-300 sobre fundo | 9.51 | AAA |
| **Escuro:** alerta terracota-300 sobre card | 8.16 | AAA |
| Header compacto (vidro verde-800 a 90%), **pior caso** com conteúdo creme por baixo | 7.76 | AAA |
| Cores de ministério (ícone branco sobre o tile) | 6.86 a 9.35 | AA/AAA |

⚖️ **Dourado de verdade (ocre-300/400) nunca é cor de texto sobre o verde**: dá 3 a 4. O dourado aparece em ícones, filetes, marcos de pedra e na referência (ocre-200). O texto do versículo usa um creme-dourado que mantém AAA.

⚖️ **Card branco sobre fundo creme** tem contraste quase nulo (1.07). Por isso todo card tem borda `--border`, e todo card **tocável** tem também um texto ou chevron que diz que abre ("Ver detalhes ›"). A borda sozinha não é o que identifica o botão.

### 4.4 Cores de ministério
Cada ministério tem **cor + ícone + nome**, todos configuráveis. A cor nunca aparece sozinha: no calendário, cada marcador é um **ícone** dentro de um seixo colorido, e a legenda escreve o nome.

| Ministério (IPE) | Cor (tile, claro) | Variação escura | Ícone sugerido |
|---|---|---|---|
| Louvor | `#554077` violeta | `#C8B7E9` | nota musical |
| EBD | `#225176` azul-ardósia | `#9FC6E8` | livro aberto |
| Culto Infantil | `#91450D` laranja-terra | `#F4AF89` | criança / lápis |
| Diáconos | `#5F4025` marrom | `#D9BAA2` | mãos que servem |

`buildTheme()` valida toda cor de ministério (≥ 4.5 com o ícone branco no claro e ≥ 4.5 da variação sobre o card escuro) e sugere o tom mais próximo que passa.

---

## 5. Header com logo + versículo (obrigatório em todas as telas)

### 5.1 Conteúdo (tudo vem do tenant)
| Campo | IPE |
|---|---|
| `motto_text` | Até aqui o Senhor nos ajudou. |
| `motto_reference` | 1 Samuel 7.12 |
| `motto_reference_short` | 1Sm 7.12 |
| `motto_reference_spoken` | Primeiro Samuel, capítulo 7, versículo 12 |
| `motto_bible_version` | NAA (exibida como "· NAA"; opcional) |
| `motto_enabled` | sim |

Se `motto_enabled = false`, o header mostra só logo e nome. O layout não quebra e o espaço é recolhido.

### 5.2 Estados

**Expandido** (topo da página, antes de rolar):
```
┌──────────────────────────────────────┐
│ ← Voltar                 [(M) Miguel ˅] │  barra de ações (só se houver)
│                                      │
│ ⬭⬭  Igreja Presbiteriana Ebenézer    │  logo 52 px em máscara de seixo
│ ⬭⬭  Taubaté                          │  nome: Literata 600, title3 (curto < 380 px)
│     ( Minhas escalas )               │  pílula "você está aqui" (nome da tela)
│                                      │
│ “Até aqui o Senhor nos ajudou.”      │  verse: Literata itálico 19 px
│  1 SAMUEL 7.12 · NAA                 │  ref: versalete 15 px, ocre-200
├──────────────────────────────────────┤
│ Minhas escalas                       │  display 32 px (título da tela,
│                                      │  sobre o fundo creme, fora do header)
```

- **Um header só para todas as telas** (público, membro e admin): mesmo logo, mesmo nome e mesmo versículo. Só muda a pílula com o nome da tela (`compactTitle` quando o título é longo, como "Início" na home; senão o `title`). A pílula é `aria-hidden`, porque o `h1` da página já diz onde a pessoa está. O login (`AuthShell`) continua com o seu header centralizado.

**Compacto** (depois de rolar o título da tela para fora):
```
┌──────────────────────────────────────┐  vidro verde-800 a 90% (sólido em
│ ‹  ⬭ “Até aqui o Senhor nos ajudou.” │  glass-off); altura mínima 56 px
│      1Sm 7.12 · Minhas escalas   [(M)] │  2ª linha: ref. curta + nome da tela
└──────────────────────────────────────┘
```
- Logo de 32 px + versículo em `verse-compact` na **linha 1**.
- Linha 2 (label 16 px): referência curta e **nome da tela atual**. ⚖️ O pedido era "versículo numa linha só", mas sem o nome da tela as pessoas mais velhas perdem a noção de onde estão. Ele entra pequeno, na segunda linha.
- Telas com título longo passam um **título curto** para a barra (`compactTitle`, ex.: "Início" na home pública) e podem tirar ações repetidas (`compactActions={null}`: o claro/escuro já está no menu da conta). ⚖️ Na barra compacta o versículo encolhe com a largura da tela (mínimo 15 px), para caber em até 2 linhas em 320 px × A++; nunca é cortado.
- O versículo **nunca some** e **nunca leva reticências**.

**Telas estreitas e fonte grande:**
| Situação | Comportamento |
|---|---|
| 360 px+, nível A | Linha 1 cabe inteira |
| 320 px, ou A+ / A++, ou fonte do sistema grande | O versículo **quebra em 2 linhas** (`text-wrap: balance`); o header cresce |
| Header compacto passaria de 25% da altura da tela (ex.: A++ em celular baixo, paisagem) | A linha 2 some (o nome da tela continua no título da página e no botão de voltar); o versículo continua inteiro em até 3 linhas |
| `motto_text` maior que ~60 caracteres (lema longo de outro tenant) | No compacto, o versículo vai para um **letreiro de largura total** abaixo do logo. Nunca é truncado. O admin vê um aviso na tela de Aparência sugerindo um lema mais curto |

### 5.3 Comportamento
- A transição expandido → compacto usa uma animação ligada à rolagem (`animation-timeline: scroll()`), com fallback por `IntersectionObserver`. Com `prefers-reduced-motion`, a troca é instantânea, sem animar.
- O header compacto é a **única** camada de vidro no topo. Com `glass-lite` ou `glass-off`, ou em `prefers-reduced-transparency`, ele é sólido verde-800.
- Escuro: header expandido em verde-900 (`#023424`), versículo creme (12.94) e referência ocre-200 (9.88).

### 5.4 Acessibilidade do versículo
```html
<header role="banner">
  <a href="#conteudo" class="skip-link">Pular para o conteúdo</a>
  <img src="…/logo.png" alt="" />            <!-- decorativo: o nome vem logo depois -->
  <p class="church-name">Igreja Presbiteriana Ebenézer Taubaté</p>
  <figure class="motto" lang="pt-BR">
    <blockquote><p>Até aqui o Senhor nos ajudou.</p></blockquote>
    <figcaption>
      <cite aria-label="Primeiro Samuel, capítulo 7, versículo 12, Nova Almeida Atualizada">1 Samuel 7.12 · NAA</cite>
    </figcaption>
  </figure>
</header>
```
- Texto real, nunca imagem. As aspas são tipográficas e decorativas (vêm do CSS, `::before`/`::after`).
- O leitor de tela lê o versículo **uma vez por página**. O header compacto é a mesma `figure` reestilizada, **não** uma cópia (se houver duplicação técnica, a cópia recebe `aria-hidden="true"`).
- Link "Pular para o conteúdo" é o primeiro foco de toda página.
- A referência tem leitura por extenso (`motto_reference_spoken`), porque "1 Samuel 7.12" é lido como "um Samuel sete ponto doze".

### 5.5 Onde mais o versículo aparece
| Lugar | Forma |
|---|---|
| **Login** (`/entrar`) | Abaixo do logo, versão expandida, centralizada |
| **Splash do PWA** | O `manifest` só aceita ícone e cor de fundo. Por isso a primeira tela que o app desenha (`loading` do layout raiz, HTML inline sem esperar JS) é: logo em seixo + versículo sobre fundo verde, com fade de 200 ms. Fundo da splash = `theme.brand` |
| **PDF da escala** | Rodapé: versículo + referência + nome da igreja, Literata itálico 10 pt |
| **Imagem da escala** (story/feed) | Faixa inferior verde com o versículo em creme-dourado |
| **Texto para WhatsApp** | Última linha: `_Até aqui o Senhor nos ajudou. (1Sm 7.12)_` (opcional, `motto_in_exports`) |
| **Telas de gratidão** | Versículo em destaque grande (`display` itálico) |

---

## 6. Formas, espaços e profundidade

### 6.1 Seixos
- **Raios base:** `sm 12 · md 18 · lg 24 · xl 32 · full 9999`.
- **Seixo** = raio levemente diferente em cada canto, em 3 variantes fixas (escolhidas pelo id, para o mesmo item ter sempre a mesma forma):
  - `pebble-1`: `border-radius: 46% 54% 50% 50% / 52% 48% 52% 48%` (avatares, logo)
  - `pebble-card-1`: `26px 30px 28px 24px` · `pebble-card-2`: `30px 24px 26px 28px` · `pebble-card-3`: `24px 28px 30px 26px` (cards de destaque)
- Seixo **só** em: avatares, logo, chips de ministério, card "Sua próxima escala", marcos da linha do tempo, telas de celebração.
- Listas, campos, botões e sheets usam raios regulares (previsibilidade > charme). ⚖️
- Formas não animam.

### 6.2 Espaçamento
- Grade de 4 pt: `4 8 12 16 20 24 32 40 48 64`.
- Margem lateral: 16 px (≤ 360 px) e 20 px (maior). Entre cards: 16. Dentro de card: 20.
- **Alvo de toque ≥ 48 × 48 px**, com pelo menos 8 px entre alvos. Linhas de lista ≥ 56 px.
- Largura máxima de conteúdo: 640 px (celular/tablet); admin no desktop até 1280 px.

### 6.3 Sombras (quentes, nunca pretas)
| Token | Claro | Escuro |
|---|---|---|
| `shadow-sm` | `0 1px 2px rgb(28 24 16 / .08)` | borda `--border` (sem sombra) |
| `shadow-md` | `0 6px 18px rgb(28 24 16 / .10), 0 1px 3px rgb(28 24 16 / .08)` | `0 6px 18px rgb(0 0 0 / .45)` |
| `shadow-lg` (sheets, tab bar) | `0 18px 40px rgb(28 24 16 / .16)` | `0 18px 40px rgb(0 0 0 / .6)` |

### 6.4 Vidro (só em navegação)
| Nível | Onde | Receita (`glass-full`) | `glass-lite` | `glass-off` / redução de transparência |
|---|---|---|---|---|
| `nav-glass` | Tab bar | creme `#FCF7ED` a 82% + `blur(16px) saturate(140%)`; escuro: `#132A20` a 85% | 95% opaco, sem blur | sólido `--surface` + borda |
| `header-glass` | Header compacto | verde-800 a 90% + `blur(16px)` | 97%, sem blur | sólido verde-800 |
| `sheet-glass` | Sheets e menus | `--surface` a 92% + `blur(24px)` | sólido | sólido |

- `glass-lite` é ligado automaticamente em aparelhos fracos (`deviceMemory ≤ 3` ou `hardwareConcurrency ≤ 4`) ou se a rolagem cair abaixo de 45 fps.
- **Conteúdo nunca fica sobre vidro.** Card, lista, texto e formulário ficam sobre superfície sólida.

### 6.5 Texturas
- `paper` (Pergaminho) e `stone` (Memorial): SVG de ruído inline, ≤ 2 KB, opacidade 3–6%, **só** no header expandido e nas telas de celebração.
- Desligadas em `glass-off`, em alto contraste e com `prefers-reduced-transparency`.

---

## 7. Movimento

| Token | Valor | Uso |
|---|---|---|
| `duration.fast` | 120 ms | Toque, troca de cor |
| `duration.base` | 200 ms | Fades, header compacto |
| `duration.slow` | 320 ms | Sheet abrindo, card → detalhe |
| `spring.calm` | `stiffness 380, damping 38` (sem quique) | Sheets, transições |
| `spring.press` | `stiffness 500, damping 40` | Botões (`scale .97`) |
| `ease.out` | `cubic-bezier(.22, 1, .36, 1)` | Transições CSS |

- ⚖️ Sem molas com quique (o "bouncy" da versão anterior saiu). Movimento inesperado desorienta quem usa pouco o celular.
- **Pedra marcada** ao concluir um serviço: a pedra "assenta" (escala 0,9 → 1 + fade, 320 ms). É o único momento celebrativo animado.
- `prefers-reduced-motion`: tudo vira fade de 120 ms ou troca instantânea; nada desliza nem cresce.
- Carregamento: skeletons estáticos em `--surface-2`, sem shimmer animado.

---

## 8. Ícones e ilustrações
- **Lucide** (já está no projeto), traço **2,25** (mais grosso que o padrão, melhor em tela simples), pontas arredondadas, tamanhos 20 (inline), 24 (tab bar e botões), 32 (destaques). Phosphor (peso *bold*) continua como alternativa se faltar algum ícone; os dois não se misturam numa mesma tela.
- **Ícone sempre acompanhado de texto** (botão, aba, chip). A única exceção é o botão de voltar, que mostra "‹ Início" com o nome.
- Ilustrações de estados vazios: traço simples em verde-700, com preenchimento em areia-100 e um detalhe em ocre. Mostram pessoas e objetos da igreja (mesa de EBD, violão, bancos, mãos, crianças desenhando). Ficam em SVG ≤ 6 KB, com `alt` descritivo ou `aria-hidden` quando o texto já explica.
- Marca d'água "pedras empilhadas": SVG próprio do sistema (três seixos), tingido pela cor do tenant; pode ser desligada ou trocada (`watermark`).

---

## 9. Componentes base (`src/components/ui/`, substitui `src/components/ios/`)

| Componente | O que é | Acessibilidade |
|---|---|---|
| `AppHeader` | Header com logo + versículo, expandido/compacto (§5); botão voltar com nome; menu da conta (`AccountMenu`) | `banner`; skip link; versículo lido uma vez |
| `MottoVerse` | `figure` do versículo; variantes `expanded`, `compact`, `login`, `export` | `blockquote` + `cite` com leitura por extenso |
| `TabBar` | Cápsula flutuante, 4 abas, **ícone + rótulo sempre**; não encolhe | `nav` + `aria-current="page"`; alvo ≥ 48 px |
| `Button` | `primary` (verde), `secondary` (contorno), `quiet` (texto), `danger` (terracota); sempre ícone + texto; altura 52 px | foco 3 px; estado de carregamento com texto ("Salvando…") |
| `Card` | Superfície sólida com borda; `Card.Highlight` em forma de seixo | Se for tocável: um único link, com o texto "Ver detalhes ›" visível |
| `NextDutyCard` | "Sua próxima escala": data por extenso, horário, local/sala, função, ministério (ícone + cor + nome), equipe | Leitura em frase completa via `aria-label` |
| `MinistryBadge` | Seixo com ícone + nome do ministério na cor dele | Nunca só cor |
| `PebbleAvatar` | Foto ou iniciais em máscara de seixo | `alt` = nome |
| `Timeline` ("Até aqui") | Linha vertical com marcos de pedra por serviço; meses como capítulos | Lista ordenada (`ol`), cada marco com data e função em texto |
| `MonthCalendar` | Calendário mensal com marcadores = ícone do ministério; legenda em texto | Grade com `aria-label` por dia ("Domingo, 14: Louvor e EBD") |
| `Sheet` | Vaul, com alça **e** botão "Fechar" | Foco preso, `Esc`, título lido |
| `List` / `Row` | Grupos arredondados, linhas ≥ 56 px | Linha inteira tocável |
| `RowActions` | Substitui o swipe: botão "⋯ Mais" visível em cada linha. O swipe é atalho opcional | Nenhuma ação só por gesto |
| `Chip` | Filtros e seleção; ícone + texto | `aria-pressed` |
| `SegmentedControl` | Até 3 opções | `radiogroup` |
| `TextSizeControl` | A / A+ / A++ com prévia ao vivo | `radiogroup` com rótulos "Normal, Grande, Muito grande" |
| `DateText` | Data por extenso padronizada ("Domingo, 14 de dezembro, às 9h"), relativa quando ajuda ("Amanhã, às 9h") | `<time datetime>` |
| `Feedback` (toast/banner) | Confirmação gentil, no topo, fica 5 s (ou até fechar) | `role="status"`; erro em `role="alert"` com texto humano |
| `EmptyState` | Ilustração humana + frase calorosa + **uma** ação clara | — |
| `RefreshButton` | "Atualizar" visível; o pull-to-refresh é atalho | — |
| `GratitudeScreen` | Fim do mês/ano: "Até aqui o Senhor te ajudou a servir 12 domingos", pedras empilhadas, versículo | Sem números comparativos; botão "Compartilhar" opcional |

**Biblioteca:** componentes **nossos** + **Radix** (via shadcn) só para primitivos acessíveis difíceis (diálogo, popover, select) + **Vaul** (sheets) + **Motion** (molas). Bibliotecas de estilo mobile (Konsta, Ionic, Framework7) seguem descartadas: impõem a cara do iOS/Material, que é justamente o que queremos evitar. Detalhes em [01-stack.md](01-stack.md).

---

## 10. White-label: como tudo vira tema do tenant

```
tenant_themes (cores-base, direção, fontes, lema, marca d'água, textura)
      ↓ buildTheme()
4 escalas OKLCH (marca, neutro, destaque, alerta) + verde-noite derivado do matiz da marca
      ↓ validação de contraste (AA obrigatório; AAA no texto principal)
      ↓ se falhar: sugere o tom mais próximo que passa e bloqueia o salvamento
CSS variables no <html> (claro, escuro, alto contraste) → Tailwind @theme → componentes só com tokens
```

| Campo do tenant | Para quê | IPE |
|---|---|---|
| `primary_hex` | Marca (âncora no degrau mais próximo) | `#005B40` |
| `accent_hex` | Destaque/celebração | `#C59544` (ocre) |
| `alert_hex` | Alertas gentis | `#B85C3B` (terracota) |
| `neutral_hue` | Matiz dos neutros (quente, frio ou esverdeado) | 80 (areia) |
| `visual_direction` | `memorial` · `pergaminho` · `jardim` | `memorial` |
| `font_heading` / `font_body` | Da lista curada | `literata` / `atkinson-next` |
| `texture` | `none` · `paper` · `stone` | `stone` |
| `watermark` | `stones` · `none` · SVG próprio | `stones` |
| `motto_*` | Lema, referência, versão, ligado/desligado, em exportações (§5.1) | 1 Samuel 7.12 |
| `logo_path`, `favicon_path`, `banner_path` | Imagens (Storage `{tenant_id}/`) | — |
| `default_mode` | Modo inicial para quem nunca escolheu | `light` |

Regras:
- Componentes **nunca** usam tom cru (`verde-700`), só papéis (`--brand`, `--text-2`, `--verse`…).
- Nenhum hex de marca, nome de igreja ou versículo no código (lint no CI). Só em fixtures, seed e docs.
- A tela **Admin › Aparência** mostra prévia ao vivo do header (expandido e compacto, 320 px e 390 px, claro, escuro e alto contraste) e a tabela de contraste.

---

## 11. Checklist de acessibilidade (todo componente e toda tela nova)

**Leitura**
- [ ] Corpo ≥ 18 px no nível A; nada abaixo de 15 px; peso ≥ 400; entrelinha ≥ 1,5.
- [ ] Contraste: AA em tudo, **AAA no texto principal**, nos 4 modos (claro, escuro e alto contraste dos dois).
- [ ] Funciona em 320 px × A++ × fonte do sistema 130% (≈ 200%) sem rolagem horizontal nem corte.
- [ ] Datas por extenso; números tabulares em horários.
- [ ] Linguagem simples, frases completas, sem jargão técnico ("Não foi possível salvar" em vez de "Erro 500").

**Toque e ação**
- [ ] Alvos ≥ 48 px, com ≥ 8 px entre eles.
- [ ] Botões com ícone + texto.
- [ ] Nenhuma ação só por gesto (swipe, arrastar, pressionar e segurar): sempre há botão visível.
- [ ] Toda ação tem feedback claro e gentil (o que aconteceu e o que fazer agora).
- [ ] Ações destrutivas pedem confirmação com o nome da coisa ("Remover Maria da escala de domingo?").

**Navegação**
- [ ] No máximo 4 abas; o que importa a no máximo 2 toques do Início.
- [ ] Botão voltar com o nome do destino.
- [ ] Header com versículo presente; skip link funcionando; um único `h1`.

**Preferências do sistema**
- [ ] `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast: more` e `forced-colors` respeitados.
- [ ] Modo alto contraste do app (§4.2) testado.

**Leitores de tela e aparelhos reais**
- [ ] VoiceOver (iPhone) e TalkBack (Android) nas 7 telas do [05-telas.md](05-telas.md): ordem de leitura, rótulos, anúncio das confirmações.
- [ ] Android simples real (2–3 GB de RAM, Chrome) em 3G lento: primeira tela útil em < 4 s, rolagem sem engasgo.
- [ ] **Teste com pelo menos uma pessoa idosa da igreja**, sem ajuda, com 3 tarefas: "ache sua próxima escala", "ponha um lembrete", "aumente a letra". Anotar onde ela hesitou.
- [ ] Testes automatizados: axe (Playwright) em todas as rotas; screenshots nos 4 modos e em A/A++.

---

## 12. Diferenças em relação à versão anterior (resumo)
| Antes | Agora |
|---|---|
| Visual iOS 26 / Liquid Glass como identidade | Identidade "Pedra de Ajuda"; iOS só como base de usabilidade |
| Vidro em cards e conteúdo | Vidro só em navegação; conteúdo sempre sólido |
| Fonte do sistema + Inter, corpo 17 px | Literata + Atkinson Hyperlegible Next, corpo 18 px, ajuste A/A+/A++ |
| Neutros frios, escuro em preto | Neutros quentes (areia), creme no claro, verde-noite no escuro |
| Toque ≥ 44 px | Toque ≥ 48 px, linhas ≥ 56 px |
| Tab bar que encolhe (só ícones) | Tab bar fixa, ícone + rótulo sempre |
| Swipe com alternativa "quando possível" | Toda linha tem botão "Mais" visível |
| Molas com quique | Molas calmas, sem quique |
| Sem lema | Header com versículo em todas as telas, login, splash e exportações |
