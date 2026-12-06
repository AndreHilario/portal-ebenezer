# 01 — Stack

## 1. Decisão

| Camada | Escolha | Por quê |
|---|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript** | RSC e Server Actions, ótimo na Vercel (onde o site atual já está), PWA viável, ecossistema |
| UI | **Tailwind CSS v4 + componentes próprios** (`src/components/ui/`) + **Radix** (via shadcn) só para primitivos acessíveis difíceis (diálogo, popover, select) + **Vaul** (sheets) + **Motion** (molas calmas) + **Lucide** (traço 2,25) | Identidade própria "Pedra de Ajuda" (não parece Apple nem Material), tema white-label por CSS variables, acessibilidade do Radix onde é difícil acertar sozinho. Detalhes em [09-design-system.md](09-design-system.md) |
| Fontes | **Literata** (títulos e versículo) + **Atkinson Hyperlegible Next** (interface e texto), via `next/font/google`, subset `latin`, `display: swap`, variáveis | Calorosa e clássica nos títulos; máxima legibilidade (feita para baixa visão) no texto. OFL, grátis, acentos completos. Comparação em [09 §3](09-design-system.md#3-tipografia) |
| Backend | **Supabase**: Postgres, Auth, RLS, Storage, `pg_cron`, Edge Functions | RLS nativa para multi-tenant, auth pronta (magic link, senha, Google), plano gratuito generoso |
| Acesso a dados | **Portas e adaptadores**: `supabase-js` (com o JWT do usuário, para a RLS valer) **ou** adaptador mock | Permite o modo mock ([10-modo-mock.md](10-modo-mock.md)) e trocar fornecedores |
| Validação / Forms | **Zod** + **React Hook Form** | Um schema compartilhado entre cliente, servidor e mock |
| Estado servidor | Server Components + Server Actions; **TanStack Query** só em telas muito interativas (quadro de escala, calendário) | Menos JS no celular |
| Calendário | **Schedule-X** (mês e semana do membro) + lista própria; quadro admin próprio com **dnd-kit** | Schedule-X é leve, MIT e temável; o FullCalendar é pesado e tem recursos premium pagos |
| Datas | `date-fns` + `date-fns-tz`; `rrule` para recorrência | Fuso por tenant (`America/Sao_Paulo` por padrão) |
| i18n | `next-intl` (pt-BR padrão) | Strings fora dos componentes desde o início |
| Push | Web Push VAPID (`web-push`) + service worker (Serwist) | Gratuito; iOS 16.4+ com o PWA instalado |
| Fila / agendamento | Tabela `notification_jobs` + **`pg_cron`** chamando uma Edge Function | Sem serviço extra; troca para Inngest/Trigger.dev via porta `JobScheduler` |
| E-mail | **Resend** (free) via porta `EmailGateway` (alternativa: Brevo/SMTP) | O SMTP embutido do Supabase não serve para produção |
| Testes | **Vitest** (domínio, contrato), **pgTAP** via Supabase CLI (RLS), **Playwright** (E2E em modo mock) | — |
| Observabilidade | **Sentry** (free) via porta `ErrorReporter`; Vercel Analytics opcional | — |
| Deploy | **Vercel** (Hobby → Pro); plano B: Cloudflare Workers via OpenNext | Ver [11-custos-e-escala.md](11-custos-e-escala.md) |
| Repositório | **App único com pnpm, sem monorepo** | Um app só no MVP. Turborepo quando surgir um 2º app (Capacitor, site de vendas do SaaS, pacote de design system) |

## 2. Alternativas comparadas

| Critério | **A) Next + Supabase** ✅ | B) Next + Neon + Drizzle + Better Auth | C) SvelteKit + PocketBase |
|---|---|---|---|
| Custo inicial | R$ 0 (free tier) | R$ 0 (Neon free) + storage/fila à parte | R$ 0, mas o PocketBase precisa de VPS (~US$ 5) |
| Curva de aprendizado | Baixa/média | Média/alta (montar auth, storage, cron) | Baixa, mas o ecossistema é menor |
| Multi-tenant seguro | **RLS nativa + JWT claims integrados** | RLS possível no Postgres, mas a integração com a auth fica por nossa conta | Regras por coleção, menos expressivas |
| Push / agendamento | `pg_cron` + Edge Functions incluídos | Precisa de QStash/Inngest | Cron via hooks em Go/JS |
| Tempo real | Supabase Realtime incluído | Precisa de serviço extra | Realtime incluído |
| Lock-in | Moderado (é Postgres; auth e storage são os pontos de acoplamento, isolados em adaptadores) | Baixo | Médio (SQLite próprio) |
| Escala para dezenas de igrejas | Tranquila (Pro + compute) | Tranquila | Limitada a um único servidor |
| Pausa no free | **Sim, após 7 dias sem uso** (mitigado com keep-alive) | O Neon "dorme" com cold start de ~1s, sem pausa definitiva | n/a |

**Por que A:** é o que entrega auth, RLS, storage e cron prontos e grátis, que é exatamente a parte trabalhosa de um multi-tenant. Os pontos de lock-in (Auth e Storage) ficam atrás de portas, então migrar para B no futuro é trocar adaptadores, não reescrever.

## 3. Biblioteca de UI: reavaliação com a direção "Pedra de Ajuda"

A nova direção pede **identidade própria** e white-label. Isso reforça a escolha de componentes nossos: bibliotecas de estilo mobile entregam justamente a cara do iOS/Material que queremos evitar.

| Opção | Identidade própria / white-label | Acessibilidade | Peso no Android simples | Veredito |
|---|---|---|---|---|
| **Componentes próprios + Radix (shadcn) + Vaul + Motion** | Total: seixos, header do versículo, linha do tempo são nossos | Radix cuida do foco e do ARIA nos primitivos difíceis | Só o que usamos | ✅ **Mantida** (é o que o código já usa, com Vaul e Motion) |
| React Aria Components (Adobe) | Total (sem estilo) | Excelente, inclusive leitores de tela móveis e datas | Médio | Alternativa forte se o Radix faltar em algo (ex.: calendário acessível). Não trocar agora |
| Konsta UI | Baixa (visual iOS/Material pronto) | Média | Leve | ❌ |
| Ionic / Framework7 | Baixa (estilo próprio difícil de sobrescrever) | Boa | Pesado | ❌ |

### Histórico: por que não Konsta / Framework7 / Ionic

| Opção | Prós | Contras | Veredito |
|---|---|---|---|
| Konsta UI | Componentes iOS prontos com Tailwind | Visual iOS 15–17 (não Liquid Glass), pouca manutenção, sheets limitadas | ❌ |
| Framework7 | App-like completo | Router próprio que briga com o App Router, bundle grande | ❌ |
| Ionic (modo iOS) | Maduro e bem testado | Web components com CSS encapsulado (theming white-label difícil), atrito com RSC, bundle grande | ❌ |
| **shadcn/ui customizado** | O código é nosso, Radix acessível, Tailwind com variables do tenant | Precisamos construir nossos componentes (tab bar, header, linha do tempo) | ✅ |

## 4. Custos (resumo)
Nível 0 = **R$ 0/mês** (Vercel Hobby, Supabase Free, Resend Free, Sentry Free, GitHub Actions). Cada degrau de upgrade é só mudança de plano. Detalhes em [11-custos-e-escala.md](11-custos-e-escala.md).
