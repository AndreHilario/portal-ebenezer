# 07 — Roadmap

Esforço relativo: **P** (dias) · **M** (1–2 semanas) · **G** (3+ semanas), para 1 dev part-time com o Claude Code.

## Estado atual (dez/2026)
Já existe um protótipo navegável em **modo mock**: área pública, login (SuperAdmin pelo `.env`, personas de demonstração, convites), área do membro, admin completo de escalas manuais (Louvor, EBD, Diáconos de dez/2026), claro/escuro por usuário, testes unitários e E2E. Ainda **não** existe: adaptador Supabase, push, upload de imagens, algoritmo de escala (adiado de propósito). O redesign "Pedra de Ajuda" (direção Memorial, Literata + Atkinson, versículo na NAA) **está implementado** (passos 1 a 8 abaixo); falta o passo 9, o teste com pessoas reais.

## Redesign "Pedra de Ajuda" (M) — ✅ passos 1–8 feitos (dez/2026)
Feito em cima do protótipo existente, na ordem abaixo. Cada passo termina com testes passando e screenshots em claro/escuro/alto contraste × A/A++ × 320/390 px.

Decisões tomadas na implementação (podem ser revistas):
- Header compacto com 2ª linha "1Sm 7.12 · nome da tela"; tabs do membro **Início · Escalas · Avisos · Perfil** (Favoritos virou o filtro "Destacadas" em Minhas escalas; Notificações entrou em Avisos; as URLs antigas redirecionam).
- "Pedra marcada" = cada escala **publicada** cuja data já passou. Sem marcação de presença por enquanto.
- O texto do WhatsApp termina com o versículo quando `motto.showInExports`.
- ⚖️ Rótulo da tab bar limitado a ~17 px em 320 px × A++ (em vez de 19,5 px) para nunca quebrar no meio da palavra.
- Com o `loading.tsx` global a resposta já está em streaming quando `notFound()` roda, então páginas negadas mostram "Página não encontrada" com status HTTP 200 (+ `noindex`). Não vaza dado; o E2E confere o conteúdo, não o status.
- Login por WhatsApp/SMS e Apple: não decidido, não implementado.

1. ✅ **Tokens e paleta** (P): novas escalas (verde, areia, ocre, terracota) e verde-noite em `buildTheme()`; papéis semânticos dos 4 modos (claro, escuro e alto contraste dos dois); testes de contraste (AAA no texto principal) para a IPE e para cores-limite.
2. ✅ **Fontes** (P): trocar Fraunces + Inter por **Literata + Atkinson Hyperlegible Next** (`next/font`, subset latin, swap); nova escala tipográfica com corpo de 18 px; confirmar `tnum` da Atkinson.
3. ✅ **Texto ajustável A / A+ / A++** (P): `--text-scale` no `<html>`, cookie + preferência na conta (`person.preferences.textScale`), controle no Perfil e no menu da conta do header; teste E2E de 320 px × A++ sem rolagem horizontal.
4. ✅ **Header logo + versículo** (M): `tenant.motto` no modelo (mock + seed da IPE); `AppHeader` + `MottoVerse` expandido/compacto em **todos os layouts** (público, membro, admin, login); quebra em 2 linhas sem reticências; skip link; testes (presença do versículo em todas as rotas, leitura acessível, `motto.enabled = false`).
5. ✅ **Componentes base** (M): mover `src/components/ios/` → `src/components/ui/`; tab bar fixa com rótulos, botões 52 px com ícone + texto, linhas ≥ 56 px, ações sempre em botões visíveis (nenhuma só por gesto), seixos, vidro só na navegação.
6. ✅ **Telas** (M): Início do membro (saudação pastoral + próxima escala grande), Minhas escalas (linha do tempo "Até aqui" + calendário com ícones), detalhe, home pública com "Próximo culto", contato, login com o versículo, quadro do admin "Por pessoa".
7. ✅ **Alto contraste e preferências** (P): `high_contrast`, menos movimento, menos transparência no Perfil.
8. ✅ **Admin › Aparência** (P): campos do lema e da direção visual, prévia ao vivo do header e tabela de contraste.
9. ⏳ **Teste com pessoas** (P): VoiceOver, TalkBack, um Android simples real e uma pessoa idosa da igreja (checklist do [09 §11](09-design-system.md#11-checklist-de-acessibilidade-todo-componente-e-toda-tela-nova)).

**Pronto quando:** o versículo aparece em todas as telas; o axe não aponta erro em nenhuma rota; os screenshots nos 4 modos × A/A++ × 320/390 px não mostram corte nem sobreposição; a pessoa idosa conclui as 3 tarefas sozinha.

Depois do redesign, a ordem segue: login fácil (código por e-mail, Google, entrada assistida por QR) → adaptador Supabase (Fase 1) → push.

## Espaço do Louvor — ✅ feito (dez/2026)
Página só para quem serve no ministério (`/app/ministerio/louvor`), acessível pelo Início, pelo detalhe da escala ("Ouvir, tom e cifras") e pelo Perfil:
- **Setlist do culto** montado sozinho a partir das linhas "Cântico/Hino" da escala, casado com o catálogo (número do hinário ou título, sem acento); manhã (EBD) e noite (culto); escolha de data; "Você toca: …".
- **Ouvir em sequência**: fila do YouTube com as músicas do dia (quando houver links); cada música com player embutido (YouTube, Spotify, áudio de ensaio no Drive) que só carrega ao tocar. Sem link: busca no YouTube/Spotify/Cifra Club.
- **Tom e capotraste** sugerido para violão; **metrônomo** (Web Audio) quando há BPM.
- **Quem serve neste dia** compacto (manhã e noite iguais viram uma linha).
- **Cifras**: pasta do Drive (abrir ou ver a lista dentro do app); links editáveis em Admin › Ministérios › Espaço do ministério.
- **Repertório completo** com busca (título, número, artista), etiquetas e "próxima/última vez na escala".
- Catálogo em `src/mocks/repertorio-ipe.ts` (código é a fonte da verdade no mock). No Supabase vira a tabela `songs` (por ministério, com RLS por vínculo) e uma tela de cadastro no admin.
- ✅ **Cifra no tom da igreja**: cifra em texto no catálogo (`chords`, `chordsKey`), colada como vem do Cifra Club ou com `[G]` no meio da letra; abre transposta para o `key` da música, com meio tom ±, capotraste (formas fáceis) e tamanho da letra. Palavras nunca são partidas (funciona em 320 px × A++). Regras puras em `src/server/domain/chords.ts`.
- ✅ **Modo palco** (`/app/ministerio/louvor/palco`): uma música por vez, letra grande, tela cheia, tela sempre acesa (Wake Lock) e troca por botões ou teclado/pedal Bluetooth (setas, PageUp/PageDown). ⚖️ Fora da tela cheia o header com o versículo continua visível (regra do layout); em tela cheia só o palco aparece.
- ✅ **Sugerir música**: quem serve sugere (do catálogo ou nova, com link e data); o líder recebe aviso, vê "Sugestões da equipe" e marca "Vou usar" / "Agora não"; quem sugeriu é avisado quando a música entra.
- Decidido não fazer: "já ensaiei".

## Fase 0: Fundação e demo navegável (M) — ✅ feita (em modo mock)
**Plano original da Fase 0** (mantido como histórico):
1. Criar o projeto: Next.js 15 + TS + pnpm + Tailwind v4 + shadcn/ui + Vaul + Motion + Lucide + next-intl + Zod; ESLint (com `no-restricted-imports` para adaptadores), Prettier, Vitest, Playwright; `src/env.ts`; `config/product.ts` com o nome `portal-igreja`.
2. **Modo mock** (versão mínima): `DATA_SOURCE=mock`, `container.ts`, portas `TenantRepo`, `CmsRepo`, `EventRepo`, `ScheduleRepo` (leitura), `AuthProvider` mock com seletor de persona, `Clock`; fixtures determinísticas da IPE + 2 igrejas fictícias.
3. **Resolver de tenant** (domínio → subdomínio → `DEFAULT_TENANT_SLUG` → `/t/slug`) no middleware.
4. **Tema do tenant IPE**: primária `#005B40`, branco, logo e banner (URLs do Linktree copiadas para `public/mock/ipe/`), `buildTheme()` com escala OKLCH e checagem AA.
5. **Layout base iOS 26**: tab bar flutuante de vidro, LargeTitleHeader, Sheet com detents, InsetGroupedList, GlassCard, CapsuleButton; níveis de vidro com degradação.
6. **Telas públicas**: Home e Localização/Contato com dados de exemplo; manifest e ícones dinâmicos (PWA instalável).
7. Bônus: tela `/app` "Minhas próximas escalas" somente leitura, com dados mock, para a primeira apresentação.
8. Deploy de preview na Vercel (Hobby) em modo mock.

**Pronto quando:** abre no celular, instala como PWA com o ícone e as cores da IPE; `ipe.localhost` e `demo2.localhost` mostram marcas diferentes; Lighthouse mobile ≥ 90 em performance e acessibilidade; testes unitários do tema/contraste e do resolver de tenant passam.

## Fase 1: MVP (G)
- Supabase: migrations, RLS, custom access token hook, `seed.sql` gerado das fixtures; adaptadores Supabase para as portas da Fase 0 + **suíte de contrato** no CI.
- Auth: **código de 6 dígitos por e-mail** (principal) + link mágico no mesmo e-mail, Google, senha opcional, **entrada assistida por QR**; **convite (link/QR/e-mail) + aprovação**. Código por WhatsApp/SMS e Apple dependem de decisão (custo).
- Admin: pessoas, ministérios, categorias (1 nível na UI, árvore no schema), funções, qualificações, vínculos, modelos recorrentes (materialização de eventos), **quadro de escala manual**, **detecção de conflitos**, rascunho → publicação, **duplicar mês anterior**, **texto para WhatsApp**.
- Membro: próximas escalas, Minhas escalas (linha do tempo + calendário), detalhe com equipe e material, ⭐ destacar, 🔔 lembretes, preferências de acessibilidade, **feed .ics**, modo escuro, offline básico.
- Telas de gratidão (mês/ano) a partir dos marcos "Até aqui".
- Push: VAPID + `notification_jobs` + `pg_cron` + Edge Function; onboarding de instalação no iOS; fallback de e-mail (Resend).
- CMS: home, contato, avisos segmentados; aparência (tema).
- LGPD mínimo: consentimento no cadastro, política de privacidade, `audit_log` por trigger.
- Infra gratuita: keep-alive, backup semanal, Sentry.

**Pronto quando:** a IPE usa em produção para EBD, Culto Infantil e Louvor por 1 mês; ≥ 70% dos voluntários ativos com o app instalado; 0 vazamento entre tenants nos testes; os líderes montam o mês em < 30 min.

## Fase 2: Escala inteligente e operação (G)
- **Gerador automático** ([06-algoritmo-escala.md](06-algoritmo-escala.md)).
- Membro informa **indisponibilidade**; **pedido de troca** com aprovação do líder; **confirmação de presença** ("confirmo / não posso").
- Exportar **PDF e imagem** (story/feed) da escala.
- Relatórios (cobertura, sobrecarga, frequência), UI de auditoria, importação de CSV.
- Categorias em árvore na UI; líder de categoria.
- LGPD: exportar meus dados e pedir exclusão.

**Pronto quando:** a geração automática é aceita com ≤ 20% de ajustes manuais; trocas resolvidas pelo app, sem WhatsApp.

## Fase 3: Ministérios ricos (M–G)
- **Louvor**: repertório (cifra/link, tom por vocalista) ligado à escala.
- **EBD**: lições e materiais por sala e por data.
- **Check-in infantil**: etiqueta + código de retirada, dados de menores com consentimento do responsável e acesso restrito.
- Aniversariantes, pedidos de oração (moderados), mural.
- Integrações: Google Calendar (sync bidirecional opcional), WhatsApp (API oficial — custo por mensagem, avaliar), e-mail transacional mais rico.

## Fase SaaS: multi-igreja comercial (G)
- Onboarding self-service (criar igreja, escolher subdomínio, cor e logo, convidar admins).
- Planos e cobrança (**Asaas** ou **Stripe** — Pix e boleto são decisivos no Brasil; Asaas tende a ser mais simples), `tenant_limits` por plano, trial.
- Domínio próprio self-service (Vercel Domains API + verificação).
- Upgrade de infra: Vercel Pro (uso comercial) ou Cloudflare Workers; Supabase Pro.
- App nativo (**Capacitor**, reaproveitando o PWA) **só se** o push no iOS ou a publicação na loja virar requisito.
- Termos de uso, DPA para as igrejas (a igreja é a controladora e a plataforma a operadora), DPO.

## Onde entra cada ideia do roadmap futuro
| Ideia | Fase |
|---|---|
| Indisponibilidade + troca com aprovação | 2 |
| Confirmação de presença | 2 |
| Check-in de crianças | 3 |
| Repertório do louvor | 3 |
| Lições e materiais da EBD | 3 (o campo `materials` já existe na Fase 1) |
| Aniversariantes, oração, mural | 3 |
| WhatsApp, Google Calendar, e-mail | .ics na 1; e-mail na 1; Google Calendar e WhatsApp na 3 |
| Onboarding self-service, planos, cobrança | SaaS |
| App nativo | SaaS (condicional) |
| LGPD (consentimento → exportação/exclusão → menores) | 1 → 2 → 3 |

## Checklist de cobertura do pedido original
- [x] Área pública editável → 05, 03 (`cms_blocks`)
- [x] Área do membro (visualizar, favoritar, lembrete) → 05, 02
- [x] Categorias, ministérios, funções, vínculos, eventos, modelos, escalas → 03
- [x] Admin (usuários, convites, RBAC, CRUDs, quadro, gerador, conflitos, publicação, exportação, duplicar, relatórios, auditoria, CMS, white-label) → 04, 05, 06
- [x] Multi-tenant com RLS e resolução por domínio → 02, 03
- [x] PWA, Web Push e limitações do iOS → 02
- [x] Fuso e i18n → 01, 03
- [x] Acessibilidade e performance → 09
- [x] Custo baixo → gratuito → 11
- [x] LGPD → 03, 07, 08
- [x] Testes nas regras críticas → 04, 06, 10
- [x] Design system "Pedra de Ajuda" (iOS só como base de usabilidade), versículo no header, acessibilidade para todas as idades → 09, 05
- [x] Modo mock → 10
- [x] Nomes → 00
