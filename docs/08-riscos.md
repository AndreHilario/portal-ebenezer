# 08 — Riscos e decisões em aberto

## 1. Riscos técnicos

| Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|
| **Push no iOS** só funciona com o PWA instalado (iOS 16.4+) e muitos usuários não instalam | Alta | Alto | Tela `/instalar` com passo a passo e prompt contextual após o 1º login; fallback de e-mail; feed .ics (o calendário nativo também lembra) |
| **Blur (`backdrop-filter`) lento** em Android simples | Alta | Médio | Níveis `glass-full / glass-lite / glass-off` por detecção de capacidade; vidro só nas barras no modo lite ([09](09-design-system.md)) |
| **RLS mal escrita** vaza dados entre igrejas | Média | Crítico | `force row level security` em tudo, pgTAP de isolamento no CI, nunca usar `service_role` em requisição de usuário, revisão de toda migration com policy |
| **Supabase Free pausa** após 7 dias sem uso | Média | Alto | Workflow keep-alive diário; migrar para Pro quando a igreja depender do app ([11](11-custos-e-escala.md)) |
| **Sem backup no free** | Média | Alto | `pg_dump` semanal criptografado via GitHub Actions |
| Cota de e-mail (Resend free 100/dia) estoura num aviso geral | Média | Médio | Push primeiro; e-mail só como fallback e magic link; fila com limite diário (`tenant_limits.max_emails_day`) |
| **Mock diverge do back-end real** | Média | Médio | Suíte de contrato rodando nos dois adaptadores; `policies.ts` revisado junto de cada migration de RLS |
| **Modo mock vazando para produção** | Baixa | Alto | Build falha com `DATA_SOURCE=mock` em produção sem `ALLOW_DEMO_IN_PRODUCTION`; banner sempre visível; deploy de demo separado |
| Recorrência e fuso (horário de verão, eventos que cruzam meia-noite) | Média | Médio | Tudo em UTC com o fuso do tenant; `rrule` com `tzid`; testes com datas de borda |
| ToS da Vercel Hobby proíbe uso comercial | Certa no SaaS | Médio | Vercel Pro ao começar a cobrar, ou Cloudflare Workers (plano B documentado) |
| Identidade "Pedra de Ajuda" virar enfeite que atrapalha (texturas, seixos, itálico) | Média | Médio | Texturas só no header e nas celebrações; seixos só em avatares e destaques; regra "legibilidade ganha" (⚖️) e checklist do 09 §11 |
| Idosos não conseguirem entrar ou se perderem | Média | Alto | Código por e-mail, entrada assistida por QR, sessão longa, 4 abas, botões com texto, A/A+/A++; teste com uma pessoa idosa real antes do lançamento |
| Lema longo de outro tenant quebrar o header | Baixa | Médio | Limite de 140 caracteres, letreiro de largura total no compacto, aviso na tela de Aparência e prévia em 320 px |
| Direito autoral da versão bíblica citada | Baixa | Baixo | Citação curta (1 versículo) com referência e versão é uso usual; o campo de versão é opcional |
| Escopo grande para um dev part-time | Alta | Alto | MVP enxuto (Fase 1), modo mock para validar a UI cedo, fases curtas com uso real |

## 2. Riscos de produto
| Risco | Mitigação |
|---|---|
| **Adoção**: voluntários continuam no WhatsApp | Texto pronto para WhatsApp com link do app; convite por QR no culto; o líder "puxa" o uso publicando só pelo app |
| Líderes sem tempo para cadastrar tudo | Importação por CSV, duplicar mês, presets de convite; a secretaria faz o cadastro inicial |
| Dados de crianças (LGPD art. 14) | Fora do MVP; check-in só na Fase 3 com consentimento do responsável, campos mínimos e acesso restrito |
| Igreja quer "do jeito dela" (outras estruturas) | Categoria genérica em árvore + funções livres + `meta jsonb` |
| Dependência de uma pessoa (quem mantém) | `CLAUDE.md` + docs + testes; o modo mock facilita onboarding de outro dev |

## 3. Decisões em aberto (são suas)
| # | Decisão | Opções / sugestão | Quando |
|---|---|---|---|
| 1 | **Nome do produto** | Lista em [00-visao.md](00-visao.md); verificar domínio e INPI | Antes do domínio (Nível 1) |
| 2 | **Quem administra a IPE** (admins iniciais) e quem são os líderes de cada ministério | — | Fase 1 |
| 3 | **Regras de escala da IPE**: limite por mês? casais juntos/separados? trainee? domingos consecutivos? | Conversar com os líderes de EBD, Infantil e Louvor | Antes da Fase 2 |
| 4 | Estrutura real: salas da EBD, faixas do infantil, equipes do louvor | Levantar para as fixtures/seed reais | Fase 0/1 |
| 5 | Líder pode aprovar cadastros? Líder de categoria pode publicar? | Configurável; sugestão: não e não no início | Fase 1 |
| 6 | O membro vê o telefone dos colegas de escala? | Sugestão: só nome e foto; o líder fica visível com WhatsApp | Fase 1 |
| 7 | **Orçamento**: até quando ficar no R$ 0? | Sugestão: Supabase Pro (US$ 25) quando a IPE depender do app para valer | Fim da Fase 1 |
| 8 | Domínio: subdomínio do produto ou domínio da igreja (ex. `app.ipetaubate.com.br`)? | — | Nível 1 |
| 9 | Política de privacidade e termos: quem redige e revisa? Quem é o encarregado (DPO) na igreja? | — | Antes da produção |
| 10 | Check-in infantil entra mesmo? | Grande valor, grande responsabilidade | Fase 3 |
| 11 | Gateway de cobrança do SaaS | Asaas (Pix/boleto, simples) vs. Stripe | Fase SaaS |
| 12 | Inicializar repositório git e onde hospedar (GitHub privado?) | Necessário para CI, keep-alive e backup | Início da Fase 0 |
