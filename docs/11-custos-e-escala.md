# 11 — Custos: começar grátis, pagar só para crescer

> **Princípio:** o mesmo código roda em todos os níveis. Subir de nível é trocar o plano no painel do fornecedor (e, no máximo, uma env var), nunca refatorar. Todo serviço externo fica atrás de uma porta (`EmailGateway`, `StorageGateway`, `JobScheduler`, `ErrorReporter`…).
>
> ⚠️ Limites e preços de free tiers mudam. Os valores abaixo são referência de planejamento (dez/2026) e **precisam ser conferidos** na implementação e a cada 6 meses.

## 1. Nível 0: R$ 0/mês (uma igreja, até algumas centenas de usuários)

| Peça | Serviço gratuito | Limites relevantes | Como não estourar |
|---|---|---|---|
| Hospedagem Next.js | **Vercel Hobby** | Só uso não comercial (ok para a própria igreja); cron nativo 1×/dia; cotas de banda, funções e otimização de imagem | Não usar o cron da Vercel; imagens pré-otimizadas; páginas públicas estáticas/ISR |
| Banco, Auth e Storage | **Supabase Free** | ~500 MB de banco, ~1 GB de storage, ~50k MAU, egress limitado, **pausa após 7 dias sem atividade**, **sem backup automático** | Keep-alive diário e backup semanal (abaixo); fotos redimensionadas no cliente (WebP ≤ 200 KB) |
| Agendamento e fila | `pg_cron` + Edge Functions (no Supabase Free) | Cota mensal de invocações | 1 invocação por minuto que processa lotes ≈ 43k/mês |
| Push | **Web Push (VAPID)** | Gratuito | Canal principal de notificação |
| E-mail | **Resend Free** (~3k/mês, ~100/dia) ou **Brevo Free** (~300/dia) | Cota diária | E-mail só para magic link e fallback; `tenant_limits.max_emails_day` |
| Mapa | Embed (iframe) do Google Maps ou OpenStreetMap | Sem chave | Nada de Maps JS API |
| Erros | **Sentry Developer** | Cota mensal de eventos | Amostragem e filtro de ruído |
| Domínio | `*.vercel.app` (ex.: `ipe-portal.vercel.app`) | Sem wildcard de subdomínio | `DEFAULT_TENANT_SLUG=ipe` |
| CI, keep-alive e backup | **GitHub Actions** (repositório privado: cota mensal de minutos) | Cota de minutos | Jobs curtos |
| Fontes e ícones | Inter (OFL), Lucide (ISC) | — | Self-hosted |

### Workflows gratuitos de sustentação
- **`keep-alive.yml`** (diário): `curl https://<app>/api/health`. O endpoint faz `select 1` no Supabase (com uma chave restrita) e evita a pausa por inatividade.
- **`backup.yml`** (semanal): `supabase db dump` → criptografa com `age` (chave pública no repo, privada fora) → salva como artifact/release em repositório privado ou num bucket Cloudflare R2 (free tier). Retenção: 8 semanas.
- **Alerta**: se o health check falhar 2× seguidas, o GitHub abre uma issue (notifica por e-mail).

## 2. Escada de upgrade

| Nível | Gatilho | O que contratar | Custo aprox. | Mudança no projeto |
|---|---|---|---|---|
| **0** | Início / piloto na IPE | Nada | **R$ 0** | — |
| **1** | Querer URL bonita ou subdomínios por igreja | Domínio `.com.br` no Registro.br; DNS na Vercel (wildcard) ou Cloudflare (free) | ~R$ 40/ano | Env `ROOT_DOMAIN`; tirar `DEFAULT_TENANT_SLUG` |
| **2** | A igreja depende do app (dados importantes; não pode pausar) | **Supabase Pro** (sem pausa, backups diários, limites maiores) | ~US$ 25/mês | Nenhuma (o backup próprio vira redundância) |
| **3** | Cobrar de outras igrejas (uso comercial) ou estourar as cotas da Vercel | **Vercel Pro** *ou* migrar para **Cloudflare Workers** (OpenNext; free/paid permitem uso comercial) | ~US$ 20/mês por membro do time (Vercel) ou ~US$ 5/mês (Cloudflare paid) | Vercel: nenhuma. Cloudflare: adaptar build/deploy (documentar quando chegar) |
| **3b** | E-mails > cota | Resend/Brevo pago | ~US$ 20/mês | Nenhuma (mesma porta) |
| **4** | Dezenas de igrejas, muitos jobs | Compute add-on do Supabase; Inngest/Trigger.dev se a fila em Postgres saturar; Sentry Team | sob demanda | Trocar o adaptador do `JobScheduler` (porta já existe) |

### Estimativa por porte
| Porte | Configuração | Custo mensal |
|---|---|---|
| 1 igreja, piloto | Nível 0 | R$ 0 |
| 1 igreja, em produção | Nível 1 + 2 | ~US$ 25 + R$ 3,50 |
| 5–30 igrejas pagando (SaaS) | Nível 1 + 2 + 3 | ~US$ 45–70 |
| 30+ igrejas | Nível 4 | ~US$ 100–300, coberto pelas assinaturas |

## 3. Guard-rails no produto
- **`tenant_limits`** (membros, storage, e-mails/dia, avisos/mês, features). Checado nos services (`assertWithinLimit`). No SaaS, essa mesma tabela é preenchida pelo plano contratado.
- **Painel `/platform/uso`**: tamanho do banco, storage por tenant, e-mails enviados no dia/mês, push enviados, com alerta em 80% de cada limite do fornecedor.
- **Imagens**: redimensionar e converter para WebP no navegador antes do upload; `next/image` com `unoptimized` para assets do Storage (evita a cota de otimização) e `sizes` corretos.
- **Push antes de e-mail**, sempre.
- **Páginas públicas estáticas** (ISR com tag por tenant, revalidadas ao salvar no CMS), o que economiza funções e banco.

## 4. O que NÃO usar no início (custaria dinheiro)
SMS/WhatsApp OTP (custo por mensagem), Google Maps JS API, Supabase image transformations (só Pro), Vercel Cron frequente, Vercel KV/Postgres pagos, serviços de fila pagos.

## 5. Regras para manter a portabilidade
1. Nenhuma dependência paga obrigatória para rodar o produto.
2. Todo serviço externo atrás de uma porta, configurado por env.
3. Nada de API proprietária da Vercel no domínio da aplicação (Edge Config, KV) sem adaptador.
4. SQL padrão Postgres nas migrations (extensões usadas: `pgcrypto`, `ltree`, `pg_cron`, todas comuns), para permitir migrar para outro Postgres se necessário.
