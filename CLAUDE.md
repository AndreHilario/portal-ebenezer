# CLAUDE.md: portal-igreja

Portal PWA mobile-first, **white-label e multi-tenant**, para igrejas: área pública editável, escalas de ministérios (EBD, Culto Infantil, Louvor…) para membros e administração completa. Primeiro tenant: Igreja Presbiteriana Ebenézer Taubaté (IPE). Nome do produto **provisório**: está apenas em `config/product.ts`.

Leia antes de mudar algo relevante: `docs/00-visao.md` (glossário), `docs/02-arquitetura.md`, `docs/03-modelo-de-dados.md`, `docs/09-design-system.md`, `docs/10-modo-mock.md`.

## Stack
Next.js 15 (App Router) + TypeScript · Tailwind v4 + shadcn/ui customizado + Vaul + Motion + Lucide · Supabase (Postgres/RLS/Auth/Storage/pg_cron) · Zod + React Hook Form · next-intl · date-fns-tz + rrule · Schedule-X · Vitest, pgTAP, Playwright · pnpm · Vercel.

## Idioma
- **Interface em pt-BR**, sempre via `next-intl` (`src/messages/pt-BR.json`), nunca string solta em componente.
- **Código, nomes de arquivos, tabelas, commits e comentários em inglês.** Rotas públicas em pt-BR (`/contato`, `/app/agenda`) porque aparecem para o usuário.
- Docs em `docs/` em pt-BR.

## Regras de multi-tenant (inegociáveis)
1. Toda tabela de negócio tem `tenant_id uuid not null`, RLS **habilitada e forçada**, e índices começando por `tenant_id`.
2. Requisições de usuário usam o Supabase client **com o JWT do usuário**. `service_role` só em Edge Functions/cron, nunca em Server Actions.
3. O tenant vem de `getContext()` (resolvido no middleware). Nunca aceitar `tenant_id` vindo do cliente.
4. Toda migration com policy nova ou alterada precisa de: teste pgTAP + regra equivalente em `src/server/adapters/mock/policies.ts` + cenário em `tests/contract/`.
5. Storage sempre sob o prefixo `{tenant_id}/`.

## Regras de arquitetura
- Fluxo: UI → Server Action/RSC → `src/server/services/*` (Zod + `assertCan()` + regras) → `src/server/ports/*` → adaptador.
- **Só `src/server/container.ts` importa adaptadores** (lint `no-restricted-imports`). Componentes e services nunca importam `adapters/*`.
- Toda porta nova ganha **os dois adaptadores** (supabase e mock) no mesmo PR.
- Regra de negócio fica em `services/` ou `domain/` (puro e testável), nunca no adaptador.
- Usar o `Clock` injetado. Nunca `new Date()` direto em regra de negócio (o modo demo controla o tempo).
- Datas: armazenar em UTC (`timestamptz`) e exibir no fuso do tenant (`tenant.timezone`).
- Nenhuma dependência paga obrigatória; todo serviço externo atrás de uma porta (`docs/11-custos-e-escala.md`).

## Regras de tema e design ("Pedra de Ajuda", ver `docs/09-design-system.md`)
- **Header com logo + versículo-lema é obrigatório em todo layout** (público, membro, admin, login). O versículo é texto real (`figure`/`blockquote`/`cite`), lido uma vez pelo leitor de tela, **nunca truncado com "…"** (quebra linha). Lema, referência, leitura por extenso e versão vêm de `tenant.motto`; respeitar `motto.enabled = false`.
- **Tokens de tema sempre vindos do tenant.** Nenhuma cor, logo, nome de igreja, versículo ou URL de marca fixos no código; hex de marca só em fixtures, seed e docs. Componentes usam **papéis semânticos** (`bg-surface`, `text-2`, `--brand`, `--verse`), nunca tons crus (`verde-700`).
- O iOS é só base de usabilidade, não estilo. Vidro **só** em navegação (tab bar, header compacto, sheets); conteúdo sempre em superfície sólida. Todo vidro funciona em `glass-lite` e `glass-off`.
- Fontes: Literata (títulos/versículo) + Atkinson Hyperlegible Next (texto). Corpo ≥ 18 px em `rem` (respeita a fonte do sistema e o `--text-scale` A/A+/A++); nada abaixo de 15 px; peso ≥ 400.
- **Todo componente ou tela nova passa no checklist de acessibilidade** (`docs/09-design-system.md` §11): AA em tudo e AAA no texto principal nos 4 modos (claro, escuro, alto contraste); toque ≥ 48 px; ícone sempre com texto; nenhuma ação só por gesto; datas por extenso; feedback gentil sem erro técnico; funciona em 320 px × A++; `prefers-reduced-motion`/`-transparency`/`-contrast` respeitados.
- Linguagem simples e calorosa ("Minhas escalas", "Bom dia, Maria!"). Marcos "Até aqui" sem ranking nem competição.
- **Na dúvida entre beleza e legibilidade, escolher legibilidade** e registrar a troca (⚖️) no doc.

## Modo mock
- `pnpm dev:mock` roda tudo sem back-end (`DATA_SOURCE=mock`), com personas e senha `demo1234`.
- Dados falsos só pelo gerador em `src/mocks/fixtures/` (determinístico). Depois de mudar fixtures: `pnpm mock:seed-sql`.
- Nunca colocar dados reais de pessoas nas fixtures.

## Estado atual da implementação (dez/2026)
O código real diverge do plano em alguns pontos; **o código manda**:
- Next.js 16: o middleware é `src/proxy.ts`; `params`/`cookies()` são async. Docs em `node_modules/next/dist/docs`.
- npm (não pnpm). Strings da UI em pt-BR direto nos componentes (next-intl ainda não adotado).
- Só o adaptador mock existe (`src/server/adapters/mock`, persistido em `.mock-data/store.json`). `DATA_SOURCE=supabase` falha de propósito até o adaptador ser escrito.
- Porta única `Db` em `src/server/ports.ts`; services em `src/server/services/`; regras puras em `src/server/domain/`.
- SuperAdmin vem do `.env.local` (`SUPERADMIN_EMAIL/PASSWORD`), não do banco. Sessão = cookie HMAC (`SESSION_SECRET`).
- Personas de demonstração (membro/líder, senha `demo1234`) em `src/mocks/personas.ts`; botões "entrar como" em `/entrar` só com `DATA_SOURCE=mock`.
- Dados iniciais em `src/mocks/seed.ts` (IPE: Louvor, EBD, Diáconos de dez/2026).
- Ainda não feito: algoritmo de escala (adiado de propósito), adaptador Supabase, push, upload de imagens.
- Redesign "Pedra de Ajuda" implementado: componentes base em `src/components/ui/` (`Page` com header expandido/compacto, `MottoVerse`, `TabBar`, `TextSize`…), tokens em `src/app/globals.css`, paleta em `src/server/domain/theme.ts`. Preferências: cookies `pe-mode` e `pe-a11y` + `person.preferences`. Falta o teste com pessoas reais (roadmap passo 9).
- Espaço do ministério (`/app/ministerio/[slug]`): só para quem tem vínculo, líder ou admin (`canUseMinistrySpace`). Repertório do Louvor no código em `src/mocks/repertorio-ipe.ts` (recarregado a cada início; casa com as linhas de texto da escala por número do hinário ou título — `src/server/domain/music.ts`). Links do espaço (pasta de cifras no Drive) editáveis em Admin › Ministérios.
- Site público pensado para o visitante: foto da fachada, pontos de referência e "Como chegar" em passos (`src/components/public/Visit.tsx`), dados em `tenant.settings.arrival` (editável em Admin › Site; foto em `public/tenants/ipe/fachada.jpg`, também usada como `og:image`).
- `npm run dev` recarrega sozinho ao salvar, inclusive adaptadores e o repertório (`container.ts` guarda o container por módulo, não em `globalThis`; só os dados ficam globais em `store.ts`). Reiniciar só é preciso para mudanças em `.env.local` e `next.config.ts`; para voltar ao seed, `npm run reset-dados`. Campos do seed (lema, sobre, fachada, endereço, horários, redes) **seguem o código** enquanto ninguém os editar no admin (`followSeed` em `store.ts`); edição feita no app sempre vence.
- Mock: com `MOCK_NOW` em dez/2026 ainda não há escalas passadas; para ver o "Até aqui", use por exemplo `MOCK_NOW=2026-12-21T12:00:00-03:00`.
- Rode o Vitest pelo PowerShell (no Git Bash a caixa do caminho `/c/` quebra o config).

## Comandos
```bash
npm install
npm run dev              # http://localhost:3000 (modo mock)
npm run typecheck        # next typegen + tsc
npm test                 # Vitest (domínio, permissões, isolamento)
npm run test:e2e         # build + Playwright (porta 3200, dados em memória)
npm run reset-dados      # apaga .mock-data e volta ao seed
```

## Testes obrigatórios
Gerador de escala, detecção de conflitos, `can()`/permissões, isolamento entre tenants (pgTAP + contrato), `buildTheme()`/contraste, resolver de tenant e recorrência/fuso. PR que mexe nessas áreas sem teste não está pronto.

## Commits e branches
- **Conventional Commits** em inglês: `feat(schedules): add conflict detection`, `fix(tenant): ...`, `chore`, `docs`, `test`, `refactor`.
- Escopos comuns: `tenant`, `theme`, `ui`, `auth`, `schedules`, `people`, `ministries`, `cms`, `notifications`, `mock`, `db`, `infra`.
- Branches: `feat/<curto>`, `fix/<curto>`. PRs pequenos.

## Privacidade (LGPD)
Coletar o mínimo; consentimento registrado (`memberships.consent_at/version`); dados de menores só na Fase 3, em tabela separada com acesso restrito; nunca logar dados pessoais no Sentry (usar `beforeSend` para remover).
