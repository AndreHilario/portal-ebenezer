# 00 — Visão do produto

> Nome provisório: **portal-igreja** (centralizado em `config/product.ts`). Sugestões de nome no fim deste documento.

## 1. O problema
Igrejas organizam escalas de voluntários (EBD, culto infantil, louvor, som, recepção…) em planilhas, grupos de WhatsApp e papel. O resultado:
- o voluntário esquece ou não sabe quando serve, com quem e com que material;
- o líder gasta horas montando escala "na mão", sem enxergar sobrecarga ou conflitos;
- informação pública (horários, endereço, avisos) fica espalhada entre Linktree, Instagram e site estático.

## 2. A proposta
Um **portal web estilo app** (PWA instalável, mobile-first, identidade visual própria "Pedra de Ajuda", com a usabilidade familiar do iOS e o versículo-lema da igreja em todas as telas) com:
1. **Área pública** editável: quem somos, cultos, eventos, avisos, localização e contato.
2. **Área do membro**: "minhas próximas escalas", calendário pessoal, detalhes, favoritos e lembretes por push.
3. **Área administrativa**: pessoas, ministérios, categorias, funções, modelos recorrentes, montagem e publicação de escalas e comunicação.
4. **White-label e multi-igreja** desde o dia 1: cada igreja (tenant) tem domínio, marca, cores e conteúdo próprios, com dados isolados no banco.

Primeiro tenant: **Igreja Presbiteriana Ebenézer Taubaté (IPE)**.

## 3. Princípios
- **Simples para o voluntário.** Abrir o app e ver "domingo, 9h, Sala 3, professor" sem treinamento.
- **Poder para o líder.** Montar o mês em minutos (duplicar, gerar automático, ajustar arrastando).
- **Nada fixo no código.** Cores, logos, textos e horários vêm do tenant.
- **Custo zero para começar** (ver [11-custos-e-escala.md](11-custos-e-escala.md)), pagando só quando crescer, sem reescrever.
- **Demonstrável sem back-end.** O modo mock ([10-modo-mock.md](10-modo-mock.md)) roda o sistema inteiro com dados falsos, pelo mesmo fluxo do back-end real.
- **Privacidade (LGPD)** e cuidado redobrado com dados de crianças.

## 4. Personas

| Persona | Quem é | O que precisa | Frequência |
|---|---|---|---|
| **Visitante** (anônimo) | Pessoa que conheceu a igreja pelo Instagram | Horários, endereço, como chegar, contato, pedido de oração | Esporádica |
| **Membro / voluntário** — *Ana, 34, vocal do louvor* | Serve em 1–3 ministérios | Saber quando serve, com quem, repertório/lição; lembrete na véspera | Semanal, 1–2 min |
| **Líder de ministério** — *Pedro, 45, coordenador da EBD* | Responsável por um ministério | Montar a escala do mês, ver vagas abertas, avisar a equipe | Mensal (montagem) + semanal (ajustes) |
| **Admin da igreja** — *Marta, secretaria* | Secretaria ou pastor | Cadastrar pessoas, configurar ministérios, editar o site, ver relatórios | Semanal |
| **Super admin da plataforma** | Mantenedor do produto | Criar e configurar igrejas, suporte, monitorar uso e limites | Sob demanda |

## 5. Glossário

| Termo | Definição | Exemplo |
|---|---|---|
| **Tenant / Igreja** | Uma igreja cliente, com dados isolados | IPE Taubaté |
| **Ministério** | Área de serviço da igreja | EBD, Culto Infantil, Louvor |
| **Categoria (Equipe)** | Subdivisão de um ministério usada para montar escalas. É genérica e hierárquica (árvore) | "EBD › Sala 3 (Juniores)", "Culto Infantil › Manhã › 4–6 anos", "Louvor › Domingo noite" |
| **Função** | Papel exercido dentro de um ministério | Professor, Auxiliar, Vocal, Teclado, Som, Projeção |
| **Qualificação** | Habilitação de uma pessoa para uma função | Ana está qualificada como Vocal e Violão |
| **Vínculo** | Ligação pessoa ↔ categoria (com as funções que exerce ali) | Pedro → EBD › Sala 3 como Professor |
| **Modelo recorrente** | Regra que gera eventos (RRULE) | "EBD todo domingo 9h–10h15" |
| **Evento / Ocorrência** | Um acontecimento concreto, com data e hora | Aula da EBD de 12/01, Culto de domingo 19h |
| **Escala** | Conjunto de vagas e atribuições de uma categoria num período, com status *rascunho* ou *publicada* | "Louvor › Domingo noite — Janeiro/2027" |
| **Vaga (slot)** | Necessidade de uma função num evento (função × quantidade) | Culto 19h: 2 vocais, 1 teclado, 1 som |
| **Atribuição** | Pessoa preenchendo uma vaga | Ana → Vocal no culto de 12/01 19h |
| **Indisponibilidade** | Período em que a pessoa não pode servir (fase 2) | Ana viaja de 10 a 20/01 |
| **Troca** | Pedido de substituição de uma atribuição, aprovado pelo líder (fase 2) | — |

## 6. Fora de escopo do MVP
Finanças/dízimos, streaming próprio, app nativo, chat, cadastro de visitantes/células. Alguns entram no roadmap ([07-roadmap.md](07-roadmap.md)).

## 7. Nomes sugeridos para o produto
Critérios: curto, fácil de falar, sem amarrar a uma denominação, que remeta a servir, juntar ou organizar. **A disponibilidade do domínio `.com.br` e da marca no INPI precisa ser verificada** (não foi verificada aqui).

| Nome | Ideia |
|---|---|
| **Escalai** | "Escala" + imperativo leve; diz exatamente o que faz |
| **Servir** (servir.app / servirapp.com.br) | O verbo central do voluntariado |
| **Koinon** | Do grego *koinonia* (comunhão), sem ser óbvio |
| **Diakon** | De *diakonia* (serviço); soa como marca de software |
| **Cordão** | "O cordão de três dobras não se rompe facilmente" (Ec 4:12); equipe unida |
| **Vocare** | Latim para "chamar" (vocação) |
| **Encaixe** | Cada pessoa no lugar certo; leve e brasileiro |
| **Juntos** | Simples, comunitário |
| **Lugar** | "Tem um lugar pra você servir" |
| **Rota** | A agenda/rota de serviço da semana |

Minha preferência para avaliar primeiro: **Escalai**, **Diakon** e **Cordão**.
