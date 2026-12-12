# 03 — Modelo de dados

Convenções: `snake_case`; PK `id uuid default gen_random_uuid()`; `tenant_id uuid not null` em toda tabela de negócio; `created_at/updated_at timestamptz`; datas e horas em `timestamptz` (UTC) com o fuso do tenant para exibição; soft delete (`archived_at`) em cadastros.

## 1. Diagrama ER

```mermaid
erDiagram
  tenants ||--o{ tenant_domains : tem
  tenants ||--|| tenant_themes : tem
  tenants ||--|| tenant_settings : tem
  tenants ||--|| tenant_mottos : tem
  profiles ||--|| profile_preferences : tem
  tenants ||--|| tenant_limits : tem
  tenants ||--o{ memberships : tem
  profiles ||--o{ memberships : "participa de"
  memberships ||--o{ role_assignments : recebe
  tenants ||--o{ ministries : tem
  ministries ||--o{ categories : agrupa
  categories ||--o{ categories : "pai de"
  ministries ||--o{ functions : define
  memberships ||--o{ member_functions : "qualificado em"
  functions ||--o{ member_functions : ""
  memberships ||--o{ category_members : "vinculado a"
  categories ||--o{ category_members : ""
  categories ||--o{ event_templates : "gera eventos via"
  event_templates ||--o{ events : materializa
  categories ||--o{ events : ""
  categories ||--o{ schedules : "escala de"
  schedules ||--o{ slots : contem
  events ||--o{ slots : "precisa de"
  functions ||--o{ slots : ""
  slots ||--o{ assignments : "preenchida por"
  memberships ||--o{ assignments : ""
  memberships ||--o{ favorites : ""
  memberships ||--o{ push_subscriptions : ""
  memberships ||--o{ reminder_prefs : ""
  tenants ||--o{ notification_jobs : ""
  tenants ||--o{ announcements : ""
  tenants ||--o{ cms_blocks : ""
  tenants ||--o{ invites : ""
  tenants ||--o{ contact_requests : ""
  tenants ||--o{ audit_log : ""
  memberships ||--o{ unavailabilities : "fase 2"
  memberships ||--o{ pairing_rules : "fase 2"
```

## 2. Tabelas

### Plataforma e tenant
| Tabela | Campos principais | Observações |
|---|---|---|
| `tenants` | `id, slug (unique), name, short_name, timezone ('America/Sao_Paulo'), locale ('pt-BR'), status (active/suspended), plan` | Raiz do isolamento |
| `tenant_domains` | `tenant_id, hostname (unique), is_primary, verified_at` | Domínio próprio e subdomínio |
| `tenant_themes` | `tenant_id (PK), primary_hex, accent_hex, alert_hex, neutral_hue smallint, visual_direction ('memorial'/'pergaminho'/'jardim'), font_heading, font_body, texture ('none'/'paper'/'stone'), watermark ('stones'/'none'/'custom'), watermark_path?, logo_path, banner_path, favicon_path, default_mode ('light'/'dark'/'system', padrão 'light'), glass_level_default` | 4 escalas 50–950 + verde-noite geradas em runtime por `buildTheme()`, que valida contraste (AA obrigatório, AAA no texto principal) antes de salvar. Fontes só de uma lista curada. Ver [09 §10](09-design-system.md#10-white-label-como-tudo-vira-tema-do-tenant) |
| `tenant_mottos` | `tenant_id (PK), enabled bool default true, text, reference, reference_short, reference_spoken, bible_version?, show_in_exports bool default true, show_on_login bool default true` | **Versículo/lema do header** (IPE: "Até aqui o Senhor nos ajudou." · 1 Samuel 7.12 · 1Sm 7.12 · "Primeiro Samuel, capítulo 7, versículo 12" · NAA). `check (char_length(text) <= 140)`. Tabela separada para poder evoluir para lema por período (ex.: lema do ano) sem mexer no tema |
| `tenant_settings` | `tenant_id (PK), address jsonb, geo (lat,lng), phone, whatsapp, email, socials jsonb {instagram,facebook,youtube,spotify}, service_times jsonb [{weekday,time,label,repeat?,nth?,note?,topic?}]` | Exibido na Home e no Contato. `repeat`: weekly (padrão) / monthly (n-ésimo dia do mês, `nth` 1–5 ou -1 = último) / monthly-five (n-ésimo só nos meses com 5 daquele dia). Regras em `src/server/domain/worship.ts` |
| `tenant_limits` | `tenant_id (PK), max_members, max_storage_mb, max_emails_day, max_announcements_month, features jsonb` | Guard-rail do free tier e, depois, limites por plano do SaaS |

### Pessoas e acesso
| Tabela | Campos | Observações |
|---|---|---|
| `profiles` | `id (= auth.users.id), full_name, display_name, avatar_path, phone, birth_date?` | Global (uma pessoa pode estar em 2 igrejas) |
| `profile_preferences` | `profile_id (PK), text_scale numeric(3,2) check (text_scale in (1.00,1.15,1.30)) default 1.00, theme_mode ('light'/'dark'/'system') default 'light', high_contrast bool default false, reduce_motion ('system'/'on') default 'system', reduce_transparency ('system'/'on') default 'system', updated_at` | **Acessibilidade e aparência por pessoa** (seguem a pessoa em qualquer aparelho e igreja). Também vão num cookie para a primeira pintura sair certa. Sem `tenant_id` porque é dado da pessoa; RLS: `profile_id = auth.uid()` |
| `memberships` | `id, tenant_id, profile_id, status (pending/active/inactive), joined_at, approved_by, consent_at, consent_version` | **Chave de quase tudo** (as atribuições apontam para o membership, não para o profile) |
| `role_assignments` | `id, tenant_id, membership_id, role (church_admin/ministry_leader/category_leader/member), scope_type (tenant/ministry/category), scope_id` | RBAC com escopo. Super admin fica em `platform_admins (profile_id)` |
| `invites` | `id, tenant_id, token_hash, email?, name?, preset jsonb {ministries,categories,functions,roles}, auto_approve, max_uses, uses, expires_at, created_by` | Link, QR code ou e-mail |

### Ministérios, categorias e funções
| Tabela | Campos | Observações |
|---|---|---|
| `ministries` | `id, tenant_id, name, slug, color, icon, description, sort, archived_at` | — |
| `categories` | `id, tenant_id, ministry_id, parent_id?, path ltree, name, kind ('team'/'room'/'shift'/'age_group'/livre), meta jsonb (ex.: faixa etária, capacidade da sala), color, icon, sort` | **Genérica e hierárquica.** `path` permite consultar a subárvore inteira (`path <@ 'ebd.sala3'`). As escalas podem ser montadas em qualquer nível |
| `functions` | `id, tenant_id, ministry_id, name, short_name, icon, requires_qualification bool, sort` | Professor, Auxiliar, Vocal… |
| `member_functions` | `tenant_id, membership_id, function_id, level ('trainee'/'ok'/'lead'), PK(membership_id,function_id)` | Qualificação |
| `category_members` | `tenant_id, membership_id, category_id, function_ids uuid[], max_per_month?, PK(membership_id,category_id)` | Vínculo pessoa ↔ categoria ↔ funções |

**Por que categoria é uma árvore:** cada igreja organiza de um jeito (EBD › Sala; Infantil › Turno › Faixa; Louvor › Culto). A árvore cobre todos os casos sem tabelas novas, e `kind` + `meta` dão semântica opcional. Versão mínima: um nível (categoria direto no ministério), com `parent_id` já existindo no schema.

### Eventos e escalas
| Tabela | Campos | Observações |
|---|---|---|
| `event_templates` | `id, tenant_id, category_id?, ministry_id, title, rrule text, start_time, duration_min, location, default_slots jsonb [{function_id, qty}], active_from, active_until` | "EBD todo domingo 9h" |
| `events` | `id, tenant_id, template_id?, ministry_id, category_id?, title, starts_at, ends_at, location, room, notes, materials jsonb [{label,url}], is_public bool, status (scheduled/cancelled)` | Ocorrências **materializadas** para 6 meses à frente por um job. Edição pontual não afeta o modelo |
| `schedules` | `id, tenant_id, category_id, period_start, period_end, status (draft/published/archived), published_at, published_by, version int` | "Louvor › Domingo noite — Jan/2027" |
| `slots` | `id, tenant_id, schedule_id, event_id, function_id, qty, notes` | Vaga |
| `assignments` | `id, tenant_id, slot_id, membership_id, source ('manual'/'auto'/'swap'), status ('assigned'/'confirmed'/'declined' fase 2), note` | `unique(slot_id, membership_id)` |
| `unavailabilities` *(fase 2)* | `tenant_id, membership_id, starts_at, ends_at, reason` | — |
| `pairing_rules` *(fase 2)* | `tenant_id, a_membership_id, b_membership_id, rule ('together'/'apart')` | Casais, pais de crianças pequenas |
| `swap_requests` *(fase 2)* | `tenant_id, assignment_id, requested_by, candidate_id?, status, decided_by` | — |

### Membro, notificações e conteúdo
| Tabela | Campos |
|---|---|
| `favorites` | `tenant_id, membership_id, target_type ('event'/'assignment'), target_id` |
| `reminder_prefs` | `tenant_id, membership_id, offsets_min int[] default '{1440,120}', channels text[] ('push','email')`; overrides por item em `item_reminders (target_type, target_id, offsets_min[])` |
| `push_subscriptions` | `id, tenant_id, membership_id, endpoint (unique), p256dh, auth, user_agent, last_seen_at` |
| `notification_jobs` | `id, tenant_id, membership_id, kind, payload jsonb, run_at, status (queued/sent/failed/cancelled), attempts, dedupe_key (unique)` |
| `announcements` | `id, tenant_id, title, body, audience jsonb {all \| ministry_ids \| category_ids}, pinned, is_public, publish_at, expires_at` |
| `cms_blocks` | `id, tenant_id, page ('home'/'contact'), type ('hero'/'about'/'service_times'/'events'/'media'/'map'/'text'), data jsonb, sort, visible` |
| `contact_requests` | `id, tenant_id, kind ('contact'/'prayer'), name, email?, phone?, message, is_private, consent, status` |
| `ics_tokens` | `tenant_id, membership_id, token_hash, revoked_at` |
| `ministry_spaces` | `ministry_id pk, tenant_id, enabled, repertoire, resources jsonb [{label,url,kind}]` — espaço só para quem tem vínculo (RLS: vínculo, líder do ministério ou admin) |
| `songs` | `id, tenant_id, ministry_id, title, number, artist, key, bpm, aliases text[], tags text[], links jsonb {youtube,spotify,audio,cifra,letra}, notes, chords text, chords_key` — mesma RLS de `ministry_spaces`; o setlist é derivado das células de texto da escala (sem tabela própria) |
| `song_suggestions` | `id, tenant_id, ministry_id, person_id, song_id?, title, link?, for_date?, note?, status (new/accepted/declined), created_at` — insere quem tem acesso ao espaço; lê o próprio autor e a liderança do ministério; só a liderança altera o status |
| `audit_log` | `id, tenant_id, actor_membership_id, action, entity, entity_id, diff jsonb, at` (preenchido por trigger) |

### Marcos "Até aqui" (derivado, sem tabela nova)
A linha do tempo e as telas de gratidão são **calculadas** a partir de `assignments` de escalas publicadas, com evento já passado. Uma view `service_marks (tenant_id, membership_id, event_id, starts_at, ministry_id, function_id)` serve à tela; contagens por mês e ano são agregadas na consulta. Na Fase 2, `assignments.status` exclui os `declined`. Só a própria pessoa (e o líder do ministério) vê os marcos: não existe ranking.

### Estado atual no código (modo mock)
O protótipo guarda hoje `tenant.theme` (cores, fonte, logo) e `person.appearance` (claro/escuro/automático) no store do mock. O redesign acrescenta `tenant.motto` e `person.preferences` (`textScale`, `highContrast`, `reduceMotion`, `reduceTransparency`) com os mesmos nomes das colunas acima, para o adaptador Supabase mapear 1:1.

## 3. Índices principais
```sql
create index on events (tenant_id, starts_at);
create index on events (tenant_id, category_id, starts_at);
create index on assignments (tenant_id, membership_id);
create index on slots (tenant_id, event_id);
create index on schedules (tenant_id, category_id, period_start);
create index on categories using gist (path);
create index on notification_jobs (run_at) where status = 'queued';
create index on memberships (tenant_id, status);
create unique index on tenant_domains (lower(hostname));
```

## 4. Funções auxiliares e RLS de exemplo
```sql
-- Claims gravadas pelo custom access token hook
create function current_tenant_id() returns uuid language sql stable as $$
  select nullif(auth.jwt() ->> 'tenant_id', '')::uuid $$;

create function current_membership_id() returns uuid language sql stable as $$
  select nullif(auth.jwt() ->> 'membership_id', '')::uuid $$;

create function has_role(r text) returns boolean language sql stable as $$
  select exists (select 1 from role_assignments ra
    where ra.membership_id = current_membership_id() and ra.role = r) $$;

-- escopo: admin da igreja tem tudo; líder só no ministério/categoria (inclui subárvore)
create function has_scope(p_ministry uuid, p_category uuid default null) returns boolean
language sql stable security definer set search_path = public as $$
  select has_role('church_admin') or exists (
    select 1 from role_assignments ra
    where ra.membership_id = current_membership_id()
      and ( (ra.scope_type = 'ministry' and ra.scope_id = p_ministry)
         or (ra.scope_type = 'category' and p_category is not null and exists (
              select 1 from categories c, categories s
              where c.id = p_category and s.id = ra.scope_id and c.path <@ s.path)) )) $$;

-- Padrão aplicado a toda tabela
alter table ministries enable row level security;
alter table ministries force row level security;
create policy tenant_read on ministries for select
  using (tenant_id = current_tenant_id());
create policy admin_write on ministries for all
  using (tenant_id = current_tenant_id() and has_role('church_admin'))
  with check (tenant_id = current_tenant_id() and has_role('church_admin'));

-- Escalas: membro só vê publicadas; líder vê rascunhos do seu escopo
create policy schedules_read on schedules for select using (
  tenant_id = current_tenant_id() and (
    status = 'published'
    or has_scope((select ministry_id from categories where id = category_id), category_id)));

create policy schedules_write on schedules for all
  using (tenant_id = current_tenant_id()
         and has_scope((select ministry_id from categories where id = category_id), category_id))
  with check (tenant_id = current_tenant_id()
         and has_scope((select ministry_id from categories where id = category_id), category_id));

-- Assignments herdam a visibilidade da escala
create policy assignments_read on assignments for select using (
  tenant_id = current_tenant_id() and exists (
    select 1 from slots s join schedules sc on sc.id = s.schedule_id
    where s.id = slot_id)); -- a policy de schedules já filtra o draft

-- Dados pessoais: favoritos/subscriptions só do próprio membro
create policy own_favorites on favorites for all
  using (tenant_id = current_tenant_id() and membership_id = current_membership_id())
  with check (tenant_id = current_tenant_id() and membership_id = current_membership_id());

-- Área pública: anon lê só o que é público
create policy public_events on events for select to anon
  using (is_public and tenant_id = (select id from tenants where slug = current_setting('request.headers', true)::json->>'x-tenant-slug'));
```
> A leitura anônima por tenant é feita preferencialmente via **RPC `security definer` `public_site(tenant_slug)`**, que devolve só os campos públicos. É mais simples de auditar do que policies que dependem de header.

**Dados de menores (fase 3, check-in):** em tabela separada (`children`), com policy restrita a `church_admin` e líderes do ministério infantil, campos mínimos, sem foto por padrão e com consentimento do responsável.

## 5. Fixtures ↔ seed
O gerador determinístico em `src/mocks/fixtures/` (faker `pt_BR`, seed fixa) é a **fonte única** dos dados falsos:
- o modo mock carrega as fixtures em memória;
- `pnpm mock:seed-sql` gera `supabase/seed.sql` com os mesmos UUIDs, personas e escalas.

Assim, o mock e o Supabase local têm dados idênticos, o que viabiliza a suíte de contrato ([10-modo-mock.md](10-modo-mock.md)).
