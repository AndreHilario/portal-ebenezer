# 10 — Modo mock (demonstração e desenvolvimento sem back-end)

## 1. Objetivo
Rodar **o sistema inteiro** sem Supabase, com usuários de teste e dados falsos, para:
- **apresentar** à liderança da igreja (e, no futuro, a outras igrejas) sem expor dados reais;
- **construir a UI** antes do back-end ficar pronto;
- **validar fluxos** (E2E) de forma rápida e determinística.

O mock passa pelo **mesmo fluxo** do back-end real: Server Actions → services (Zod + permissões + regras) → portas → adaptador. Só muda o adaptador no fim da linha.

## 2. Variáveis de ambiente
| Variável | Valores | Efeito |
|---|---|---|
| `DATA_SOURCE` | `mock` \| `supabase` | Escolhe os adaptadores em `src/server/container.ts` |
| `NEXT_PUBLIC_DEMO_MODE` | `true` \| `false` | Banner "Modo demonstração", seletor de persona e ferramentas da demo |
| `ALLOW_DEMO_IN_PRODUCTION` | `true` \| (vazio) | Exigida para `DATA_SOURCE=mock` com `VERCEL_ENV=production`; sem ela o **build falha** |
| `MOCK_PERSIST` | `memory` (padrão) \| `file` | `file` grava em `.mock-data/*.json` (dev local; está no `.gitignore`) |
| `MOCK_SEED` | número (padrão `20270101`) | Seed do gerador de fixtures |
| `MOCK_SESSION_SECRET` | string | Assina o cookie de sessão mock |
| `MOCK_NOW` | ISO date opcional | Data inicial do relógio da demo |

Validação em `src/env.ts` (Zod). Se `DATA_SOURCE=supabase`, as chaves do Supabase são obrigatórias; se for `mock`, elas são ignoradas.

## 3. Arquitetura
```mermaid
flowchart LR
  A[Server Action / RSC] --> S[service]
  S --> C{container.ts<br/>DATA_SOURCE}
  C -->|supabase| SA[adapters/supabase<br/>RLS no Postgres]
  C -->|mock| MA[adapters/mock]
  MA --> POL[mock/policies.ts<br/>espelha as policies RLS]
  POL --> ST[(store por sessão de demo)]
  FX[mocks/fixtures<br/>faker pt_BR + seed] --> ST
  FX --> SQL[supabase/seed.sql]
```

| Porta | Adaptador mock |
|---|---|
| `AuthProvider` | Sessão em cookie assinado com as mesmas claims do JWT (`tenant_id`, `membership_id`, `roles`); seletor de persona; senha `demo1234`; "magic link" exibido num toast; Google simulado escolhe uma persona |
| `TenantRepo` | Tenants das fixtures; mesmo resolver (subdomínio, `/t/slug`, `DEFAULT_TENANT_SLUG`) |
| `UserRepo`, `MinistryRepo`, `EventRepo`, `ScheduleRepo`, `CmsRepo` | CRUD em memória com `tenant_id` obrigatório e filtros de `policies.ts` |
| `NotificationGateway` | Caixa de entrada in-app + `Notification` local pelo service worker (se permitido). Sem VAPID |
| `EmailGateway` | Grava em "e-mails enviados" (visível nas ferramentas da demo) |
| `StorageGateway` | Arquivos de `public/mock/`; uploads como data URL em memória |
| `JobScheduler` | Fila em memória processada a cada tick do `Clock` |
| `Clock` | Relógio controlável (avançar +1 h, +1 dia, ir para uma data) |
| `ErrorReporter` | `console` |

**Regra de ouro:** o adaptador mock **não implementa regra de negócio**; ela fica nos services. Ele só reproduz o que o banco faria: isolamento por tenant, visibilidade (RLS), unicidade, cascatas e triggers de auditoria.

## 4. Persistência
- **Por sessão de demo**: cada visitante ou apresentador recebe uma cópia isolada das fixtures (chave no cookie `demo_sid`, TTL de 2 h sem uso, até 200 sessões em LRU). Alterações (publicar escala, favoritar, editar a home) persistem durante a sessão.
- Botão **"Restaurar dados da demo"** recria a sessão a partir das fixtures.
- Serverless (Vercel): instâncias diferentes podem não compartilhar a memória. Para o caso de uso (demo curta) isso é aceitável. Se incomodar, a evolução é guardar o store da sessão no `localStorage` do cliente e reidratar o servidor por requisição. Fica anotado como melhoria e não é feito no início.

## 5. Dados falsos (fixtures)
Gerador determinístico em `src/mocks/fixtures/` (`@faker-js/faker` com `locale pt_BR`, `faker.seed(MOCK_SEED)`).

**Igrejas:**
| Slug | Nome | Tema | Para que serve |
|---|---|---|---|
| `ipe` | Igreja Presbiteriana Ebenézer Taubaté | `#005B40`, logo e banner reais (copiados para `public/mock/ipe/`) | Demo principal |
| `demo2` | Igreja Comunidade da Graça (fictícia) | Azul-petróleo | Mostrar white-label |
| `demo3` | Igreja Batista Esperança (fictícia) | Vinho | Mostrar isolamento entre tenants |

**IPE (fictício, até termos a estrutura real):**
- ~120 membros (nomes e fotos geradas/avatares com iniciais), ~60 voluntários ativos.
- **EBD**: salas Berçário, Maternal, Primários, Juniores, Adolescentes, Jovens e Adultos; funções Professor e Auxiliar; aulas todo domingo às 9h.
- **Culto Infantil**: manhã e noite; faixas 3–5, 6–8 e 9–11; Professor e Auxiliar.
- **Louvor**: Domingo manhã e Domingo noite; Vocal, Violão, Teclado, Bateria, Baixo, Som e Projeção.
- 3 meses de eventos (o anterior, o atual e o próximo), escalas **publicadas** e **uma em rascunho**, 3 vagas abertas, **2 conflitos propositais** (para mostrar a detecção), avisos, CMS da home e contato com os dados públicos da IPE.

**Personas (todas com senha `demo1234`):**
| Persona | E-mail | Papel | O que demonstrar |
|---|---|---|---|
| Ana Souza | `ana@demo.local` | Membro: Louvor (Vocal) + Culto Infantil (Auxiliar) | Próximas escalas, agenda, ⭐, 🔔, detalhe com equipe |
| Pedro Lima | `pedro@demo.local` | Líder do ministério EBD | Quadro de escala, conflitos, publicação |
| Marta Alves | `marta@demo.local` | Admin da IPE | Pessoas, convites, ministérios, CMS, aparência, relatórios |
| Novo Visitante | `novo@demo.local` | Cadastro pendente | Fluxo de aprovação |
| Carlos (demo2) | `carlos@demo.local` | Admin da igreja fictícia | Tentar ver dados da IPE → negado |
| Suporte | `root@demo.local` | Super admin | `/platform` |

> Nenhuma pessoa real nas fixtures. Dados de crianças só como contagem e faixa etária, sem nomes (LGPD).

## 6. Paridade com o back-end (suíte de contrato)
`tests/contract/*.test.ts` define cenários uma vez e roda com `describe.each([mockContainer, supabaseContainer])`:
- isolamento: persona da `demo2` não lê nem escreve na `ipe`;
- membro não vê escala em rascunho; vê a publicada;
- líder da EBD não edita escala do Louvor;
- publicar gera `notification_jobs` para os escalados;
- conflitos detectados igualmente;
- unicidade (`assignment` duplicado) rejeitada nos dois.

O CI roda o mock sempre e o Supabase (via `supabase start` no GitHub Actions) em PRs que tocam `supabase/` ou `src/server/`.

## 7. Comandos (previstos)
```bash
pnpm dev:mock          # DATA_SOURCE=mock NEXT_PUBLIC_DEMO_MODE=true next dev
pnpm dev               # usa .env.local (supabase)
pnpm mock:seed-sql     # gera supabase/seed.sql a partir das fixtures
pnpm test              # unit + contrato (mock)
pnpm test:contract:db  # contrato contra Supabase local
pnpm e2e               # Playwright em modo mock
```
Acesso local: `http://ipe.localhost:3000`, `http://demo2.localhost:3000` ou `http://localhost:3000/t/ipe`.

## 8. Como estender
1. Toda porta nova ganha **os dois adaptadores** no mesmo PR.
2. Toda policy RLS nova ou alterada tem a regra equivalente em `mock/policies.ts` e um cenário na suíte de contrato.
3. Dados novos entram no gerador de fixtures (nunca em JSON solto), para que o `seed.sql` continue igual.

## 9. Versão mínima vs. completa
| | Mínima (Fase 0) | Completa (Fase 1+) |
|---|---|---|
| Portas | Tenant, CMS, Event, Schedule (leitura), Auth, Clock | Todas |
| Persistência | Memória global, reset ao reiniciar | Por sessão de demo + `file` opcional |
| Ferramentas da demo | Seletor de persona | + reset, avançar relógio, trocar igreja, e-mails enviados |
| Paridade | — | Suíte de contrato no CI + `seed.sql` gerado |
