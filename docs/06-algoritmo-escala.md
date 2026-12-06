# 06 — Gerador automático de escalas

Local: `src/server/domain/scheduler/` (TypeScript puro, sem I/O, determinístico), executado igual nos modos mock e Supabase. Entra na **Fase 2**. No MVP 1 a montagem é manual, mas a **detecção de conflitos** já existe.

## 1. Entradas
```ts
type GenerateInput = {
  period: { start: Date; end: Date };
  slots: { id; eventId; functionId; qty; startsAt; endsAt; categoryId }[];
  people: {
    membershipId;
    functions: { functionId; level: 'trainee' | 'ok' | 'lead' }[];
    categoryIds: string[];
    maxPerMonth?: number;        // de category_members
    unavailable: Interval[];     // fase 2
  }[];
  existing: Assignment[];        // atribuições já feitas (fixadas pelo líder ou de outras escalas)
  history: { membershipId; functionId; date }[]; // últimos 90 dias
  pairing: { a; b; rule: 'together' | 'apart' }[];
  options: {
    seed: number;
    respectLocked: boolean;      // não mexer no que o líder fixou
    weights?: Partial<Weights>;
    allowTrainees?: boolean;     // trainee só junto com 'ok' ou 'lead' na mesma função
  };
};
```

## 2. Restrições

**Duras (nunca violar):**
1. A pessoa está vinculada à categoria e **qualificada** na função (se a função exige).
2. **Sem conflito de horário**: a mesma pessoa em dois eventos sobrepostos, em qualquer escala do tenant (inclui outros ministérios já publicados).
3. Fora de indisponibilidades.
4. Não ultrapassar `maxPerMonth`.
5. Uma pessoa por vez na mesma vaga; não preencher a mesma pessoa duas vezes no mesmo evento (salvo se habilitado).
6. Regra `apart`: o casal com crianças pequenas não serve no mesmo horário.

**Suaves (penalidade no score):**
- Justiça: quem serviu menos recentemente tem prioridade.
- Evitar domingos consecutivos para a mesma pessoa.
- Regra `together` (casal no mesmo culto, quando possível).
- Trainee acompanhado de alguém experiente.
- Variedade de funções para quem tem várias qualificações (configurável).

## 3. Critério de justiça
Para cada pessoa *p* e função *f*:

```
load(p) = Σ atribuições nos últimos 90 dias × decaimento(idade)   // decaimento exponencial, meia-vida 30 dias
          + atribuições já feitas neste período × 1.5
score(p, slot) = w_load·load(p)
               + w_consec·serviu_na_semana_anterior(p)
               + w_pair·violação_together(p, slot)
               + w_level·(trainee sem par experiente)
               − w_pref·preferência(p, f)                     // fase 3
```
Escolhe-se o **menor score**. Desempate pelo PRNG com `seed` (resultado reproduzível: mesma entrada + mesma seed = mesma escala).

## 4. Algoritmo

**Versão mínima (fácil de entender e auditar): rodízio**
Para cada função, ordenar os qualificados por "última vez que serviu" e distribuir em round-robin pelas datas, pulando quem viola uma restrição dura.

**Versão completa (recomendada para a Fase 2): guloso + busca local**
1. **Ordenar as vagas pela dificuldade** (menos candidatos viáveis primeiro: *most constrained first*).
2. Para cada vaga: filtrar os candidatos pelas restrições duras → calcular o score → escolher o melhor → atualizar o estado (load, conflitos).
3. **Busca local** (N iterações, ex. 2000, ou 200 ms): tentar *swaps* entre duas atribuições da mesma função. Aceitar se o score total cair e nenhuma restrição dura for violada.
4. Retornar `{ assignments, openSlots, warnings, stats }`.

Complexidade tranquila para o porte de uma igreja (centenas de vagas × dezenas de pessoas). Se um dia precisar de ótimo global, a porta permite trocar por um solver CP-SAT/ILP rodando numa Edge Function, sem mudar a UI.

## 5. Falta de gente
- A vaga fica **aberta**, com o **motivo** calculado: "nenhum qualificado", "todos indisponíveis", "limite mensal atingido" ou "conflito com outro ministério".
- Sugestões ao líder: relaxar uma restrição suave, permitir trainee, aumentar o limite de X, convidar mais pessoas para a função (atalho para convite com preset).
- O painel destaca a **cobertura** (% de vagas preenchidas) antes de publicar.

## 6. Detecção de conflitos (MVP 1, também na montagem manual)
`detectConflicts(assignments, events, people) → Conflict[]`:

| Tipo | Severidade |
|---|---|
| `time_overlap`: mesma pessoa em eventos sobrepostos | erro (bloqueia a publicação, a menos que o admin force com justificativa) |
| `not_qualified`: sem qualificação para a função | erro |
| `unavailable`: dentro de uma indisponibilidade | erro |
| `over_limit`: acima do limite mensal | aviso |
| `pair_apart`: regra "separados" violada | erro |
| `consecutive`: semanas consecutivas | aviso |
| `understaffed`: vaga com menos pessoas que a quantidade | aviso |

## 7. UX no quadro
1. O líder fixa (🔒) alguém, se quiser.
2. Clica em **Gerar**, escolhe "preencher só vagas vazias" ou "refazer tudo (exceto fixados)".
3. Vê a prévia com diferenças, cobertura e avisos, e aceita ou descarta (Desfazer disponível).
4. Ajusta arrastando.
5. **Publica**, e os membros são notificados.

## 8. Testes (obrigatórios)
- Propriedades (fast-check): nenhuma saída viola restrição dura; o resultado é determinístico para a mesma seed.
- Cenários fixos: falta de gente, casal `apart`, trainee, conflito entre ministérios, limite mensal.
- Justiça: em 3 meses simulados, o desvio de carga entre pessoas igualmente qualificadas fica ≤ 1 por mês.
