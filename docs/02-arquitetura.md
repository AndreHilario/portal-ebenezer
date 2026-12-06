# 02 — Arquitetura

## 1. Visão geral

```mermaid
flowchart TB
  subgraph Client["Celular / navegador (PWA)"]
    UI["UI React (RSC + Client Components)<br/>tema do tenant via CSS vars"]
    SW["Service Worker (Serwist)<br/>cache offline + push"]
  end

  subgraph Edge["Vercel Edge"]
    MW["middleware.ts<br/>resolve tenant (domínio → subdomínio → DEFAULT_TENANT_SLUG → /t/slug)<br/>renova sessão"]
  end

  subgraph App["Next.js (Node runtime)"]
    RSC["Server Components / Route Handlers<br/>(.ics, manifest, icon, health)"]
    SA["Server Actions"]
    SVC["services/ (regras de negócio + RBAC + Zod)"]
    PORTS["ports/ (interfaces)"]
    CONT["container.ts (escolhe adaptadores por env)"]
  end

  subgraph Adapters["Adaptadores"]
    SUPA["supabase/* (JWT do usuário → RLS)"]
    MOCK["mock/* (store em memória + policies espelhando RLS)"]
  end

  subgraph Supabase["Supabase"]
    AUTH["Auth (magic link, senha, Google)<br/>custom access token hook → claims"]
    PG[("Postgres + RLS<br/>tenant_id em toda tabela")]
    ST["Storage (bucket por prefixo tenant_id/)"]
    CRON["pg_cron (1/min)"]
    EF["Edge Function send-notifications"]
  end

  EXT["Push services (Apple/Google/Mozilla)<br/>Resend (e-mail)<br/>Sentry"]

  UI --> MW --> RSC & SA
  RSC & SA --> SVC --> PORTS
  CONT -. injeta .-> PORTS
  PORTS --> SUPA & MOCK
  SUPA --> AUTH & PG & ST
  CRON --> EF --> PG
  EF --> EXT
  SW <-- push --> EXT
```

### Fluxo de uma requisição
1. O `middleware.ts` lê o `Host` e resolve o tenant (cache em memória/edge de `domain → tenant_id`), grava `x-tenant-id` e `x-tenant-slug` nos headers e renova o cookie de sessão do Supabase.
2. O Server Component/Action chama `getContext()`, que devolve `{ tenant, user, roles, scopes, clock }` a partir dos headers e da sessão.
3. O **service** valida a entrada (Zod), checa a permissão (`can(ctx, action, scope)`) e chama as **portas**.
4. O **adaptador Supabase** usa um client com **o JWT do usuário**, então a RLS se aplica. A `service_role` só é usada em jobs internos (Edge Functions, cron) e nunca dentro de uma requisição de usuário.
5. O **adaptador mock** aplica as mesmas regras via `mock/policies.ts`.

## 2. Multi-tenant

### Resolução do tenant (cadeia de estratégias)
| Ordem | Estratégia | Exemplo | Quando |
|---|---|---|---|
| 1 | Domínio próprio | `portal.ipetaubate.com.br` | Igreja configurou o domínio (tabela `tenant_domains`) |
| 2 | Subdomínio da plataforma | `ipe.<produto>.com.br` | Padrão após o Nível 1 de custo (domínio comprado + wildcard) |
| 3 | `DEFAULT_TENANT_SLUG` | `ipe-portal.vercel.app` | Nível 0 (grátis, uma igreja por deploy) |
| 4 | Slug no path `/t/{slug}` | `localhost:3000/t/ipe` | Dev, demo e fallback |

Em dev: `ipe.localhost:3000` funciona sem configuração (navegadores resolvem `*.localhost`).

**Recomendação:** subdomínio + domínio próprio opcional (decisão tomada). As estratégias 3 e 4 existem para o modo gratuito e o modo demo, sem mudar código.

### Isolamento
- **Toda tabela de negócio tem `tenant_id uuid not null`** e índices compostos começando por ele.
- **RLS ligada em todas as tabelas** (`alter table … enable row level security` + `force row level security`).
- O `tenant_id` ativo e os papéis vêm do **JWT** (custom access token hook do Supabase lê `memberships` e `role_assignments`). Funções SQL `current_tenant_id()`, `has_role()` e `has_scope()` (ver [03-modelo-de-dados.md](03-modelo-de-dados.md)).
- Se um usuário pertence a mais de uma igreja, o tenant do JWT é **o do domínio atual**: o hook valida que o usuário tem `membership` ativo nesse tenant. Caso contrário, a sessão não dá acesso.
- O Storage usa caminhos `{tenant_id}/...` com políticas que comparam o primeiro segmento.
- **Testes de isolamento obrigatórios** (pgTAP + suíte de contrato): usuário do tenant A nunca lê nem escreve dados do B.

## 3. Autenticação
- Supabase Auth: **magic link**, **e-mail + senha**, **Google**.
- **Convite + aprovação:** o admin/líder gera um convite (link, QR ou e-mail) → a pessoa se cadastra → `membership.status = pending` → o admin aprova (convite nominal pode autoaprovar).
- Sessão por cookie (`@supabase/ssr`). Com `DATA_SOURCE=mock`, um cookie assinado com as mesmas claims.

## 4. Notificações e lembretes
```mermaid
sequenceDiagram
  participant L as Líder (admin)
  participant S as ScheduleService
  participant DB as Postgres
  participant C as pg_cron (1/min)
  participant E as Edge Function
  participant P as Push service
  participant M as Celular do membro
  L->>S: publicar escala
  S->>DB: status=published + insert notification_jobs (aviso imediato + lembretes D-1 e H-2)
  C->>E: invoca
  E->>DB: select jobs due (for update skip locked)
  E->>P: web-push (VAPID) para cada push_subscription
  P-->>M: notificação
  E->>DB: marca enviado / reprograma falha / remove subscription 410
  Note over E: fallback de e-mail (Resend) se o usuário não tem push
```
- Lembretes padrão por usuário (`reminder_prefs`: 1 dia antes e 2 h antes) e por item (ativado pelo 🔔).
- Alteração de escala publicada cancela os jobs antigos e cria novos.
- **iOS:** push só funciona com o PWA instalado na Tela de Início (iOS 16.4+). A tela de onboarding explica como instalar. Sem push, o e-mail é o fallback.

## 5. PWA e offline
- `app/manifest.ts` **dinâmico por tenant** (nome, cores, ícones). Ícones gerados em `app/icon.tsx` e `apple-icon.tsx` a partir da logo do tenant.
- Serwist: precache do shell, *stale-while-revalidate* para "minhas escalas" e *network-first* para o resto. A última versão das escalas fica disponível offline.
- Feed **.ics** pessoal: `/api/ics/{token}` com token secreto revogável.

## 6. Theming white-label
```mermaid
flowchart LR
  T[(tenant_themes<br/>primary, accent, fonts, radius, logo, modo)] --> G["buildTheme(tenant)<br/>gera escala 50–950 em OKLCH<br/>valida contraste AA"]
  G --> V["CSS variables no &lt;html style&gt;<br/>--color-primary-500 …"]
  V --> TW["Tailwind v4 @theme<br/>bg-primary-500 → var(--color-primary-500)"]
  G --> MF["manifest.ts / icon.tsx / meta theme-color"]
```
- O admin escolhe só a **cor primária** (e opcionalmente o acento). O sistema gera a escala inteira e **bloqueia a gravação se algum par obrigatório falhar AA**, sugerindo o tom ajustado.
- Logo, banner e favicon vêm do Storage. Nenhum hex nem URL de marca no código, só nas fixtures/seed.
- O tema é calculado no servidor (layout raiz) e cacheado por tenant (`unstable_cache` com tag `tenant:{id}`, revalidado ao salvar).

## 7. Portas e adaptadores (modo mock e troca de fornecedor)
```mermaid
flowchart LR
  SVC[services] --> P1[TenantRepo] & P2[UserRepo] & P3[MinistryRepo] & P4[ScheduleRepo] & P5[EventRepo] & P6[CmsRepo]
  SVC --> G1[AuthProvider] & G2[NotificationGateway] & G3[EmailGateway] & G4[StorageGateway] & G5[JobScheduler] & G6[ErrorReporter] & G7[Clock]
  P1 & P2 & P3 & P4 & P5 & P6 --> AS[adapters/supabase] & AM[adapters/mock]
  G1 & G2 & G3 & G4 & G5 & G6 & G7 --> AS & AM
```
`src/server/container.ts` é **o único lugar** que lê `DATA_SOURCE` e instancia os adaptadores. Detalhes em [10-modo-mock.md](10-modo-mock.md).

## 8. Estrutura de pastas proposta
```
portal-igreja/
├─ CLAUDE.md
├─ .env.example
├─ config/
│  └─ product.ts                # nome do produto, domínio raiz, e-mail de suporte (troca única)
├─ docs/
├─ public/
│  └─ mock/                     # logos/banners das igrejas fictícias (modo demo)
├─ src/
│  ├─ app/
│  │  ├─ (public)/              # /, /contato, /eventos/[id]
│  │  ├─ (auth)/                # /entrar, /convite/[token], /aguardando-aprovacao
│  │  ├─ app/                   # área do membro (/app, /app/calendario, ...)
│  │  ├─ admin/                 # área do admin da igreja
│  │  ├─ platform/              # super admin
│  │  ├─ t/[slug]/              # fallback por path (rewrite do middleware)
│  │  ├─ api/                   # ics, health, push/subscribe, webhooks
│  │  ├─ manifest.ts  icon.tsx  apple-icon.tsx
│  │  └─ layout.tsx             # injeta tema do tenant
│  ├─ components/
│  │  ├─ ui/                    # primitivos shadcn customizados
│  │  └─ ios/                   # TabBar, LargeTitle, Sheet, InsetList, SwipeRow...
│  ├─ features/                 # por domínio: schedules/, ministries/, people/, cms/, notifications/
│  │  └─ schedules/
│  │     ├─ components/  actions.ts  schemas.ts  queries.ts
│  ├─ server/
│  │  ├─ context.ts             # getContext(): tenant, user, roles, clock
│  │  ├─ container.ts           # escolhe adaptadores
│  │  ├─ ports/                 # interfaces
│  │  ├─ services/              # regras de negócio (puras, testáveis)
│  │  ├─ domain/                # scheduler (gerador), conflicts, rrule, permissions (can())
│  │  └─ adapters/
│  │     ├─ supabase/
│  │     └─ mock/  (store.ts, policies.ts, session.ts)
│  ├─ mocks/fixtures/           # gerador determinístico de dados falsos (faker pt_BR)
│  ├─ lib/                      # tenant resolver, dates, i18n, utils
│  ├─ theme/                    # tokens base, buildTheme(), contraste
│  ├─ messages/pt-BR.json
│  ├─ env.ts                    # validação de env com Zod
│  └─ middleware.ts
├─ supabase/
│  ├─ migrations/  functions/send-notifications/  seed.sql (gerado das fixtures)  tests/ (pgTAP)
├─ tests/
│  ├─ contract/                 # mesmos cenários para mock e supabase
│  ├─ unit/                     # scheduler, conflicts, permissions, theme
│  └─ e2e/                      # Playwright (modo mock)
└─ .github/workflows/           # ci.yml, keep-alive.yml, backup.yml
```
