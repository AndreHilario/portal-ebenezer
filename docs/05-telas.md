# 05 — Telas e rotas

Componentes, cores e regras de acessibilidade: [09-design-system.md](09-design-system.md). Todas as rotas são resolvidas dentro do tenant atual. **Toda tela tem o header com logo + versículo** ([§5 do design system](09-design-system.md#5-header-com-logo--versículo-obrigatório-em-todas-as-telas)): expandido no topo e compacto ao rolar.

Os wireframes abaixo têm ~36 colunas, o que equivale a um celular de 360 px no nível de texto "A". Em A++ ou em 320 px, os textos quebram linha (nunca são cortados) e os cards crescem para baixo.

Legenda: `⬭` = seixo (logo, avatar, marco) · `[ Botão ]` = botão com texto · `◉` = ícone de ministério · `›` = abre detalhe.

## 1. Mapa de rotas
```mermaid
flowchart LR
  subgraph Pública["Pública (abas: Início · Como chegar · Entrar)"]
    H["/"] --- C["/contato"] --- E["/eventos/[id]"] --- AV["/avisos"]
  end
  subgraph Auth
    EN["/entrar"] --- CV["/convite/[token]"] --- AG["/aguardando-aprovacao"] --- INS["/instalar"]
  end
  subgraph Membro["/app (abas: Início · Minhas escalas · Avisos · Perfil)"]
    A0["/app"] --- A1["/app/agenda"] --- A2["/app/escala/[id]"] --- A6["/app/avisos"] --- A5["/app/perfil"] --- A7["/app/gratidao/[periodo]"] --- A8["/app/notificacoes"]
  end
  subgraph Admin["/admin (abas: Painel · Escalas · Pessoas · Mais)"]
    D0["/admin"] --- D1["/admin/escalas"] --- D2["/admin/escalas/[id]"] --- D3["/admin/pessoas"] --- D5["/admin/ministerios"] --- D7["/admin/avisos"] --- D8["/admin/site"] --- D9["/admin/aparencia"] --- D11["/admin/auditoria"]
  end
```

**Mudanças de navegação em relação à versão anterior:**
- A aba "Agenda" virou **"Minhas escalas"** (linha do tempo + calendário). A rota continua `/app/agenda`, porque a URL não aparece para o usuário.
- A aba "Favoritos" saiu: favoritos viram um **filtro** ("Destacadas ⭐") dentro de Minhas escalas.
- **"Avisos"** virou aba. Era o que faltava a 1 toque, e são 4 abas no total.
- Notificações ficam no sino do header compacto (com número) e também dentro de Avisos.

Regra: **o que importa está a no máximo 2 toques do Início.** Próxima escala: 0 toques. Detalhe: 1. Lembrete: 2. Aumentar a letra: 2 (menu da conta no header → A/A+/A++).

---

## 2. Home pública (`/`): a vitrine para quem vai visitar
Foco: quem nunca veio. A pessoa precisa **reconhecer a igreja na rua** e saber **quando** vir. Conceito: as "pedras de ajuda" (Ebenézer) marcam o caminho; os passos são pedras numeradas.
```
┌────────────────────────────────────┐
│▓ ⬭⬭ Igreja Presbiteriana  [☾][👤]▓│  header expandido + versículo
│▓ “Até aqui o Senhor nos ajudou.”  ▓│
├────────────────────────────────────┤
│ ╭──────────────────────────────╮░  │  foto da fachada em seixo, com
│ │ (📍 É aqui!)   [fachada]     │░  │  "pedra" ocre deslocada atrás
│ ╰──╭───────────────────────────╮╯  │
│    │ VENHA NOS VISITAR         │   │  card sólido sobreposto à foto
│    │ Que bom ter *você* aqui!  │   │  Literata display, "você" itálico ocre
│    │ Somos uma igreja…  (lede) │   │  Literata no texto de abertura
│    │ ┌ Próximo encontro·amanhã┐│   │
│    │ │ Domingo, 6 de dezembro ││   │
│    │ │ às 9h · EBD / às 18h   ││   │
│    │ └────────────────────────┘│   │
│    │ [ ➤ Como chegar ]         │   │
│    │ [ 💬 Avisar que vou ]     │   │  só se houver WhatsApp
│    ╰───────────────────────────╯   │
│ Chegando, procure por              │
│ ① Prédio verde com o nome…         │  pedras numeradas (pontos de
│ ② Próximo ao AME e ao Parque Municipal - SEDES   │  referência, editáveis no admin)
│ Ver o mapa e o endereço ›          │
│ Nossos horários                    │
│ ┌ Domingo (próximo)  (9h EBD)(18h)┐│  dia em Literata, horários em pílulas
│ Avisos · Assista e ouça · Redes    │
│ ┌ Já faz parte da igreja? ›──────┐ │  convite discreto à área do membro
└────────────────────────────────────┘
```
- O título visual "Que bom ter você aqui!" é `aria-hidden`; o `h1` (só para leitor de tela) tem o mesmo texto, lido uma vez.
- Foto, texto alternativo e pontos de referência vêm de `tenant.settings.arrival` (Admin › Site › "Fachada"). Sem foto, o card do convite aparece sozinho.
- A foto da fachada também é a imagem de compartilhamento (`og:image`): o link no WhatsApp já mostra a frente da igreja.
- O "Próximo encontro" é calculado dos compromissos fixos no fuso da igreja ("hoje", "amanhã"), com as regras de repetição de `src/server/domain/worship.ts`: semanal, n-ésimo dia do mês (ex.: 1ª terça) e n-ésimo só nos meses com 5 daquele dia (ex.: ceia no 3º domingo). Um compromisso mensal no mesmo horário de um semanal o substitui naquele dia (a ceia das 9h no lugar da EBD das 9h).
- Em "Nossos horários", cada compromisso especial mostra a regra por extenso e a próxima data; observação ("Na igreja") e tema atual ("Tema: …", editável em Admin › Site) aparecem abaixo.

## 3. Como chegar (`/contato`): passo a passo
```
│ Como chegar                        │
│ Em poucos passos você chega até nós│  lede
│ ① O endereço                       │  mapa (carrega ao tocar), endereço,
│   [Google Maps] [Waze] [Copiar]    │  botões grandes
│ ② Procure esta fachada             │  foto + "Pontos para reconhecer"
│ ③ Ficou em dúvida? Fale com a gente│  WhatsApp / telefone / e-mail
│ Mande uma mensagem (formulário)    │
│ Redes e mídias                     │
```
- O mapa já aparece como **prévia** (iframe do Google Maps, sem chave), mas "parado" (`pointer-events: none`): não prende o dedo na rolagem da página. Tocar nele abre o **mapa grande** numa sheet, que pode ser arrastado, com "Traçar rota" e "Ir pelo Waze". Com "economia de dados" ligada no aparelho, aparece um cartão leve e o mapa só carrega se a pessoa pedir.
- Os passos são `h2` com "Passo n:" para o leitor de tela; o número em pedra é decorativo.
- Depois de enviar a mensagem: "Recebemos sua mensagem 🙏 Alguém da igreja vai responder em breve." Pedido de oração não exige e-mail.

## 4. Login (`/entrar`)
```
┌────────────────────────────────────┐
│▓          ⬭⬭⬭ (logo grande)       ▓│
│▓ “Até aqui o Senhor nos ajudou.”  ▓│  versão "login", centralizada
│▓  1 SAMUEL 7.12 · NAA             ▓│
├────────────────────────────────────┤
│ Entrar na área do membro           │
│ Seu e-mail                         │
│ [______________________________]   │  teclado de e-mail
│ [ Receber código por e-mail ]      │  principal: código de 6 dígitos
│ ───────────── ou ─────────────     │
│ [ G  Entrar com Google ]           │
│ [ 🔑 Entrar com senha ]            │  secundário (quem já tem)
│                                    │
│ Primeira vez? Peça o convite ao    │
│ líder do seu ministério.           │
└────────────────────────────────────┘
        ↓ depois de pedir o código
┌────────────────────────────────────┐
│ Enviamos um código para            │
│ maria@email.com                    │
│ [ 4 ][ 7 ][ 1 ][ 9 ][ 0 ][ 2 ]     │  campos grandes, autocomplete
│ [ Entrar ]                         │  one-time-code
│ Não chegou? [ Enviar de novo ]     │  liberado após 30 s
│ [ Usar outro e-mail ]              │
└────────────────────────────────────┘
```
**Avaliação dos métodos** (decisão em [07-roadmap.md](07-roadmap.md)):

| Método | Para quem | Custo | Recomendação |
|---|---|---|---|
| **Código de 6 dígitos por e-mail** (OTP do Supabase) | Todos, principalmente idosos | Grátis (e-mail transacional) | ✅ **Principal.** Melhor que o link mágico: o link abre no navegador, não no app instalado (PWA), e confunde quem usa pouco o celular |
| Link mágico por e-mail | Quem prefere tocar no link | Grátis | ✅ Vem junto, no mesmo e-mail do código |
| Google | Adolescentes, pais jovens | Grátis | ✅ |
| Senha | Quem já tem | Grátis | ✅ Secundário, nunca o único caminho |
| Código por WhatsApp/SMS | Quem não usa e-mail (comum entre idosos) | **Pago por mensagem** (Twilio/Meta) | ⏳ Decisão sua: fica atrás da porta `OtpSender`, desligado no plano gratuito |
| Apple | Usuários de iPhone | **Conta Apple Developer, US$ 99/ano** | ⏳ Decisão sua; não é necessário no PWA |
| **Entrada assistida** | Quem não consegue sozinho | Grátis | ✅ O líder abre a pessoa no admin e mostra um **QR code de entrada** (válido por 10 min); a pessoa aponta a câmera e já entra no próprio celular |

A sessão dura 60 dias e é renovada ao usar o app: ninguém deve precisar entrar de novo toda semana.

## 5. Início do membro (`/app`)
```
┌────────────────────────────────────┐
│▓ ⬭⬭ Igreja Presbiteriana  [🔔 2]  ▓│  sino com número + texto lido
│▓ ⬭⬭ Ebenézer Taubaté  [(M) Miguel ˅]▓│
│▓ “Até aqui o Senhor nos ajudou.”  ▓│
│▓  1 SAMUEL 7.12 · NAA             ▓│
├────────────────────────────────────┤
│ Bom dia, Maria!                    │  display; saudação por horário
│ Domingo você está na Sala 3 da     │  frase pastoral gerada da
│ EBD 🙌                             │  próxima escala
│ ╭─ SUA PRÓXIMA ESCALA ───────────╮ │  NextDutyCard em seixo, grande
│ │ ◉ EBD · Adolescentes           │ │  ícone + nome do ministério
│ │ Domingo, 14 de dezembro        │ │  title1
│ │ às 9h · Sala 3                 │ │
│ │ Você é: Professora             │ │
│ │ Com você: ⬭Ana ⬭João +1        │ │
│ │ [ Ver detalhes › ]             │ │
│ │ [ 🔔 Lembrete ativo ] [ ⭐ Destacar ]│ │  2 botões com texto
│ ╰────────────────────────────────╯ │
│ Depois disso                       │
│ ┌────────────────────────────────┐ │
│ │ ◉ Louvor · Domingo, 21 de dez. │ │
│ │   Violão, às 18h             › │ │
│ │ ◉ EBD · Domingo, 28 de dez.    │ │
│ │   Professora, às 9h          › │ │
│ └────────────────────────────────┘ │
│ [ Ver todas as minhas escalas › ]  │
│ Avisos do seu ministério           │
│ ┌────────────────────────────────┐ │
│ │ ◉ EBD: Lição 12 já disponível› │ │
│ └────────────────────────────────┘ │
│ ╭ ⬭⬭⬭ Até aqui: 12 domingos ────╮ │  marco discreto (não ranking)
│ │ servindo este ano. [ Ver › ]   │ │
│ ╰────────────────────────────────╯ │
├────────────────────────────────────┤
│(⌂ Início)(📅 Minhas escalas)(📣 Avisos)(👤 Perfil)│
└────────────────────────────────────┘
```
- Sem escala futura: estado vazio com ilustração (mesa de EBD com uma cadeira vazia) e a frase "Você ainda não tem escala marcada. Quando o líder publicar, ela aparece aqui 🙂", com o botão "Falar com o líder" (WhatsApp).
- Hoje é dia de escala: o card ganha a faixa "É hoje! às 9h", e a frase muda para "Bom dia, Maria! Hoje você está na Sala 3 🙌".

## 6. Minhas escalas (`/app/agenda`)
```
┌────────────────────────────────────┐
│ ⬭ “Até aqui o Senhor nos ajudou.”  │  header compacto
│   1Sm 7.12 · Minhas escalas   [(M)] │
├────────────────────────────────────┤
│ Minhas escalas                     │
│ ( Linha do tempo ) ( Calendário )  │  segmented
│ ( Todas ) ( ⭐ Destacadas )        │  chips de filtro
│                                    │
│ PRÓXIMAS                           │
│ ○─ Dom, 14 de dez · 9h             │  ○ = pedra vazia (a cumprir)
│ │  ◉ EBD · Professora · Sala 3   › │
│ ○─ Dom, 21 de dez · 18h            │
│ │  ◉ Louvor · Violão             › │
│ │                                  │
│ ── ATÉ AQUI ────────────────────── │  divisor com o lema
│ ●─ Dom, 7 de dez · 9h              │  ● = pedra marcada (cumprida)
│ │  ◉ EBD · Professora            › │
│ ●─ Dom, 30 de nov · 18h            │
│ │  ◉ Louvor · Violão               │
│ ╭ Novembro: 4 domingos servindo ─╮ │  "capítulo" do mês, com
│ │ ⬭⬭⬭⬭  [ Ver gratidão › ]      │ │  pedras empilhadas
│ ╰────────────────────────────────╯ │
│ [ Mostrar meses anteriores ]       │  sem rolagem infinita
└────────────────────────────────────┘
          (Calendário)
┌────────────────────────────────────┐
│ ‹ Novembro   Dezembro 2026  Janeiro ›│  botões com o nome do mês
│  D   S   T   Q   Q   S   S         │
│              1   2   3   4   5     │
│  6   7   8   9  10  11  12         │
│ (◉)                                │  marcador = ícone do ministério
│ 13  14  15  16  17  18  19         │  dentro de seixo colorido
│     ◉◉                             │
│ …                                  │
│ Legenda: ◉ EBD  ◉ Louvor           │  sempre em texto
│ ┌ Domingo, 14 de dezembro ───────┐ │  ao tocar no dia: lista
│ │ ◉ EBD · Professora · 9h      › │ │  embaixo (sem sheet)
│ │ ◉ Louvor · Violão · 18h      › │ │
│ └────────────────────────────────┘ │
│ [ 📅 Colocar no calendário do celular ]│  feed .ics
└────────────────────────────────────┘
```
- **Pedra marcada:** um serviço passado de escala publicada conta como cumprido. Na Fase 2, quando houver confirmação de presença, conta só quem confirmou ou não foi marcado como falta.
- **Gratidão** (`/app/gratidao/2026-12` e `/app/gratidao/2026`): tela cheia com pedras empilhadas (uma por serviço), o versículo grande, a frase "Até aqui o Senhor te ajudou a servir 12 domingos em 2026", os ministérios em que a pessoa serviu e um agradecimento do líder (texto opcional). Botões "Compartilhar imagem" e "Voltar". **Nunca compara com outras pessoas.**

## 7. Detalhe da escala (`/app/escala/[scheduleId]/[columnId]`)
```
┌────────────────────────────────────┐
│ ‹ Início  ⬭ “Até aqui nos ajudou   │  voltar com nome do destino
│            o Senhor.” 1Sm 7.12     │  (versículo quebrou em 2 linhas:
├────────────────────────────────────┤   comportamento previsto)
│ ◉ EBD · Adolescentes               │
│ Domingo, 14 de dezembro            │  display
│ às 9h · amanhã                     │
│ ┌ ONDE ──────────────────────────┐ │
│ │ Sala 3 (1º andar)              │ │
│ └────────────────────────────────┘ │
│ ┌ SUA FUNÇÃO ────────────────────┐ │
│ │ Professora                     │ │
│ └────────────────────────────────┘ │
│ [ ⭐ Destacar ] [ 🔔 Lembrete ]     │  2 botões grandes com texto
│ [ ↗ Compartilhar ]                 │
│ Quem serve com você                │
│ ┌────────────────────────────────┐ │
│ │ ⬭ Ana Souza · Professora       │ │  foto em seixo
│ │ ⬭ João Lima · Professor        │ │
│ │ ⬭ Convidado: Pr. Marcelo       │ │
│ └────────────────────────────────┘ │
│ Material                           │
│ ┌────────────────────────────────┐ │
│ │ 📄 Lição 12: A pedra de ajuda › │ │
│ └────────────────────────────────┘ │
│ Líder: Pedro  [ 💬 WhatsApp ]      │
│ Observações: Ceia no culto da noite│
└────────────────────────────────────┘
```
- O lembrete abre uma sheet com as opções em frase ("Na véspera, às 19h" / "2 horas antes" / "Os dois") e o botão "Pronto". A confirmação diz: "Combinado! Vamos te lembrar no sábado às 19h 🔔".
- Compartilhar gera texto com data por extenso e o lema no final.

## 8. Admin: quadro de escala de uma categoria (pessoas × datas)
Exemplo: **EBD › Adolescentes, dezembro** (4 professores + convidados).

**Celular** (pessoas nas linhas, domingos nas colunas; rola na horizontal **dentro** do quadro, a página não):
```
┌────────────────────────────────────┐
│ ‹ Escalas ⬭ “Até aqui nos ajudou o │
│            Senhor.” 1Sm 7.12       │
├────────────────────────────────────┤
│ EBD · Adolescentes                 │
│ Dezembro de 2026 · Rascunho        │
│ ▓▓▓▓▓▓▓▓░░ 8 de 10 vagas           │  progresso em texto também
│ ( Por data ) ( Por pessoa ) ( Tabela )│
│                                    │
│ Por pessoa        6/12 13/12 20/12 27/12│ cabeçalho fixo
│ ⬭ Ana     ·2/mês   ✓    ·    ✓    ·  │  ✓ = escalada
│ ⬭ João    ·1/mês   ·    ✓    ·    ·  │
│ ⬭ Marta   ·2/mês   ✓    ·    ·    ✓  │
│ ⬭ Lucas   ·1/mês   ·    ·    ✓    ⚠  │  ⚠ = conflito (texto ao tocar)
│ + Convidado        ·    ✓    ·    ·  │
│   (Pr. Marcelo)                    │
│ Faltam: 27/12 precisa de 1 professor│ resumo em frase
│ [ + Pôr alguém numa data ]         │  alternativa ao toque na célula
│ [ Publicar e avisar a equipe ]     │  primário, largura total
└────────────────────────────────────┘
```
- Tocar numa célula abre a sheet "Domingo, 13 de dezembro · Adolescentes", com a lista de professores (quem já está no mês aparece com a contagem), o campo "Convidado (nome livre)" e o botão "Pronto".
- ⚠ conflito: "Lucas também está no Louvor às 9h neste dia". É um aviso, não bloqueia.
- Publicar: a sheet mostra o que mudou e quem será avisado, e o botão "Publicar e avisar 5 pessoas".
- **Desktop:** a mesma grade em largura total, com o painel lateral "Disponíveis" e arrastar e soltar (sempre com a alternativa de tocar/clicar).

## 9. Demais telas (conteúdo e regras; layout segue os padrões acima)

### Membro
| Rota | O que mostra | Ações |
|---|---|---|
| `/app/avisos` | Avisos para mim (igreja e meus ministérios) + notificações | Marcar como lidos ("Marcar todos como lidos") |
| `/app/perfil` | Nome, foto, telefone; **Tamanho do texto (A/A+/A++)**; **Claro/Escuro/Automático**; **Alto contraste**; **Menos movimento**; lembretes padrão; meus ministérios e funções (leitura); link do calendário; sair | Cada preferência salva na hora, com confirmação "Salvo ✓" |
| `/app/gratidao/[periodo]` | Tela de gratidão (§6) | Compartilhar imagem |

### Autenticação
| Rota | Conteúdo |
|---|---|
| `/convite/[token]` | "A Igreja X convidou você!", nome pré-preenchido, e-mail, código (sem senha obrigatória), consentimento LGPD em linguagem simples |
| `/aguardando-aprovacao` | "Recebemos seu pedido 🙏 O líder vai aprovar em breve." |
| `/instalar` | Passo a passo com figuras para iPhone e Android, "Por que instalar: para receber lembretes" |

### Admin
| Rota | O que mostra |
|---|---|
| `/admin` Painel | Escalas do mês com progresso em texto e barra; o que falta, em frases ("EBD Adolescentes: falta 1 professor em 27/12"); conflitos; mensagens novas |
| `/admin/escalas` | Escalas por ministério e mês; "Nova escala" (em branco ou copiando o mês anterior) |
| `/admin/pessoas` · `/[id]` | Busca; cadastro; convite (link, WhatsApp, **QR de entrada assistida**); papéis; ministérios e funções |
| `/admin/ministerios` · `/[id]` | Ministérios, salas/equipes, funções, modelo da escala; **cor e ícone** com validação de contraste |
| `/admin/avisos` | Avisos com público-alvo |
| `/admin/site` | Textos da home, horários, endereço, redes |
| `/admin/aparencia` | Cores, direção visual, fontes, **lema/versículo** (texto, referência, leitura por extenso, versão, ligado/desligado, em exportações), logo, marca d'água, textura; **prévia ao vivo** do header (expandido/compacto, 320/390 px, claro/escuro/alto contraste) + tabela de contraste |
| `/admin/auditoria` | Histórico de alterações |

### Plataforma (super admin)
| Rota | Conteúdo |
|---|---|
| `/platform` | Igrejas (tenants), status, uso vs. limites |

## 10. Modo demonstração (`DATA_SOURCE=mock`)
- `/entrar` mostra "Modo demonstração · entrar como" com as personas (membro, membro em 2 ministérios, líder) e a senha `demo1234`.
- Planejado para o redesign: uma persona "idosa" já com texto em A++ e alto contraste, para testar o layout com um toque.
