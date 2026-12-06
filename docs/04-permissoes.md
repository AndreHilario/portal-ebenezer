# 04 — Permissões (RBAC com escopo)

## 1. Modelo
- **Papel** (`role`): `platform_admin` (tabela `platform_admins`), `church_admin`, `ministry_leader`, `category_leader`, `member`.
- **Escopo** (`scope_type` + `scope_id`): `tenant`, `ministry` ou `category` (vale para a subárvore da categoria).
- Uma pessoa pode ter vários papéis com escopos diferentes (ex.: líder do Louvor e membro da EBD).
- A checagem acontece **em duas camadas**:
  1. `can(ctx, action, resource)` em `src/server/domain/permissions.ts`, usada pelos services e pela UI (para esconder botões), igual nos modos mock e Supabase;
  2. **RLS** no Postgres (`has_role`, `has_scope`), que é a garantia final.

Versão mínima (MVP 1): `church_admin`, `ministry_leader` e `member`. `category_leader` entra quando alguma igreja pedir (já cabe no schema).

## 2. Matriz papel × ação

Legenda: ✅ permitido · 🔸 só no próprio escopo · 👤 só os próprios dados · ❌ negado

| Ação | Anônimo | Membro | Líder de categoria | Líder de ministério | Admin da igreja | Super admin |
|---|---|---|---|---|---|---|
| Ver home, contato, eventos públicos | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Enviar contato / pedido de oração | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Ver minhas escalas publicadas | ❌ | 👤 | 👤 | 👤 | 👤 | — |
| Ver escala publicada completa (quem mais está escalado) | ❌ | ✅ das categorias em que serve | ✅ | ✅ | ✅ | — |
| Ver rascunhos | ❌ | ❌ | 🔸 | 🔸 | ✅ | — |
| Favoritar e configurar lembretes | ❌ | 👤 | 👤 | 👤 | 👤 | — |
| Editar o próprio perfil (foto, telefone) | ❌ | 👤 *(fase 1: só foto e telefone)* | 👤 | 👤 | 👤 | — |
| Ver contatos de outros membros | ❌ | só da mesma equipe (nome e foto) | 🔸 | 🔸 | ✅ | — |
| Convidar pessoas | ❌ | ❌ | 🔸 (para a categoria) | 🔸 (para o ministério) | ✅ | ✅ |
| Aprovar cadastros | ❌ | ❌ | ❌ | 🔸 *(configurável)* | ✅ | ✅ |
| Vincular pessoas a categorias e funções | ❌ | ❌ | 🔸 | 🔸 | ✅ | — |
| CRUD de ministérios | ❌ | ❌ | ❌ | ❌ | ✅ | — |
| CRUD de categorias e funções | ❌ | ❌ | ❌ | 🔸 | ✅ | — |
| CRUD de modelos recorrentes e eventos | ❌ | ❌ | 🔸 | 🔸 | ✅ | — |
| Montar e editar escala (rascunho) | ❌ | ❌ | 🔸 | 🔸 | ✅ | — |
| Gerar escala automática | ❌ | ❌ | 🔸 | 🔸 | ✅ | — |
| Publicar escala | ❌ | ❌ | 🔸 *(configurável)* | 🔸 | ✅ | — |
| Exportar (PDF, imagem, WhatsApp) | ❌ | ✅ publicada | 🔸 | 🔸 | ✅ | — |
| Enviar avisos segmentados | ❌ | ❌ | 🔸 | 🔸 | ✅ | — |
| Editar CMS (home, contato) | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Configurar tema e domínio | ❌ | ❌ | ❌ | ❌ | ✅ (tema) | ✅ (domínio, limites) |
| Ver relatórios | ❌ | ❌ | 🔸 | 🔸 | ✅ | agregados |
| Ver log de auditoria | ❌ | ❌ | ❌ | 🔸 | ✅ | ✅ |
| Gerenciar papéis | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Criar, suspender e configurar igrejas | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Impersonar usuário (suporte) | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ com auditoria e banner *(fase SaaS)* |

> **Super admin** não lê dados pessoais dos tenants por padrão. O acesso de suporte é explícito, temporário e registrado no `audit_log`.

## 3. API de checagem (código)
```ts
type Action =
  | 'schedule.read_draft' | 'schedule.edit' | 'schedule.publish' | 'schedule.generate'
  | 'people.invite' | 'people.approve' | 'people.assign'
  | 'ministry.manage' | 'category.manage' | 'event.manage'
  | 'announcement.send' | 'cms.edit' | 'theme.edit' | 'reports.read' | 'audit.read' | 'roles.manage';

type Scope = { ministryId?: string; categoryId?: string };

can(ctx, 'schedule.publish', { ministryId, categoryId }) // → boolean
assertCan(ctx, ...)                                      // → lança ForbiddenError
```
Os "configuráveis" (líder aprova cadastro, líder de categoria publica) ficam em `tenant_settings.permissions jsonb`.

## 4. Testes obrigatórios
- Uma tabela de casos papel × ação × escopo executada contra `can()` (unit).
- Os mesmos casos contra o Supabase local (pgTAP) e o mock (suíte de contrato), garantindo que a UI, o service e a RLS concordam.
